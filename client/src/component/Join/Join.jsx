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
        <input type="text" onChange={(e) => setName(e.target.value)} placeholder='Enter your name' className="joinInput" />
        <input type="text" onChange={(e) => setRoom(e.target.value)} placeholder='Enter Room Name' className="joinInput" />

        <Link onClick={e => (!name || !room) ? e.preventDefault() : null} to={`/chat?name=${name}&room=${room}`}>
          <button className='joinbtn'>Join Room</button>
        </Link>
      </div>
    </div>
  )
}

export default Join

