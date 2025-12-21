# 🎥 VC App: Video & Chat Application

A powerful real-time communication platform combining **instant messaging** and **video calling** in a single, modern interface. Built with **React**, **Node.js**, **Socket.IO**, and **WebRTC**.

![VC App Preview](https://github.com/user-attachments/assets/2d2affef-2b61-44ed-94f9-19cfa248f374)

## ✨ Features

- **Real-Time Messaging**: Instant chat with socket.io.
- **Video Calling**: High-quality peer-to-peer video calls using WebRTC Mesh topology.
- **Room Management**:
  - Create or join specific rooms.
  - View list of available active rooms.
  - **Approval System**: Admin/User inside a room must approve join requests.
- **Modern UI/UX**:
  - **Theming**: Toggle between **Purple** (Default), **Light**, and **Dark** modes.
  - **Responsive**: Fully mobile-optimized with a slide-out sidebar drawer.
  - **Interactive**: Floating inputs, smooth animations, and clean iconography (React Icons).
- **Privacy**: Support for private messaging and granular room controls.

## 🛠 Tech Stack

- **Frontend**: React.js, CSS3 (Variables & Animations), React Router, React Icons.
- **Backend**: Node.js, Express.
- **Real-Time**: Socket.IO (Signaling & Chat).
- **Video**: WebRTC (RTCPeerConnection).

## 🚀 Getting Started

### Prerequisites
- Node.js (v14+)
- npm

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/vishaltechie21/chatting-app.git
    cd chatting-app
    ```

2.  **Install Dependencies**
    You need to install dependencies for both `client` and `server`.

    *Client:*
    ```bash
    cd client
    npm install
    ```

    *Server:*
    ```bash
    cd ../server
    npm install
    ```

### Running Locally

1.  **Start the Server**
    ```bash
    cd server
    npm run dev  # Runs with nodemon on port 4500
    ```

2.  **Start the Client**
    ```bash
    cd client
    npm start    # Runs on port 3000
    ```

3.  **Access the App**
    Open [http://localhost:3000](http://localhost:3000) in your browser.

## ⚙️ Configuration

- **Server Port**: Defaults to `4500`.
- **Client Endpoint**: Configured in `client/src/component/Chat/Chat.jsx`.
  ```javascript
  const ENDPOINT = "http://localhost:4500/"; // Update if deploying to production
  ```

## 📱 Mobile Support
The application includes a responsive design with a hamburger menu for smaller screens, ensuring a seamless experience on mobile devices.

## 🤝 Contributing
Contributions are welcome! Please fork the repository and submit a pull request.
