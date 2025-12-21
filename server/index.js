const http = require("http");
const express = require("express");
const cors = require("cors");
const socketIO = require("socket.io");

const app = express();
const port = process.env.PORT || 4500;

const users = {}; // socketId -> User Data
const videoRooms = {}; // roomName -> [socketId, socketId]

app.use(cors());
app.get("/", (req, res) => {
    res.send("server is running");
})

const server = http.createServer(app);

const io = socketIO(server);

io.on("connection", (socket) => {
    console.log("New Connection");

    socket.on('join_room', ({ name, room }) => {
        const user = { id: socket.id, name, room };
        users[socket.id] = user;

        socket.join(room);
        console.log(`${name} has joined room: ${room}`);

        // Broadcast to room that user joined
        socket.to(room).emit('receive_message', {
            user: "Admin",
            text: `${name} has joined!`
        });

        // Welcome current user
        socket.emit('receive_message', {
            user: "Admin",
            text: `Welcome to room ${room}, ${name}!`
        });

        // Send active users in the room
        const usersInRoom = Object.values(users).filter(u => u.room === room);
        io.to(room).emit('room_users', usersInRoom);
    });

    socket.on('send_message', (messageData) => {
        // messageData: { message, user, room, time }
        const user = users[socket.id];
        if (user) {
            io.to(user.room).emit('receive_message', {
                user: user.name,
                text: messageData.message,
                time: messageData.time
            });
        }
    });

    // Personal/Private message handling
    socket.on('send_private_message', ({ toSocketId, message, time }) => {
        const sender = users[socket.id];
        if (sender) {
            // Send to specific socket ID
            io.to(toSocketId).emit('receive_private_message', {
                user: sender.name,
                text: message,
                time: time,
                fromSocketId: socket.id,
                isPrivate: true
            });

            // Also send back to sender so they see it in their view?
            // Or the client handles optimistically. Let's send it back to confirm.
            socket.emit('receive_private_message', {
                user: sender.name,
                text: message,
                time: time,
                toSocketId: toSocketId,
                isSelf: true,
                isPrivate: true
            });
        }
    });

    // --- WebRTC Signaling ---
    socket.on("join_video", ({ room }) => {
        // Add user to video room list
        if (!videoRooms[room]) {
            videoRooms[room] = [];
        }
        // Filter out self just in case
        const existingUsers = videoRooms[room].filter(id => id !== socket.id);
        videoRooms[room].push(socket.id);

        // Send list of existing users to the new joiner so they can initiate offers
        socket.emit("all_users", existingUsers);
    });

    socket.on("offer", ({ sdp, to }) => {
        io.to(to).emit("get_offer", { sdp, from: socket.id });
    });

    socket.on("answer", ({ sdp, to }) => {
        io.to(to).emit("get_answer", { sdp, from: socket.id });
    });

    socket.on("ice_candidate", ({ candidate, to }) => {
        io.to(to).emit("get_ice_candidate", { candidate, from: socket.id });
    });

    socket.on("leave_video", ({ room }) => {
        if (videoRooms[room]) {
            videoRooms[room] = videoRooms[room].filter(id => id !== socket.id);
        }
        // Notify others to remove their peer connection for this user
        socket.to(room).emit("user_left_video", { id: socket.id });
    });

    socket.on('disconnect', () => {
        const user = users[socket.id];
        if (user) {
            socket.to(user.room).emit('receive_message', {
                user: "Admin",
                text: `${user.name} has left.`
            });
            delete users[socket.id];

            // Update users list in room
            const usersInRoom = Object.values(users).filter(u => u.room === user.room);
            io.to(user.room).emit('room_users', usersInRoom);

            console.log(`${user.name} left`);
        }

        // Cleanup video rooms
        for (const room in videoRooms) {
            if (videoRooms[room].includes(socket.id)) {
                videoRooms[room] = videoRooms[room].filter(id => id !== socket.id);
                socket.to(room).emit("user_left_video", { id: socket.id });
            }
        }
    })
});

server.listen(port, () => {
    console.log(`Working on port ${port}`);
})
