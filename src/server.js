// Load environment variables first
require("dotenv").config();

const { connectDB, redisClient } = require("./config/db");
const { connectMQTT } = require("./config/mqtt");
const { createLiveApp, createMainApp } = require("./app");
const mongoose = require("mongoose");

// Pre-register Mongoose schemas to prevent "Schema hasn't been registered" errors during populates
require("./models/vehicleModel");
require("./models/driverModel");
require("./models/driverLogModel");

const main = async () => {
  try {
    console.log("🚀 Starting Unified IoT Backend...");

    // 1. Connect to Databases
    await connectDB();

    // 2. Initialize MQTT Subscriber Client
    let mqttClient = null;
    try {
      mqttClient = connectMQTT();
    } catch (mqttError) {
      console.error("⚠️ Failed to initialize MQTT Client:", mqttError.message);
      console.log("👉 The server will continue running without MQTT listener.");
    }

    // 3. Create Express apps
    const liveApp = createLiveApp();
    const mainApp = createMainApp();

    // 4. Start HTTP Servers
    const livePort = process.env.LIVE_PORT || 3000;
    const liveServer = liveApp.listen(livePort, () => {
      console.log(`🚀 Live Telemetry Server running on port ${livePort}`);
    });

    const mainPort = process.env.PORT || 8000;
    const mainServer = mainApp.listen(mainPort, () => {
      console.log(`🚀 History & Update Server running on port ${mainPort}`);
    });

    // 5. Handle Graceful Shutdown
    const shutdown = async (signal) => {
      console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
      
      // Close HTTP servers
      liveServer.close(() => console.log("🔒 Live Server closed"));
      mainServer.close(() => console.log("🔒 History Server closed"));

      // Close MQTT connection
      if (mqttClient && mqttClient.connected) {
        mqttClient.end(false, () => console.log("🔒 MQTT connection closed"));
      }

      // Close Redis connection
      try {
        await redisClient.quit();
        console.log("🔒 Redis client connection closed");
      } catch (err) {
        console.error("🔥 Error closing Redis connection:", err.message);
      }

      // Close MongoDB connection
      try {
        await mongoose.connection.close();
        console.log("🔒 MongoDB connection closed");
      } catch (err) {
        console.error("🔥 Error closing MongoDB connection:", err.message);
      }

      console.log("👋 Shutdown complete. Exiting.");
      process.exit(0);
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));

  } catch (error) {
    console.error("🔥 Server startup failed:", error.stack);
    process.exit(1);
  }
};

main();
