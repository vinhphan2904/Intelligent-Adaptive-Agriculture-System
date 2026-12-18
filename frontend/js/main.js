import {
  sensorData,
  environmentData,
  devices_status,
  weather,
  ai_analysis,
} from "../data/sensorData.js";

let ai_analysis_card = document.querySelector(".ai-result");

function updateSensorCard() {
  Object.entries(sensorData).forEach(([key, value]) => {
    const element = document.querySelector(`.sensor-card.${key}-sensor`);
    if (!element) return;

    const displayValue =
      value.value === null || value.value === undefined
        ? "--"
        : `${value.value}${value.unit}`;
    const displayCondition = value.condition || "--";

    element.innerHTML = `
      <div class="sensor-icon ${key}">
        <i class="${value.icon}"></i>
      </div>
      <p>${value.sensor}</p>
      <h2>${displayValue}</h2>
      <span>${displayCondition}</span>
    `;
  });
}

function updateEnvironment() {
  Object.entries(environmentData).forEach(([keys, values]) => {
    const element = document.querySelector(`.weather-item.${keys}-environment`);
    if (!element) return;

    const displayValue =
      values.value === null || values.value === undefined
        ? "--"
        : `${values.value}${values.unit}`;

    element.innerHTML = `
      <i class="${values.icon}"></i>
      <p>${values.sensor}</p>
      <h2>${displayValue}</h2>
    `;
  });

  updateWeather();
}

function updateWeather() {
  const element = document.querySelector(`.weather-item.weather-environment`);
  if (!element) return;

  const status = weather.status || "--";

  element.innerHTML = `
    <i class="${weather.icon}"></i>
    <p>Thời tiết</p>
    <h2>${status}</h2>
  `;
}

function updateAI_Analysis() {
  if (!ai_analysis_card) return;

  const hasData = ai_analysis.message !== null && ai_analysis.message !== undefined;

  if (!hasData) {
    ai_analysis_card.innerHTML = `
      <div class="ai-status common">
        <i class="fa-solid fa-circle-exclamation"></i>
        Chưa có phân tích
      </div>

      <p>AI đánh giá sự phát triển của cây dựa trên báo cáo hằng tuần</p>

      <div class="confidence">
        <span>Độ chính xác</span>
        <strong>--</strong>
      </div>

      <div class="progress-bar">
        <div class="progress" style="width: 0%"></div>
      </div>
    `;
    return;
  }

  const accuracy = ai_analysis.accuracy ?? 0;
  const statusClass = ai_analysis.statusClass || "good";

  ai_analysis_card.innerHTML = `
    <div class="ai-status ${statusClass}">
      <i class="fa-solid fa-circle-check"></i>
      ${ai_analysis.message}
    </div>

    <p>AI đánh giá sự phát triển của cây dựa trên báo cáo hằng tuần</p>

    <div class="confidence">
      <span>Độ chính xác</span>
      <strong>${accuracy}%</strong>
    </div>

    <div class="progress-bar">
      <div class="progress" style="width: ${accuracy}%"></div>
    </div>
  `;

  const iconElement = ai_analysis_card.querySelector(".ai-status i");
  if (iconElement) {
    if (statusClass === "good") {
      iconElement.className = "fa-solid fa-circle-check";
    } else if (statusClass === "normal" || statusClass === "common") {
      iconElement.className = "fa-solid fa-circle-exclamation";
    } else if (statusClass === "bad") {
      iconElement.className = "fa-solid fa-triangle-exclamation";
    }
  }
}

function updateDevice() {
  Object.entries(devices_status).forEach(([device, value]) => {
    const element = document.querySelector(`.device.${device}`);
    if (!element) return;

    const running = element.querySelector(`.running`);
    if (!running) return;

    if (value.status) {
      running.className = "running on";
    } else {
      running.className = "running off";
    }
  });
}

function initialization() {
  updateSensorCard();
  updateEnvironment();
  updateAI_Analysis();
  updateDevice();
}

initialization();

// Re-render mỗi 2s để cập nhật khi data thay đổi từ sensorData.js polling
setInterval(() => {
  updateSensorCard();
  updateEnvironment();
  updateAI_Analysis();
  updateDevice();
}, 2000);