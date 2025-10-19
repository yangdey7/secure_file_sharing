const mongoose = require('mongoose');

async function connectDB(mongoUri) {
  try {
    // Modern Mongoose automatically handles parser and topology options
    await mongoose.connect(mongoUri);
    console.log('MongoDB connected successfully');
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1); // Exit process if connection fails
  }
}

module.exports = connectDB;
