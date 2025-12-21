import React, { useEffect, useState } from "react";
import socketIo from "socket.io-client";
import "./Chat.css";
import Message from "../Message/Message";
import ReactScrollToBottom from "react-scroll-to-bottom";
import { MdVideoCall, MdClose, MdSend } from "react-icons/md"; // Google Material Icons
import { useLocation } from "react-router-dom";
import VideoRoom from "./VideoRoom";

let socket;

// Automatically switch between localhost and production
const ENDPOINT = window.location.hostname === "localhost"
  ? "http://localhost:4500/"
  : "https://chatting-app-n24z.onrender.com/";

const Chat = () => {
  const [id, setid] = useState("");
  const location = useLocation();
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [showSidebar, setShowSidebar] = useState(false); // Mobile toggle
  const [joinRequest, setJoinRequest] = useState(null); // { user, socketId, room }
  const [incomingCall, setIncomingCall] = useState(null); // { from, room }
  const [currentMessage, setCurrentMessage] = useState("");
  const [inVideoCall, setInVideoCall] = useState(false);

  // Parse query params
  const [name, setName] = useState("");
  const [room, setRoom] = useState("");
  const [theme, setTheme] = useState("purple"); // Default theme matches CSS

  const toggleTheme = () => {
    const themes = ["purple", "light", "dark"];
    const nextTheme = themes[(themes.indexOf(theme) + 1) % themes.length];
    setTheme(nextTheme);
  };

  const startVideoCall = () => {
    setInVideoCall(true);
    socket.emit("notify_call", { room, user: name });
  };

  const acceptCall = () => {
    setInVideoCall(true);
    setIncomingCall(null);
  };

  const declineCall = () => {
    setIncomingCall(null);
  };

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const uName = searchParams.get("name");
    const uRoom = searchParams.get("room");
    setName(uName);
    setRoom(uRoom);

    // Removed { transports: ["websocket"] } to allow polling fallback which fixes many connection issues
    socket = socketIo(ENDPOINT);

    socket.on("connect", () => {
      setid(socket.id);
      console.log("Connected");
    });

    socket.emit("join_room", { name: uName, room: uRoom });
    socket.emit("get_rooms"); // Fetch initial list

    socket.on("room_users", (usersList) => {
      setUsers(usersList);
    });

    socket.on("rooms_list", (data) => {
      setAvailableRooms(data);
    });

    socket.on("join_request", (request) => {
      // request: { user, socketId, room }
      setJoinRequest(request);
    });

    socket.on("join_approved", ({ room: approvedRoom }) => {
      // Redirect or reload with new room
      window.location.href = `/chat?name=${name}&room=${approvedRoom}`;
    });

    socket.on("incoming_call", ({ from, room }) => {
      setIncomingCall({ from, room });
    });

    return () => {
      socket.disconnect();
      socket.off();
    };
  }, [location.search, name]); // Added name to dependency array

  useEffect(() => {
    socket.on("receive_message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    // Future private message handler
    socket.on("receive_private_message", (data) => {
      // For now treat as normal message or distinctive
      setMessages((prev) => [...prev, { ...data, isPrivate: true }]);
    });

    // Refresh room list occasionally or on events
    const interval = setInterval(() => {
      if (socket) socket.emit("get_rooms");
    }, 5000);

    return () => {
      socket.off();
      clearInterval(interval);
    };
  }, []);

  const handleJoinRoom = (targetRoom) => {
    if (targetRoom === room) return;
    // Request to join
    const confirmJoin = window.confirm(`Request to join room "${targetRoom}"?`);
    if (confirmJoin) {
      socket.emit("request_join", { room: targetRoom, user: name });
      alert("Request sent! Waiting for approval...");
    }
  };

  const handleApprove = () => {
    if (joinRequest) {
      socket.emit("approve_join", { socketId: joinRequest.socketId, room: joinRequest.room });
      setJoinRequest(null);
    }
  };

  const handleDeny = () => {
    setJoinRequest(null);
  };

  const sendMessage = async () => {
    if (currentMessage !== "") {
      const messageData = {
        room: room,
        user: name,
        message: currentMessage,
        time: new Date(Date.now()).getHours() + ":" + new Date(Date.now()).getMinutes(),
      };

      await socket.emit("send_message", messageData);
      // We don't add message locally immediately, we wait for server to broadcast back (or update to optimistic)
      // Usually socket.io pattern is emit -> receive.
      // But broadcast doesn't support sender usually unless specified.
      // My server code: io.to(user.room).emit ... this sends to EVERYONE including sender.

      setCurrentMessage("");
    }
  };

  return (
    <div className="chatPage" data-theme={theme}>
      <div className="chatContainer">

        {/* Sidebar with mobile toggle class */}
        <div className={`sidebar ${showSidebar ? "show" : ""}`}>
          <div className="sidebarHeader">
            <div className="avatar">
              <img src="https://ui-avatars.com/api/?name=User&background=random" alt="User" />
            </div>
            <div className="userName">{name}</div>
            <button className="mobileCloseBtn" onClick={() => setShowSidebar(false)}>
              <MdClose />
            </button>
          </div>

          <div className="sidebarSearch">
            <input placeholder="Search or start new chat" />
          </div>

          <div className="roomList">
            <h3>Current Room: {room}</h3>
          </div>

          <div className="userList">
            <h3>Active Members</h3>
            {users.map((u) => (
              <div className="userItem" key={u.id}>
                <img src={`https://ui-avatars.com/api/?name=${u.name}&background=random`} alt="u" className="userAvatar" />
                <div className="userInfo">
                  <span className="userItemName">{u.name}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="roomList">
            <h3>Other Rooms</h3>
            {availableRooms.map((r) => (
              r.name !== room && (
                <div className="userItem" key={r.name} onClick={() => handleJoinRoom(r.name)}>
                  <div className="roomAvatar">
                    <MdVideoCall size={24} />
                  </div>
                  <div className="userInfo">
                    <span className="userItemName">{r.name} ({r.count})</span>
                  </div>
                </div>
              )
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="mainChat">
          <div className="header">
            <div className="headerInfo">
              {/* Hamburger for mobile */}
              <button className="hamburgerBtn" onClick={() => setShowSidebar(true)}>
                ☰
              </button>
              <img src={`https://ui-avatars.com/api/?name=${room}&background=25D366&color=fff`} className="roomAvatar" alt="room" />
              <div className="headerText">
                <h2>{room}</h2>
                <p>{users.map(u => u.name).join(", ")}</p>
              </div>
            </div>
            <div className="headerActions">
              <button className="videoCallBtn" onClick={toggleTheme} title="Change Theme">
                <span style={{ fontSize: "20px" }}>🎨</span>
              </button>
              <button className="videoCallBtn" onClick={startVideoCall} title="Start Video Call">
                <MdVideoCall size={28} />
              </button>
              <a href="/"> <MdClose size={24} /> </a>
            </div>
          </div>

          {/* Join Request Modal */}
          {joinRequest && (
            <div className="joinRequestModal">
              <div>
                <h4>Join Request</h4>
                <p>{joinRequest.user} wants to join this room.</p>
                <button onClick={handleApprove} className="approveBtn">Approve</button>
                <button onClick={handleDeny} className="denyBtn">Deny</button>
              </div>
            </div>
          )}

          {/* Incoming Call Modal */}
          {incomingCall && !inVideoCall && (
            <div className="joinRequestModal" style={{ top: '180px', animation: 'slideIn 0.3s ease' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <MdVideoCall size={24} color="#25D366" style={{ marginRight: '10px' }} />
                  <h4 style={{ margin: 0 }}>Incoming Call</h4>
                </div>
                <p><strong>{incomingCall.from}</strong> started a video call.</p>
                <button onClick={acceptCall} className="approveBtn">Join</button>
                <button onClick={declineCall} className="denyBtn">Ignore</button>
              </div>
            </div>
          )}

          {inVideoCall && (
            <VideoRoom
              socket={socket}
              room={room}
              name={name}
              onLeave={() => setInVideoCall(false)}
            />
          )}

          <div className="chatBox">
            {messages.map((item, i) => (
              <div className={`messageContainer ${item.user === name ? "right" : "left"}`} key={i}>
                <div className="messageBubble">
                  {!item.isPrivate && item.user !== name && <div className="messageUser">{item.user}</div>}
                  <div className="messageText">{item.text}</div>
                  <div className="messageTime">{item.time}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="inputBox">
            <input
              onKeyPress={(event) => (event.key === "Enter" ? sendMessage() : null)}
              type="text"
              placeholder="Type a message"
              value={currentMessage}
              onChange={(e) => setCurrentMessage(e.target.value)}
            />
            <button onClick={sendMessage} className="sendBtn">
              <MdSend size={24} color="#54656f" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;
