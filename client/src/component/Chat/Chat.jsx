import React, { useEffect, useState } from "react";
import socketIo from "socket.io-client";
import "./Chat.css";
import sendLogo from "../../Images/Send.png";
import Message from "../Message/Message";
import ReactScrollToBottom from "react-scroll-to-bottom";
import closeIcon from "../../Images/close.png";
import videoIcon from "../../Images/video.webp"; // Assuming we will create/use this
import { useLocation } from "react-router-dom";
import VideoRoom from "./VideoRoom";

let socket;

const ENDPOINT = "http://localhost:4500/";

const Chat = () => {
  const [id, setid] = useState("");
  const location = useLocation();
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [inVideoCall, setInVideoCall] = useState(false);

  // Parse query params
  const [name, setName] = useState("");
  const [room, setRoom] = useState("");

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const uName = searchParams.get("name");
    const uRoom = searchParams.get("room");
    setName(uName);
    setRoom(uRoom);

    socket = socketIo(ENDPOINT, { transports: ["websocket"] });

    socket.on("connect", () => {
      setid(socket.id);
      console.log("Connected");
    });

    socket.emit("join_room", { name: uName, room: uRoom });

    socket.on("room_users", (usersList) => {
      setUsers(usersList);
    });

    return () => {
      socket.disconnect();
      socket.off();
    };
  }, [location.search]);

  useEffect(() => {
    socket.on("receive_message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    // Future private message handler
    socket.on("receive_private_message", (data) => {
      // For now treat as normal message or distinctive
      setMessages((prev) => [...prev, { ...data, isPrivate: true }]);
    });

    return () => {
      socket.off();
    };
  }, []);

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
    <div className="chatPage">
      <div className="chatContainer">

        {/* Sidebar */}
        <div className="sidebar">
          <div className="sidebarHeader">
            <div className="avatar">
              <img src="https://ui-avatars.com/api/?name=User&background=random" alt="User" />
            </div>
            <div className="userName">{name}</div>
          </div>

          <div className="sidebarSearch">
            <input placeholder="Search or start new chat" />
          </div>

          <div className="roomList">
            <h3>Room: {room}</h3>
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
        </div>

        {/* Chat Area */}
        <div className="mainChat">
          <div className="header">
            <div className="headerInfo">
              <img src={`https://ui-avatars.com/api/?name=${room}&background=25D366&color=fff`} className="roomAvatar" alt="room" />
              <div className="headerText">
                <h2>{room}</h2>
                <p>{users.map(u => u.name).join(", ")}</p>
              </div>
            </div>
            <div className="headerActions">
              <button className="videoCallBtn" onClick={() => setInVideoCall(true)}>
                📹
              </button>
              <a href="/"> <img src={closeIcon} alt="Close" /> </a>
            </div>
          </div>

          {inVideoCall && (
            <VideoRoom
              socket={socket}
              room={room}
              name={name}
              onLeave={() => setInVideoCall(false)}
            />
          )}

          <ReactScrollToBottom className="chatBox">
            {messages.map((item, i) => (
              <div className={`messageContainer ${item.user === name ? "right" : "left"}`} key={i}>
                <div className="messageBubble">
                  {!item.isPrivate && item.user !== name && <div className="messageUser">{item.user}</div>}
                  <div className="messageText">{item.text}</div>
                  <div className="messageTime">{item.time}</div>
                </div>
              </div>
            ))}
          </ReactScrollToBottom>

          <div className="inputBox">
            <input
              onKeyPress={(event) => (event.key === "Enter" ? sendMessage() : null)}
              type="text"
              placeholder="Type a message"
              value={currentMessage}
              onChange={(e) => setCurrentMessage(e.target.value)}
            />
            <button onClick={sendMessage} className="sendBtn">
              <img src={sendLogo} alt="Send" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;
