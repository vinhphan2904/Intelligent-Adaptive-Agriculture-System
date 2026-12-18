let sensorData = {
  temperature: {
    value: null,
    sensor: "Nhiệt độ",
    unit: "°C",
    condition: "--",
    target: { min: null, max: null },
    min: null,
    max: null,
    connection: false,
    icon: "fa-solid fa-temperature-half",
    sensor_ID: "DEV_01",
  },
  humidity: {
    value: null,
    sensor: "Độ ẩm không khí",
    unit: "%",
    condition: "--",
    target: { min: null, max: null },
    min: null,
    max: null,
    connection: false,
    icon: "fa-solid fa-droplet",
    sensor_ID: "DEV_02",
  },
  soil: {
    value: null,
    sensor: "Độ ẩm đất",
    unit: "%",
    condition: "--",
    target: { min: null, max: null },
    min: null,
    max: null,
    connection: false,
    icon: "fa-solid fa-seedling",
    sensor_ID: "DEV_03",
  },
  light: {
    value: null,
    sensor: "Cường độ ánh sáng",
    unit: "Lux",
    condition: "--",
    target: { min: null, max: null },
    min: null,
    max: null,
    connection: false,
    icon: "fa-solid fa-sun",
    sensor_ID: "DEV_04",
  },
};

let environmentData = {
  temperature: {
    value: null,
    unit: "°C",
    sensor: "Nhiệt độ",
    icon: "fa-solid fa-temperature-half",
  },
  humidity: {
    value: null,
    unit: "%",
    sensor: "Độ ẩm không khí",
    icon: "fa-solid fa-droplet",
  },
};

let weather = {
  status: null,
  icon: "fa-solid fa-cloud-sun",
};

let devices_status = {
  fan: { status: false, lock: true, id: "DEV-01", location: "Trong nhà" },
  pump: { status: false, lock: true, id: "DEV-02", location: "Hệ thống máy bơm" },
  led: { status: false, lock: true, id: "DEV-03", location: "Trong nhà" },
  misting: { status: false, lock: true, id: "DEV-04", location: "Trong nhà" },
  window: { status: false, lock: true, id: "DEV-05", location: "Trong nhà" },
};

let ai_analysis = {
  message: null,
  statusClass: null,
  accuracy: null,
};

let timeLabels = [
  "00:00", "03:00", "06:00", "09:00",
  "12:00", "15:00", "18:00", "21:00",
];

let history_dataSensor = {
  temperature: { id: "DEV_01", value: [], unit: "°C" },
  humidity: { id: "DEV_02", value: [], unit: "%" },
  soil: { id: "DEV_03", value: [], unit: "%" },
  light: { id: "DEV_04", value: [], unit: "Lux" },
};

const chartColors = {
  temperature: "#ed985f",
  humidity: "#62a4df",
  soil: "#78b66a",
  light: "#e2b43f",
};

let history_crop_comparision = {};

let weeklyReports = {};

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// =====================================================
// INITIALIZE
// =====================================================
async function initialization() {
  await Promise.all([
    getSensorData(sensorData),
    getEnvironmentData(environmentData),
    getWeatherData(weather),
    getDeviceStatus(devices_status),
    getAi_Analysis(ai_analysis),
    getHistoryDataSensor(history_dataSensor),
    getHistoryCropComparision(history_crop_comparision),
    getWeeklyReports(weeklyReports),
  ]);
}
await initialization();

// =====================================================
// GET SENSOR DATA — map theo sensor_ID + guard null
// =====================================================
async function getSensorData(sensorData) {
  const url = "http://localhost:8080/sensorData";
  try {
    const res = await fetch(url);
    const data = await res.json();

    if (!Array.isArray(data) || data.length === 0) return;

    const byId = {
      DEV_01: "temperature",
      DEV_02: "humidity",
      DEV_03: "soil",
      DEV_04: "light",
    };

    data.forEach((row) => {
      const key = byId[row.sensor_id];
      if (!key || !sensorData[key]) return;

      // Cập nhật ngưỡng trước để tính condition
      if (row.min_value !== null && row.min_value !== undefined) {
        sensorData[key].min = row.min_value;
      }
      if (row.max_value !== null && row.max_value !== undefined) {
        sensorData[key].max = row.max_value;
      }
      if (row.target_min !== null && row.target_min !== undefined) {
        sensorData[key].target.min = row.target_min;
      }
      if (row.target_max !== null && row.target_max !== undefined) {
        sensorData[key].target.max = row.target_max;
      }
      if (row.unit) sensorData[key].unit = row.unit;

      // Value + connection + condition
      if (row.value !== null && row.value !== undefined) {
        sensorData[key].value = row.value;
        sensorData[key].connection = Boolean(row.connection);

        const v = row.value;
        const tMin = sensorData[key].target.min;
        const tMax = sensorData[key].target.max;

        if (tMin !== null && tMax !== null) {
          sensorData[key].condition =
            v >= tMin && v <= tMax ? "Bình thường" : "Cảnh báo";
        }
      }
    });
  } catch (err) {
    console.log(err.message);
  }
}

// =====================================================
// GET ENVIRONMENT DATA
// =====================================================
async function getEnvironmentData(environmentData) {
  const url = "http://localhost:8080/environmentData";
  try {
    const res = await fetch(url);
    const data = await res.json();

    if (!Array.isArray(data) || data.length === 0) return;

    for (const parameter of data) {
      for (const key of Object.keys(environmentData)) {
        if (parameter.parameter == environmentData[key].sensor) {
          if (parameter.value !== null && parameter.value !== undefined) {
            environmentData[key].value = parameter.value;
          }
          if (parameter.unit) environmentData[key].unit = parameter.unit;
        }
      }
    }
  } catch (err) {
    console.log(err.message);
  }
}

// =====================================================
// GET WEATHER DATA
// =====================================================
async function getWeatherData(weather) {
  const url = "http://localhost:8080/weatherData";
  try {
    const res = await fetch(url);
    const data = await res.json();

    // Weather rỗng sau reset → giữ nguyên null
    if (Array.isArray(data) && data.length > 0 && data[0].status_message) {
      weather.status = data[0].status_message;
    }
  } catch (err) {
    console.log(err.message);
  }
}

// =====================================================
// GET DEVICE STATUS
// =====================================================
async function getDeviceStatus(devices_status) {
  const url = "http://localhost:8080/deviceStatus";
  try {
    const respond = await fetch(url);
    const result = await respond.json();
    if (!respond.ok) throw new Error(result.message || "Server error");

    if (!Array.isArray(result) || result.length === 0) return;

    for (const device of result) {
      for (const key of Object.keys(devices_status)) {
        if (devices_status[key].id === device.device_id) {
          devices_status[key].status = Boolean(device.status);
          devices_status[key].lock = Boolean(device.lock);
        }
      }
    }
  } catch (err) {
    console.log(err.message);
  }
}

// =====================================================
// GET AI ANALYSIS
// =====================================================
async function getAi_Analysis(ai_analysis) {
  const url = "http://localhost:8080/ai_Analysis";
  try {
    const respond = await fetch(url);
    const res = await respond.json();
    if (!respond.ok) throw new Error(res.message || "Server Error");

    // AI rỗng sau reset → giữ nguyên null
    if (Array.isArray(res) && res.length > 0) {
      ai_analysis.message = res[0].message;
      ai_analysis.accuracy = res[0].accuracy;
      ai_analysis.statusClass = res[0].status;
    }
  } catch (err) {
    console.log(err.message);
  }
}

// =====================================================
// GET HISTORY SENSOR
// =====================================================
async function getHistoryDataSensor(history_dataSensor) {
  const url = "http://localhost:8080/historyDataSensor";
  try {
    const respond = await fetch(url);
    const result = await respond.json();
    if (!respond.ok) throw new Error(result.message || "Server Error");

    if (!Array.isArray(result) || result.length === 0) return;

    const tmp = {
      DEV_01: "temperature",
      DEV_02: "humidity",
      DEV_03: "soil",
      DEV_04: "light",
    };

    const data = result.reduce((acc, row) => {
      const key = row.sensor_id;
      if (!tmp[key]) return acc;
      if (!acc[tmp[key]]) {
        acc[tmp[key]] = { id: key, value: [], unit: row.unit };
      }
      if (row.average_value !== null && row.average_value !== undefined) {
        acc[tmp[key]].value.push(Number(row.average_value));
      }
      return acc;
    }, {});

    Object.assign(history_dataSensor, data);
  } catch (err) {
    console.log(err.message);
  }
}

// =====================================================
// GET HISTORY CROP COMPARISION
// =====================================================
async function getHistoryCropComparision(history_crop_comparision) {
  const url = "http://localhost:8080/historyCropComparision";
  try {
    const respond = await fetch(url);
    const res = await respond.json();
    if (!respond.ok) throw new Error(res.message || "Server Error");

    if (!Array.isArray(res) || res.length === 0) {
      // Nếu rỗng → clear
      if (Object.keys(history_crop_comparision).length > 0) {
        Object.keys(history_crop_comparision).forEach(
          (key) => delete history_crop_comparision[key],
        );
        document.dispatchEvent(new Event("history_crop_comparision_changed"));
      }
      return;
    }

    const tmp = {
      DEV_01: "temperature",
      DEV_02: "humidity",
      DEV_03: "soil",
      DEV_04: "light",
    };

    const data = res.reduce((acc, sensor) => {
      const key = sensor.sensor_id;
      const season = sensor.season_id;
      const week = sensor.week_id;

      if (!acc[season]) acc[season] = {};
      if (!acc[season][week]) {
        acc[season][week] = {
          date: formatDate(sensor.date),
          parameter: {},
        };
      }

      if (tmp[key]) {
        acc[season][week].parameter[tmp[key]] = {
          current: sensor.target_value,
          unit: sensor.unit,
        };
      }
      return acc;
    }, {});

    if (JSON.stringify(history_crop_comparision) != JSON.stringify(data)) {
      Object.keys(history_crop_comparision).forEach(
        (key) => delete history_crop_comparision[key],
      );
      Object.assign(history_crop_comparision, data);
      document.dispatchEvent(new Event("history_crop_comparision_changed"));
    }
  } catch (err) {
    console.log(err.message);
  }
}

// =====================================================
// GET WEEKLY REPORTS
// =====================================================
async function getWeeklyReports(weeklyReports) {
  const url = "http://localhost:8080/weeklyReports";
  try {
    const respond = await fetch(url);
    const res = await respond.json();
    if (!respond.ok) throw new Error(res.message || "Server Error");

    if (!Array.isArray(res) || res.length === 0) {
      // Rỗng → clear
      if (Object.keys(weeklyReports).length > 0) {
        Object.keys(weeklyReports).forEach((season) => {
          delete weeklyReports[season];
        });
      }
      return weeklyReports;
    }

    const data = res.reduce((acc, report) => {
      const season = report.season;
      const week = report.week;

      if (!acc[season]) acc[season] = {};
      if (!acc[season][week]) {
        acc[season][week] = {
          status: report.status,
          notes: report.notes,
          statusClass: report.statusClass,
          height: report.height,
          leaves: report.leaves,
          ai_message: report.ai_message,
          ai_accuracy: report.ai_accuracy,
          ai_status: report.ai_status,
        };
      }
      return acc;
    }, {});

    if (JSON.stringify(data) != JSON.stringify(weeklyReports)) {
      Object.keys(weeklyReports).forEach((season) => {
        delete weeklyReports[season];
      });
      Object.assign(weeklyReports, data);
    }

    return weeklyReports;
  } catch (err) {
    console.log(err.message);
  }
}

// =====================================================
// POLLING — 2s cho dữ liệu động
// =====================================================
setInterval(async () => {
  await Promise.all([
    getSensorData(sensorData),
    getEnvironmentData(environmentData),
    getWeatherData(weather),
    getDeviceStatus(devices_status),
    getAi_Analysis(ai_analysis),
  ]);
}, 2000);

// POLLING — 5s cho dữ liệu ít đổi
setInterval(async () => {
  await Promise.all([
    getHistoryDataSensor(history_dataSensor),
    getHistoryCropComparision(history_crop_comparision),
    getWeeklyReports(weeklyReports),
  ]);
}, 5000);

export {
  sensorData,
  environmentData,
  weather,
  devices_status,
  ai_analysis,
  timeLabels,
  history_dataSensor,
  chartColors,
  history_crop_comparision,
  weeklyReports,
};