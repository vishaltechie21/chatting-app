import React, { useEffect, useRef, useState } from 'react';
import './VideoRoom.css';
import { MdCallEnd, MdVideocam, MdVideocamOff, MdMic, MdMicOff } from "react-icons/md"; // Google Material Icons via react-icons

const VideoRoom = ({ socket, room, name, onLeave }) => {
    const [peers, setPeers] = useState([]); // Array of { id, stream }
    const [localStream, setLocalStream] = useState(null);
    const [isMuted, setIsMuted] = useState(false);
    const [isCameraOff, setIsCameraOff] = useState(false);

    // Refs to hold mutable WebRTC objects without triggering re-renders
    const peerConnections = useRef({});
    const localVideoRef = useRef(null);

    // STUN servers (free public ones)
    const rtcConfig = {
        iceServers: [
            { urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] }
        ]
    };

    useEffect(() => {
        const startVideo = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
                setLocalStream(stream);
                if (localVideoRef.current) {
                    localVideoRef.current.srcObject = stream;
                }

                // Tell server we are ready to video
                socket.emit("join_video", { room });

                // Listen for other existing users to connect to
                socket.on("all_users", (users) => {
                    users.forEach(userId => {
                        createPeerConnection(userId, stream, true); // true = initiator
                    });
                });

                // Listen for incoming offers from new joiners
                socket.on("get_offer", async ({ sdp, from }) => {
                    const pc = createPeerConnection(from, stream, false);
                    try {
                        if (pc.signalingState !== "stable") {
                            // If we are already negotiating, we might need to rollback or ignore.
                            // For simple mesh, this usually happens if both sides offer at once (glare).
                            // We'll ignore for now or log it.
                            console.warn("Received offer but signalingState is not stable:", pc.signalingState);
                            return;
                        }
                        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
                        const answer = await pc.createAnswer();
                        await pc.setLocalDescription(answer);
                        socket.emit("answer", { sdp: answer, to: from });
                    } catch (e) {
                        console.error("Error handling offer:", e);
                    }
                });

                // Listen for answers
                socket.on("get_answer", async ({ sdp, from }) => {
                    const pc = peerConnections.current[from];
                    if (pc) {
                        try {
                            if (pc.signalingState === "have-local-offer") {
                                await pc.setRemoteDescription(new RTCSessionDescription(sdp));
                            } else {
                                console.warn("Received answer but state is not have-local-offer:", pc.signalingState);
                            }
                        } catch (e) {
                            console.error("Error handling answer:", e);
                        }
                    }
                });

                // Listen for ICE candidates
                socket.on("get_ice_candidate", async ({ candidate, from }) => {
                    const pc = peerConnections.current[from];
                    if (pc) {
                        try {
                            await pc.addIceCandidate(new RTCIceCandidate(candidate));
                        } catch (e) {
                            console.error("Error adding ice candidate:", e);
                        }
                    }
                });

                // Handle user leaving
                socket.on("user_left_video", ({ id }) => {
                    removePeer(id);
                });

            } catch (err) {
                console.error("Error accessing media devices:", err);
                alert("Could not access camera/microphone");
                onLeave();
            }
        };

        startVideo();

        return () => {
            // Cleanup
            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
            }
            Object.values(peerConnections.current).forEach(pc => pc.close());
            socket.emit("leave_video", { room });
            socket.off("all_users");
            socket.off("get_offer");
            socket.off("get_answer");
            socket.off("get_ice_candidate");
            socket.off("user_left_video");
        };
    }, []);

    const createPeerConnection = (id, stream, isInitiator) => {
        if (peerConnections.current[id]) return peerConnections.current[id];

        const pc = new RTCPeerConnection(rtcConfig);
        peerConnections.current[id] = pc;

        // Add local tracks
        stream.getTracks().forEach(track => pc.addTrack(track, stream));

        // Unknown ICE Candidate
        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit("ice_candidate", { candidate: event.candidate, to: id });
            }
        };

        // Receive Remote Stream
        pc.ontrack = (event) => {
            // Check if we already have this peer in state to avoid dups
            setPeers(prev => {
                if (!prev.find(p => p.id === id)) {
                    return [...prev, { id, stream: event.streams[0] }];
                }
                return prev;
            });
        };

        // If initiator, create offer
        if (isInitiator) {
            pc.createOffer().then(offer => {
                pc.setLocalDescription(offer);
                socket.emit("offer", { sdp: offer, to: id });
            });
        }

        return pc;
    };

    const removePeer = (id) => {
        if (peerConnections.current[id]) {
            peerConnections.current[id].close();
            delete peerConnections.current[id];
        }
        setPeers(prev => prev.filter(p => p.id !== id));
    };

    const toggleMute = () => {
        if (localStream) {
            localStream.getAudioTracks().forEach(track => track.enabled = !track.enabled);
            setIsMuted(!isMuted);
        }
    };

    const toggleCamera = () => {
        if (localStream) { // Fixed: using localStream state
            localStream.getVideoTracks().forEach(track => track.enabled = !track.enabled);
            setIsCameraOff(!isCameraOff);
        }
    };

    return (
        <div className="videoRoomOverlay">
            <div className="videoGrid">
                {/* Local User */}
                <div className="videoCard">
                    <video ref={localVideoRef} autoPlay muted playsInline className={isCameraOff ? "camera-off" : ""} />
                    <span className="userNameLabel">You {isMuted && "(Muted)"}</span>
                </div>

                {/* Remote Users */}
                {peers.map(peer => (
                    <VideoPlayer key={peer.id} stream={peer.stream} />
                ))}
            </div>

            <div className="videoControls">
                <button onClick={toggleMute} className={isMuted ? "controlBtn active" : "controlBtn"}>
                    {isMuted ? <MdMicOff size={24} /> : <MdMic size={24} />}
                </button>
                <button onClick={toggleCamera} className={isCameraOff ? "controlBtn active" : "controlBtn"}>
                    {isCameraOff ? <MdVideocamOff size={24} /> : <MdVideocam size={24} />}
                </button>
                <button onClick={onLeave} className="controlBtn leaveBtn">
                    <MdCallEnd size={24} />
                </button>
            </div>
        </div>
    );
};

// Helper component to render remote video
const VideoPlayer = ({ stream }) => {
    const videoRef = useRef();

    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    return (
        <div className="videoCard">
            <video ref={videoRef} autoPlay playsInline />
            <span className="userNameLabel">Peer</span>
        </div>
    );
};

export default VideoRoom;
