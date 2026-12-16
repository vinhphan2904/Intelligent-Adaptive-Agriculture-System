let sensorData = {
  temperature: {
    value: 25,
    sensor: "Nhiệt độ",
    unit: "°C",
    condition: "Bình thường",
    target: {
      min: 25,
      max: 30,
    },
    min: 20,
    max: 35,
    connection: true,
    icon: "fa-solid fa-temperature-half",
    sensor_ID: "DEV_01",
  },
  humidity: {
    value: 24,
    sensor: "Độ ẩm không khí",
    unit: "%",
    condition: "Bình thường",
    target: {
      min: 25,
      max: 30,
    },
    min: 20,
    max: 35,
    connection: true,
    icon: "fa-solid fa-droplet",
    sensor_ID: "DEV_02",
  },
  soil: {
    value: 29,
    sensor: "Độ ẩm đất",
    unit: "%",
    condition: "Bình thường",
    target: {
      min: 25,
      max: 30,
    },
    min: 20,
    max: 35,
    connection: true,
    icon: "fa-solid fa-seedling",
    sensor_ID: "DEV_03",
  },
  light: {
    value: 700,
    sensor: "Cường độ ánh sáng",
    unit: "Lux",
    condition: "Bình thường",
    target: {
      min: 400,
      max: 600,
    },
    min: 100,
    max: 800,
    connection: true,
    icon: "fa-solid fa-sun",
    sensor_ID: "DEV_04",
  },
};

let environmentData = {
  temperature: {
    value: 33,
    unit: "°C",
    sensor: "Nhiệt độ",
    icon: "fa-solid fa-temperature-half",
  },
  humidity: {
    value: 70,
    unit: "%",
    sensor: "Độ ẩm không khí",
    icon: "fa-solid fa-droplet",
  },
};

let weather = {
  status: "Bình thường",

  icon: "fa-solid fa-cloud-sun",
};

let devices_status = {
  fan: {
    status: true,
    lock: true,
    id: "DEV-01",
    location: "Trong nhà",
  },
  pump: {
    status: true,
    lock: true,
    id: "DEV-02",
    location: "Hệ thống máy bơm",
  },
  led: {
    status: true,
    lock: true,
    id: "DEV-03",
    location: "Trong nhà",
  },
  misting: {
    status: false,
    lock: true,
    id: "DEV-04",
    location: "Trong nhà",
  },
  window: {
    status: false,
    lock: true,
    id: "DEV-05",
    location: "Trong nhà",
  },
};

let ai_analysis = {
  message: "Cây phát triển chậm",
  statusClass: "good",
  accuracy: 80,
};

let timeLabels = [
  "00:00",
  "03:00",
  "06:00",
  "09:00",
  "12:00",
  "15:00",
  "18:00",
  "21:00",
];

let history_dataSensor = {
  temperature: {
    id: "DEV_01",
    value: [25, 24, 25, 28, 32, 31, 29, 28.5],
    unit: "°C",
  },
  humidity: {
    id: "DEV_02",
    value: [25, 24, 25, 28, 32, 31, 29, 28.5],
    unit: "%",
  },
  soil: {
    id: "DEV_03",
    value: [25, 24, 25, 28, 32, 31, 29, 28.5],
    unit: "%",
  },
  light: {
    id: "DEV_04",
    value: [25, 24, 25, 28, 32, 31, 29, 28.5],
    unit: "Lux",
  },
};

const chartColors = {
  temperature: "#ed985f",
  humidity: "#62a4df",
  soil: "#78b66a",
  light: "#e2b43f",
};

let history_crop_comparision = {
  1: {
    1: {
      date: "01/11/2026",
      parameters: {
        temperature: {
          current: 25,
          unit: "°C",
        },
        humidity: {
          current: 70,
          unit: "%",
        },
        soil: {
          current: 60,
          unit: "%",
        },
        light: {
          current: 15000,
          unit: "lux",
        },
      },
    },

    2: {
      date: "01/12/2026",
      parameters: {
        temperature: {
          current: 26,
          unit: "°C",
        },
        humidity: {
          current: 80,
          unit: "%",
        },
        soil: {
          current: 60,
          unit: "%",
        },
        light: {
          current: 10000,
          unit: "lux",
        },
      },
    },
  },
};

let weeklyReports = {
  1: {
    1: {
      status: "Tốt",
      notes: "Cây phát triển tốt.",
      statusClass: "good",
      height: 4,
      leaves: 2,
      added_at: "2026-11-01 08:00:00",
    },
    2: {
      status: "Tốt",
      notes: "Nhiều lá mới xuất hiện.",
      statusClass: "good",
      height: 6,
      leaves: 4,
      added_at: "2026-11-08 08:00:00",
    },
    3: {
      status: "Bình thường",
      notes: "Sự phát triển tương đối ổn định.",
      statusClass: "normal",
      height: 8,
      leaves: 5,
      added_at: "2026-11-15 08:00:00",
    },
    4: {
      status: "Tốt",
      notes: "Cây phát triển khỏe mạnh.",
      statusClass: "good",
      height: 10,
      leaves: 7,
      added_at: "2026-11-22 08:00:00",
    },
  },

  2: {
    1: {
      status: "Bình thường",
      notes: "Cây phát triển chậm hơn dự kiến.",
      statusClass: "normal",
      height: 4,
      leaves: 2,
      added_at: "2026-11-01 08:15:00",
    },
    2: {
      status: "Tệ",
      notes: "Cây chậm phát triển.",
      statusClass: "bad",
      height: 5,
      leaves: 3,
      added_at: "2026-11-08 08:15:00",
    },
    3: {
      status: "Tốt",
      notes: "Cây bắt đầu phát triển ổn định.",
      statusClass: "good",
      height: 8,
      leaves: 6,
      added_at: "2026-11-15 08:15:00",
    },
    4: {
      status: "Tốt",
      notes: "Cây phát triển tốt và có nhiều lá mới.",
      statusClass: "good",
      height: 11,
      leaves: 8,
      added_at: "2026-11-22 08:15:00",
    },
  },
};

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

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
    console.log(weeklyReports),
  ]);
}
await initialization();
async function getSensorData(sensorData) {
  const url = "http://localhost:8080/sensorData";
  try {
    const res = await fetch(url);
    const data = await res.json();
    Object.values(sensorData).forEach((sensor, index) => {
      const value = data[index];
      sensor.value = value["value"];
      sensor.unit = value["unit"];
      sensor.condition = value["condition_status"];
      sensor.target.min = value["target_min"];
      sensor.target.max = value["target_max"];
      sensor.min = value["target_min"];
      sensor.max = value["target_max"];
      sensor.connection = Boolean(value["connection"]);
    });
    console.log("YES");
  } catch (err) {
    console.log(err.message);
  }
}

async function getEnvironmentData(environmentData) {
  const url = "http://localhost:8080/environmentData";
  try {
    const res = await fetch(url);
    const data = await res.json();
    console.log("YES");
    for (const parameter of data) {
      for (const key of Object.keys(environmentData)) {
        if (parameter.parameter == environmentData[key].sensor) {
          environmentData[key].value = parameter.value;
          environmentData[key].unit = parameter.unit;
        }
      }
    }
  } catch (err) {
    console.log(err.message);
  }
}

async function getWeatherData(weather) {
  const url = "http://localhost:8080/weatherData";
  try {
    const res = await fetch(url);
    const data = await res.json();
    console.log("YES");
    weather.status = data[0].status_message;
  } catch (err) {
    console.log(err.message);
  }
}

async function getDeviceStatus(devices_status) {
  const url = "http://localhost:8080/deviceStatus";
  try {
    const respond = await fetch(url);
    const result = await respond.json();
    if (!respond.ok) {
      throw new Error(result.message || "Server error");
    }
    for (const device of result) {
      for (const key of Object.keys(devices_status)) {
        if (devices_status[key].id === device.device_id) {
          devices_status[key].status = device.status;
          devices_status[key].lock = device.lock;
        }
      }
    }
    console.log("YES");
  } catch (err) {
    console.log(err.message);
  }
}

async function getAi_Analysis(ai_analysis) {
  const url = "http://localhost:8080/ai_Analysis";
  try {
    const respond = await fetch(url);
    const res = await respond.json();
    if (!respond.ok)
      throw new Error(
        `HTTP ${respond.respond} : ${res.message || "Server Error"}`,
      );
    console.log("YES");
    ai_analysis.message = res[0].message;
    ai_analysis.accuracy = res[0].accuracy;
    ai_analysis.statusClass = res[0].status;
  } catch (err) {
    console.log(err.message);
  }
}

async function getHistoryDataSensor(history_dataSensor) {
  const url = "http://localhost:8080/historyDataSensor";
  try {
    const respond = await fetch(url);
    const result = await respond.json();
    if (!respond.ok) throw new Error(result.message || "Server Error");
    const tmp = {
      DEV_01: "temperature",
      DEV_02: "humidity",
      DEV_03: "soil",
      DEV_04: "light",
    };
    const data = result.reduce((acc, row) => {
      const key = row.sensor_id;
      if (!acc[tmp[key]]) {
        acc[tmp[key]] = {
          id: key,
          value: [],
          unit: row.unit,
        };
      }
      acc[tmp[key]].value.push(Number(row.average_value));
      return acc;
    }, {});
    Object.assign(history_dataSensor, data);
    console.log("YES");
  } catch (err) {
    console.log(err.message);
  }
}

async function getHistoryCropComparision(history_crop_comparision) {
  const url = "http://localhost:8080/historyCropComparision";
  try {
    const respond = await fetch(url);
    const res = await respond.json();
    if (!respond.ok) throw new Error(res.message || "Server Error");
    console.log("YES");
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
      if (!acc[season]) {
        acc[season] = {};
      }
      if (!acc[season][week]) {
        acc[season][week] = {
          date: formatDate(sensor.date),
          parameter: {},
        };
      }
      acc[season][week].parameter[tmp[key]] = {
        current: sensor.target_value,
        unit: sensor.unit,
      };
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

async function getWeeklyReports(weeklyReports) {
  const url = "http://localhost:8080/weeklyReports";
  try {
    const respond = await fetch(url);
    const res = await respond.json();
    if (!respond.ok) throw new Error(res.message || "Server Error");
    const data = res.reduce((acc, report) => {
      const season = report.season;
      const week = report.week;
      if (!acc[season]) acc[season] = {};
      if (!acc[season][week])
        acc[season][week] = {
          status: report.status,
          notes: report.notes,
          statusClass: report.statusClass,
          height: report.height,
          leaves: report.leaves,
        };
      return acc;
    }, {});
    if (JSON.stringify(data) != JSON.stringify(weeklyReports)) {
      Object.keys(weeklyReports).forEach((season) => {
        delete weeklyReports[season];
      });
      Object.assign(weeklyReports, data);
    }

    console.log("YES");
    return weeklyReports;
  } catch (err) {
    console.log(err.message);
  }
}


setInterval(async () => {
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
}, 2000);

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
