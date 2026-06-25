// scripts/seed.js
require("dotenv").config();

const mongoose = require("mongoose");
const Redis = require("ioredis");

const Vehicle = require("../src/models/vehicleModel");
const Driver = require("../src/models/driverModel");
const DriverLog = require("../src/models/driverLogModel");

const seed = async () => {
  let redisClient = null;
  try {
    console.log("🌱 Starting Database Seed Process...");

    // 1. Connect to MongoDB
    const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/driverinfo";
    console.log(`🔌 Connecting to MongoDB: ${mongoUri}`);
    await mongoose.connect(mongoUri);
    console.log("✅ MongoDB Connected");

    // 2. Connect to Redis
    const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
    console.log(`🔌 Connecting to Redis: ${redisUrl}`);
    redisClient = new Redis(redisUrl);
    console.log("✅ Redis Connected");

    // 3. Clean MongoDB Collections
    console.log("🧹 Cleaning MongoDB collections...");
    await Vehicle.deleteMany({});
    await Driver.deleteMany({});
    await DriverLog.deleteMany({});
    console.log("✅ Collections cleaned");

    // 4. Create Vehicle
    console.log("🚗 Seeding Vehicle...");
    const sampleVehicle = await Vehicle.create({
      vehicleID: "400010",
      vehicleName: "Volkswagen",
      model: "Polo GT",
      type: "Sedan",
      fuleType: "Petrol", // Matching frontend typo
      numberPlateNo: "MH 13 MC 6969",
    });
    console.log(`✅ Vehicle created: ${sampleVehicle.vehicleName} ${sampleVehicle.model} (${sampleVehicle._id})`);

    // 5. Create Drivers
    console.log("👤 Seeding Drivers...");
    const driver1 = await Driver.create({
      driverID: 300001,
      driverName: "Sanjana",
      licenseNumber: "DL-13202100456",
      phoneNumber: "+91 98765 43210",
      age: 24,
      vehicleID: sampleVehicle._id,
    });
    console.log(`✅ Driver 1 created: ${driver1.driverName} (ID: ${driver1.driverID})`);

    const driver2 = await Driver.create({
      driverID: 300002,
      driverName: "John Doe",
      licenseNumber: "DL-14202200987",
      phoneNumber: "+91 99999 88888",
      age: 32,
      vehicleID: sampleVehicle._id,
    });
    console.log(`✅ Driver 2 created: ${driver2.driverName} (ID: ${driver2.driverID})`);

    // 6. Create Historical Logs (Last 10 Days)
    console.log("📊 Seeding 10 days of historical logs for both drivers...");
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const drivers = [driver1.driverID, driver2.driverID];
    
    // Cumulative trackers to simulate ESP32 counts
    let cumOverspeed = { [driver1.driverID]: 0, [driver2.driverID]: 0 };
    let cumHarshBrake = { [driver1.driverID]: 0, [driver2.driverID]: 0 };

    for (let i = 9; i >= 0; i--) {
      const logDate = new Date(today);
      logDate.setDate(today.getDate() - i);

      for (const dId of drivers) {
        // Increment counts slightly every day
        const dailyOS = Math.floor(Math.random() * 5) + 1; // 1-5 overspeeds
        const dailyHB = Math.floor(Math.random() * 3) + 1; // 1-3 harsh brakes

        cumOverspeed[dId] += dailyOS;
        cumHarshBrake[dId] += dailyHB;

        await DriverLog.create({
          driverID: dId,
          date: logDate,
          overSpeedCount: dailyOS, // Daily count
          harshBrakeCount: dailyHB, // Daily count
          lastOverSpeedCount: cumOverspeed[dId], // Cumulative count (ESP32 snapshot)
          lastHarshBrakeCount: cumHarshBrake[dId], // Cumulative count (ESP32 snapshot)
          isDrunk: false,
          
          // OBD Telemetry Snapshot
          engineRPM: Math.floor(Math.random() * 1000) + 1500, // 1500 - 2500 RPM
          engineLoad: parseFloat((Math.random() * 30 + 20).toFixed(1)), // 20% - 50%
          coolantTemp: Math.floor(Math.random() * 15) + 80, // 80 - 95 C
          fuelSystemStatus: "Closed loop",
          longTermFuelTrim: parseFloat((Math.random() * 4 - 2).toFixed(1)), // -2.0 to 2.0%
          intakePressure: Math.floor(Math.random() * 20) + 30, // 30 - 50 kPa
          timingAdvance: parseFloat((Math.random() * 10 + 10).toFixed(1)), // 10 - 20 deg
          intakeAirTemp: Math.floor(Math.random() * 10) + 35, // 35 - 45 C
        });
      }
    }
    console.log("✅ Historical logs seeded successfully");

        // 7. Seed Live Telemetry in Redis
    console.log("🔌 Seeding active live telemetry in Redis...");
    try {
      // Driver 300001 - Active driving
      await redisClient.hset(
        `driverID:300001`,
        "driverID", 300001,
        "speed", 78,
        "latitude", 18.5204,
        "longitude", 73.8567,
        "isDrunk", "false",
        "engineRPM", 2350,
        "engineLoad", 42.5,
        "coolantTemp", 88,
        "fuelSystemStatus", "Closed loop",
        "longTermFuelTrim", 1.2,
        "intakePressure", 41,
        "timingAdvance", 16.5,
        "intakeAirTemp", 38
      );

      // Driver 300002 - Parked / Idle
      await redisClient.hset(
        `driverID:300002`,
        "driverID", 300002,
        "speed", 0,
        "latitude", 18.5135,
        "longitude", 73.8512,
        "isDrunk", "false",
        "engineRPM", 800,
        "engineLoad", 12.0,
        "coolantTemp", 75,
        "fuelSystemStatus", "Open loop",
        "longTermFuelTrim", 0.0,
        "intakePressure", 28,
        "timingAdvance", 5.0,
        "intakeAirTemp", 34
      );
      console.log("✅ Redis live telemetry seeded successfully");
    } catch (redisErr) {
      console.warn("⚠️ Redis seeding failed (Redis might be offline/unavailable):", redisErr.message);
    }

    console.log("🎉 Database seeding completed successfully!");
  } catch (error) {
    console.error("🔥 Seeding failed with error:", error.stack);
  } finally {
    // Close connections
    if (redisClient) {
      await redisClient.quit();
      console.log("🔒 Redis connection closed");
    }
    await mongoose.connection.close();
    console.log("🔒 MongoDB connection closed");
    process.exit(0);
  }
};

seed();
