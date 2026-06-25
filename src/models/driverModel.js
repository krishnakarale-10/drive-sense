const mongoose = require("mongoose");

const driverSchema = new mongoose.Schema(
  {
    driverID: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    driverName: {
      type: String,
      required: true,
    },
    licenseNumber: {
      type: String,
      required: true,
    },
    phoneNumber: {
      type: String,
      required: true,
    },
    age: {
      type: Number,
      required: true,
    },
    vehicleID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "vehicles",
      required: true,
    },
  },
  { collection: "drivers", timestamps: true }
);

module.exports = mongoose.model("drivers", driverSchema);
