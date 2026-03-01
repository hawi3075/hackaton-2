// backend/server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "http://localhost:3000" }
});

// --- SCHEMAS ---

// Message Schema for Chat
const Message = mongoose.model('Message', new mongoose.Schema({
    room: String,
    user: String,
    initials: String,
    text: String,
    timestamp: { type: Date, default: Date.now }
}));

// Simple User Schema for Profile & Dark Mode
const User = mongoose.model('User', new mongoose.Schema({
    email: { type: String, unique: true },
    name: { type: String, default: "Hawi Spirit" },
    specialization: { type: String, default: "Ethiopian Church History" },
    darkMode: { type: Boolean, default: false }
}));

// --- API ROUTES ---

// Get User Profile & Settings
app.get('/api/user/:email', async (req, res) => {
    try {
        let user = await User.findOne({ email: req.params.email });
        if (!user) {
            // Create a default user if they don't exist yet
            user = await User.create({ email: req.params.email });
        }
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update Profile & Dark Mode
app.post('/api/user/update', async (req, res) => {
    try {
        const { email, name, specialization, darkMode } = req.body;
        const updatedUser = await User.findOneAndUpdate(
            { email },
            { name, specialization, darkMode },
            { new: true, upsert: true }
        );
        res.json(updatedUser);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- SOCKET.IO (CHAT LOGIC) ---

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on('join_room', async (roomId) => {
        socket.join(roomId);
        // Fetch history for this room
        const history = await Message.find({ room: roomId }).sort({ timestamp: 1 });
        socket.emit('message_history', history);
    });

    socket.on('send_message', async (data) => {
        const newMessage = new Message(data);
        await newMessage.save();
        io.to(data.room).emit('receive_message', data);
    });

    socket.on('disconnect', () => {
        console.log("User disconnected");
    });
});

// --- DATABASE CONNECTION ---

// FIX: Using MONGODB_URI as defined in your .env file
const dbURI = process.env.MONGODB_URI; 

if (!dbURI) {
    console.error("CRITICAL ERROR: MONGODB_URI is undefined in .env file!");
    process.exit(1);
}

mongoose.connect(dbURI)
    .then(() => {
        console.log("Connected to MongoDB Atlas (SpiritLib DB)");
        server.listen(5000, () => console.log("Backend live on port 5000"));
    })
    .catch(err => {
        console.error("MongoDB Connection Error:", err.message);
    });