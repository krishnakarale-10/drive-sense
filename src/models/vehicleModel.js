const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
  {
    vehicleID: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    vehicleName: {
      type: String,
      required: true,
    },
    model: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: true,
    },
    fuleType: {
      type: String,
      required: true,
    },
    numberPlateNo: {
      type: String,
      required: true,
    },
  },
  { collection: "vehicles", timestamps: true }
);

module.exports = mongoose.model("vehicles", vehicleSchema);
