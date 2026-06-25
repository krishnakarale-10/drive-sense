const mongoose = require("mongoose");
const Redis = require("ioredis");

// Initialize Redis Client
const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
console.log(`🔌 Initializing Redis client at ${redisUrl}...`);
const redisClient = new Redis(redisUrl, {
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
});

redisClient.on("connect", () => {
  console.log("✅ Redis client connected successfully");
});

redisClient.on("error", (err) => {
  console.error("🔥 Redis Client Error:", err.message);
});

// MongoDB Connection
const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/driverinfo";
    console.log(`🔌 Connecting to MongoDB at ${mongoUri}...`);
    
    await mongoose.connect(mongoUri);
    console.log("✅ MongoDB connected successfully");
  } catch (error) {
    console.error("🔥 MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = {
  connectDB,
  redisClient,
};
