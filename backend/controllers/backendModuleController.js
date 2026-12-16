const {
  query_postEnvironmentData,
  query_postWeatherData,
  query_postSensorData,
  query_postEndSeason,
  query_postStartSeason,
  query_syncSeasonWeeks
} = require("../services/backendModules");

const postEnvironmentData = async (req, res) => {
  try {
    await query_postEnvironmentData();
    res.status(201).json({
      message: "Update Environment Data success",
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Interval Server Error",
    });
  }
};

const postWeatherData = async (req, res) => {
  try {
    await query_postWeatherData();
    res.status(201).json({
      message: "Update weather success",
    });
  } catch (err) {
    res.status(500).json({
      message: "Interval Server Error",
    });
  }
};

const postSensorData = async (req, res) => {
  try {
    await query_postSensorData();
    res.status(201).json({
      message: "Insert sensorData success",
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Interval Server Error",
    });
  }
};

const postEndSeason = async (req, res) => {
  try {
    await query_postEndSeason(Number(req.body));
    res.status(201).json({
      message: "Success",
    });
  } catch (err) {
    res.status(500).json({
      message: "Interval Server Error",
    });
  }
};

const postStartSeason = async (req, res) => {
  try {
    const seasonId = await query_postStartSeason();

    res.status(201).json({
      message: "Start season success",
      seasonId
    });

  } catch (err) {

    console.log(err.message);

    res.status(400).json({
      message: err.message
    });

  }
};

module.exports = {
  postEnvironmentData,
  postWeatherData,
  postSensorData,
  postEndSeason,
  postStartSeason,
};
