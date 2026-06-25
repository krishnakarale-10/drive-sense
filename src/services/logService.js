const Driver = require("../models/driverModel");
const DriverLog = require("../models/driverLogModel");

/**
 * Updates or creates today's daily log in MongoDB based on raw telemetry values.
 * Calculates daily incident counts by subtracting yesterday's cumulative counts.
 * @param {Object} data - Update data payload
 */
const updateDriverLog = async (data) => {
  const {
    driverID,
    overSpeedCount = 0,
    harshBrakeCount = 0,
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
    throw new Error("Missing driverID in log update payload");
  }

  // 1. Verify driver exists in database
  const driverExists = await Driver.findOne({ driverID });
  if (!driverExists) {
    throw new Error(`Driver ID ${driverID} not found in database`);
  }

  // 2. Determine daily increments by checking previous logs
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Fetch last 2 logs sorted by date descending to find yesterday's last values
  const lastLogs = await DriverLog.find({ driverID }).sort({ date: -1 }).limit(2);

  let yesterdayLog = null;
  if (lastLogs.length > 0) {
    // If the latest log is not from today, it's yesterday's log
    if (lastLogs[0].date.toDateString() !== today.toDateString()) {
      yesterdayLog = lastLogs[0];
    } else if (lastLogs.length > 1) {
      // If the latest log is from today, then the second latest log is yesterday's
      yesterdayLog = lastLogs[1];
    }
  }

  const lastOverSpeed = yesterdayLog?.lastOverSpeedCount || 0;
  const lastHarshBrake = yesterdayLog?.lastHarshBrakeCount || 0;

  const dailyOverSpeed = Math.max(overSpeedCount - lastOverSpeed, 0);
  const dailyHarshBrake = Math.max(harshBrakeCount - lastHarshBrake, 0);

  // 3. Upsert today's log entry
  const updatedLog = await DriverLog.findOneAndUpdate(
    { driverID, date: today },
    {
      $set: {
        overSpeedCount: dailyOverSpeed,
        harshBrakeCount: dailyHarshBrake,
        lastOverSpeedCount: overSpeedCount,
        lastHarshBrakeCount: harshBrakeCount,
        isDrunk,
        engineRPM,
        engineLoad,
        coolantTemp,
        fuelSystemStatus,
        longTermFuelTrim,
        intakePressure,
        timingAdvance,
        intakeAirTemp,
      },
    },
    { upsert: true, new: true }
  );

  return updatedLog;
};

/**
 * Retrieves the driver info populated with vehicle, and the last 10 logs.
 * @param {number|string} driverID - ID of the driver
 * @returns {Promise<Object>} - Contains driverinfo and driverLogs
 */
const getDriverLogs = async (driverID) => {
  const driverInfo = await Driver.findOne({ driverID }).populate("vehicleID");
  if (!driverInfo) {
    throw new Error(`Driver ID ${driverID} not found`);
  }

  // Get last 10 logs (oldest first or newest first? Frontend sorts them, but we sort by date ascending/descending)
  // Original Server 2 `/log` sorted by 'date' (which is ascending in mongoose by default, limit 10).
  // Wait! In main.js line 111, it sorts by { date: -1 } limit 10, then in vehicleModel.js line 115 it sorts by 'date' (asc).
  // Let's sort by date descending so we get the 10 most recent logs, then the frontend will format them correctly.
  // Actually, let's keep it consistent: sort by date descending and limit 10.
  const driverLogs = await DriverLog.find({ driverID })
    .sort({ date: -1 })
    .limit(10);

  // Reverse them if the frontend expects chronological order (newest on the right of charts)
  // Let's check frontend:
  // "historicalData.driverLogs.forEach(log => { ... })" -> it maps log.date.split('T')[0] to chart indices.
  // It doesn't care about order because it maps to indices based on date calculation! So descending order is perfect.
  return {
    driverinfo: driverInfo,
    driverLogs: driverLogs,
  };
};

module.exports = {
  updateDriverLog,
  getDriverLogs,
};
