const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  room: { 
    type: String, 
    required: true // e.g., "Seekers Square"
  },
  user: { 
    type: String, 
    required: true // e.g., "Dr. Abba Gabriel"
  },
  initials: { 
    type: String 
  },
  text: { 
    type: String, 
    required: true 
  },
  timestamp: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Message', MessageSchema);