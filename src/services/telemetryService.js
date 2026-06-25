const { redisClient } = require("../config/db");

/**
 * Saves live telemetry data to Redis hash.
 * @param {Object} data - Telemetry data payload
 */
const saveTelemetry = async (data) => {
  const {
    driverID,
    speed = 0,
    latitude = 0,
    longitude = 0,
    isDrunk = false,
    engineRPM = 0,
    engineLoad = 0,
    coolantTemp = 0,
    fuelSystemStatus = "N/A",
    longTermFuelTrim = 0,
    intakePressure = 0,
    timingAdvance = 0,
    intakeAirTemp = 0,
  } = data;

  if (!driverID) {
    throw new Error("Missing driverID in telemetry payload");
  }

  const key = `driverID:${driverID}`;

  // Store in Redis hash. All values will be serialized to strings by Redis.
  await redisClient.hset(
    key,
    "driverID", driverID,
    "speed", speed,
    "latitude", latitude,
    "longitude", longitude,
    "isDrunk", isDrunk,
    "engineRPM", engineRPM,
    "engineLoad", engineLoad,
    "coolantTemp", coolantTemp,
    "fuelSystemStatus", fuelSystemStatus,
    "longTermFuelTrim", longTermFuelTrim,
    "intakePressure", intakePressure,
    "timingAdvance", timingAdvance,
    "intakeAirTemp", intakeAirTemp
  );
};

/**
 * Fetches live telemetry data from Redis, with a fallback to MongoDB if Redis is down or key is missing.
 * @param {number|string} driverID - ID of the driver
 * @returns {Promise<Object|null>} - Returns clean telemetry object or null if driver not found
 */
const getTelemetry = async (driverID) => {
  try {
    const key = `driverID:${driverID}`;
    const exists = await redisClient.exists(key);

    if (exists) {
      const data = await redisClient.hgetall(key);
      const cleanData = {};
      for (const [k, v] of Object.entries(data || {})) {
        cleanData[k] = v !== null && v !== undefined ? v.toString() : "";
      }
      // Map isDrunk to drunk_status boolean
      cleanData.drunk_status = cleanData.isDrunk === "true" || cleanData.isDrunk === "1" || cleanData.isDrunk === true;
      return cleanData;
    }
  } catch (redisErr) {
    console.warn(`⚠️ Redis offline or errored. Falling back to MongoDB logs for telemetry of driver ${driverID}:`, redisErr.message);
  }

  // Fallback to MongoDB logs
  try {
    const DriverLog = require("../models/driverLogModel");
    const latestLog = await DriverLog.findOne({ driverID }).sort({ date: -1 });

    if (latestLog) {
      return {
        driverID: driverID.toString(),
        speed: "0", // Fallback speed
        latitude: "18.5204", // Default Pune Coordinates
        longitude: "73.8567",
        isDrunk: latestLog.isDrunk ? "true" : "false",
        drunk_status: latestLog.isDrunk,
        
        // OBD telemetry fields
        engineRPM: (latestLog.engineRPM || 0).toString(),
        engineLoad: (latestLog.engineLoad || 0).toString(),
        coolantTemp: (latestLog.coolantTemp || 0).toString(),
        fuelSystemStatus: latestLog.fuelSystemStatus || "N/A",
        longTermFuelTrim: (latestLog.longTermFuelTrim || 0).toString(),
        intakePressure: (latestLog.intakePressure || 0).toString(),
        timingAdvance: (latestLog.timingAdvance || 0).toString(),
        intakeAirTemp: (latestLog.intakeAirTemp || 0).toString()
      };
    }
  } catch (mongoErr) {
    console.error("🔥 MongoDB fallback query for telemetry also failed:", mongoErr.message);
  }

  return null;
};

module.exports = {
  saveTelemetry,
  getTelemetry,
};
