const {
  query_getSensorData,
  query_getEnvironmentData,
  query_getWeatherData,
  query_getDeviceStatus,
  query_getAi_Analysis,
  query_getHistoryDataSensor,
  query_getHistoryCropComparision,
  query_getWeeklyReports,
  query_getserverActive,
} = require("../services/modules");

const { query_syncSeasonWeeks } = require("../services/backendModules");
const getSensorData = async (req, res) => {
  try {
    const data = await query_getSensorData();
    res.status(200).json(data);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

const getEnvironmentData = async (req, res) => {
  try {
    const result = await query_getEnvironmentData();
    res.status(200).json(result);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Interval Server Error",
    });
  }
};

const getWeatherData = async (req, res) => {
  try {
    const result = await query_getWeatherData();
    res.status(200).json(result);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Interval Server Error",
    });
  }
};

const getDeviceStatus = async (req, res) => {
  try {
    const result = await query_getDeviceStatus();
    res.status(200).json(result);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Interval Server Error",
    });
  }
};

const getAi_Analysis = async (req, res) => {
  try {
    const result = await query_getAi_Analysis();
    res.status(200).json(result);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Interval Server error",
    });
  }
};

const getHistoryDataSensor = async (req, res) => {
  try {
    const result = await query_getHistoryDataSensor();
    res.status(200).json(result);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

const getHistoryCropComparision = async (req, res) => {
  try {
    const result = await query_getHistoryCropComparision();
    res.status(200).json(result);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Interval Server Error",
    });
  }
};

const getWeeklyReports = async (req, res) => {
  try {
    const result = await query_getWeeklyReports();
    res.status(200).json(result);
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Interval Sever Error",
    });
  }
};

const getserverActive = async (req, res) => {
  try {
    // Đồng bộ tuần trước khi trả dữ liệu
    await query_syncSeasonWeeks();

    const result = await query_getserverActive();

    res.status(200).json(result);
  } catch (err) {
    console.error(err.message);

    res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

module.exports = {
  getSensorData,
  getEnvironmentData,
  getWeatherData,
  getDeviceStatus,
  getAi_Analysis,
  getHistoryDataSensor,
  getHistoryCropComparision,
  getWeeklyReports,
  getserverActive,
};
