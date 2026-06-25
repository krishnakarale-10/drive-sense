const mongoose = require("mongoose");

const logSchema = new mongoose.Schema(
  {
    driverID: {
      type: Number,
      required: true,
      index: true,
    },
    overSpeedCount: {
      type: Number,
      default: 0,
      required: true,
    },
    harshBrakeCount: {
      type: Number,
      default: 0,
      required: true,
    },
    isDrunk: {
      type: Boolean,
      default: false,
      required: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    lastOverSpeedCount: {
      type: Number,
      default: 0,
    },
    lastHarshBrakeCount: {
      type: Number,
      default: 0,
    },
    
    // OBD telemetry snapshot (for live reference / historical logs)
    engineRPM: {
      type: Number,
      default: 0,
    },
    engineLoad: {
      type: Number,
      default: 0,
    },
    coolantTemp: {
      type: Number,
      default: 0,
    },
    fuelSystemStatus: {
      type: String,
      default: "N/A",
    },
    longTermFuelTrim: {
      type: Number,
      default: 0,
    },
    intakePressure: {
      type: Number,
      default: 0,
    },
    timingAdvance: {
      type: Number,
      default: 0,
    },
    intakeAirTemp: {
      type: Number,
      default: 0,
    },
  },
  { collection: "driverlogs" }
);

logSchema.index({ date: -1 });

module.exports = mongoose.model("driverlog", logSchema);
