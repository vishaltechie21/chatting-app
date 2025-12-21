import React, { useState } from 'react'
import "./Join.css"
import logo from '../../Images/Logo.png'
import { Link } from 'react-router-dom'

let user
const handleJoin = () => {
  user = document.getElementById("joinInput").value
  document.getElementById("joinInput").value = ""
}

const Join = () => {

  const [name, setName] = useState("");
  const [room, setRoom] = useState("");

  return (
    <div className='JoinPage'>
      <div className="JoinContainer">
        <img src={logo} alt="logo" />
        <h1>VC App <br /> <span style={{ fontSize: "16px", fontWeight: "normal" }}>Video and Chat App</span></h1>
        <div className="input-group">
          <input
            type="text"
            id="joinInput"
            placeholder=" "
            className="joinInput"
            onChange={(e) => setName(e.target.value)}
          />
          <label htmlFor="joinInput" className="input-label">Enter your name</label>
        </div>

        <div className="input-group">
          <input
            type="text"
            id="roomInput"
            placeholder=" "
            className="joinInput"
            onChange={(e) => setRoom(e.target.value)}
          />
          <label htmlFor="roomInput" className="input-label">Enter Room Name</label>
        </div>

        <Link onClick={e => (!name || !room) ? e.preventDefault() : null} to={`/chat?name=${name}&room=${room}`}>
          <button className='joinbtn'>Join Room</button>
        </Link>
      </div>
    </div>
  )
}

export default Join

