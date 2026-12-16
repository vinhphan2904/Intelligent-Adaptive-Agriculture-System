const express = require("express");
const Route = express.Router();

const {
  postEnvironmentData,
  postWeatherData,
  postSensorData,
  postEndSeason,
  postStartSeason
} = require("../controllers/backendModuleController");

const {
  verifyDevicePassword,
  controlDevice
} = require("../controllers/deviceControlController");

Route.post("/verifyDevicePassword", verifyDevicePassword);

Route.post("/deviceControl", controlDevice);
Route.post("/postEnvironmentData", postEnvironmentData);
Route.post("/postWeatherData", postWeatherData);
Route.post("/postSensorData", postSensorData);
Route.post("/postEndSeason", postEndSeason);
Route.post("/postStartSeason",postStartSeason);

module.exports = Route;
