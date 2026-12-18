const express = require("express");
const Route = express.Router();

const {
  postEnvironmentData,
  postWeatherData,
  postSensorData,
  postEndSeason,
  postStartSeason,
  postWeeklyReport,
} = require("../controllers/backendModuleController");

const {
  verifyDevicePassword,
  powerOffDevice,
  powerOffAllDevices,
  controlDevice,
} = require("../controllers/deviceControlController");

Route.post("/verifyDevicePassword", verifyDevicePassword);
Route.post("/powerOffDevice", powerOffDevice);
Route.post("/powerOffAllDevices", powerOffAllDevices);

Route.post("/deviceControl", controlDevice);
Route.post("/postEnvironmentData", postEnvironmentData);
Route.post("/postWeatherData", postWeatherData);
Route.post("/postSensorData", postSensorData);
Route.post("/postEndSeason", postEndSeason);
Route.post("/postStartSeason", postStartSeason);
Route.post("/postWeeklyReport", postWeeklyReport);

module.exports = Route;