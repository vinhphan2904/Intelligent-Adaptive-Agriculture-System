import { devices_status } from "../data/sensorData.js";

const API_URL = "http://127.0.0.1:8080";

const DEVICE_NAMES = {
  fan: "Quạt thông gió",
  pump: "Máy bơm",
  led: "Đèn LED",
  misting: "Phun sương",
  window: "Cửa thông gió",
};

// Thiết bị đang được phép điều khiển (đã verify password)
const unlockedDevices = new Set();

// Token theo device
const deviceTokens = new Map();

let selectedDevice = null;

// ==========================================
// DOM
// ==========================================
const totalDeviceCard = document.querySelector("#total-devices");
const activeDevicesCard = document.querySelector("#active-devices");
const deviceGrid = document.querySelector("#device-grid");
const passwordOverlay = document.querySelector("#password-overlay");
const passwordForm = document.querySelector("#password-form");
const passwordInput = document.querySelector("#device-password");
const passwordError = document.querySelector("#password-error");
const closePassword = document.querySelector("#close-password");
const cancelPassword = document.querySelector("#cancel-password");
const togglePassword = document.querySelector("#toggle-password");

// ==========================================
// API
// ==========================================
async function requestAPI(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Request failed");
  }

  return result;
}

// ==========================================
// OVERVIEW
// ==========================================
function updateDeviceOverview() {
  const total = Object.keys(devices_status).length;
  const active = Object.values(devices_status).filter(
    (device) => device.status,
  ).length;

  totalDeviceCard.textContent = total;
  activeDevicesCard.textContent = active;
}

// ==========================================
// RENDER DEVICE
// ==========================================
function renderDevice(deviceName, device) {
  const card = deviceGrid.querySelector(`.device-card.device-${deviceName}`);
  if (!card) return;

  const statusElement = card.querySelector(".device-status");
  const lockedContent = card.querySelector(".locked-content");
  const unlockButton = card.querySelector(".unlock-button");
  const deviceInfo = card.querySelectorAll(".device-info");

  if (deviceInfo.length >= 2) {
    deviceInfo[0].lastElementChild.textContent = device.id;
    deviceInfo[1].lastElementChild.textContent = device.location;
  }

  statusElement.classList.toggle("on", device.status);
  statusElement.classList.toggle("off", !device.status);
  statusElement.innerHTML = `
    <span class="status-dot"></span>
    ${device.status ? "Bật" : "Tắt"}
  `;

  const isUnlocked = unlockedDevices.has(deviceName);

  lockedContent.innerHTML = `
    <div class="control-row">
      <span>Trạng thái</span>
      <label class="device-switch">
        <input
          type="checkbox"
          class="device-toggle"
          data-device="${deviceName}"
          ${device.status ? "checked" : ""}
          ${isUnlocked ? "" : "disabled"}
        >
        <span class="switch-slider"></span>
      </label>
    </div>
    <div class="control-row">
      <span>Chế độ điều khiển</span>
      <strong>${isUnlocked ? "Thủ công" : "Tự động"}</strong>
    </div>
  `;

  card.classList.toggle("unlocked", isUnlocked);

  unlockButton.innerHTML = isUnlocked
    ? `<i class="fa-solid fa-lock-open"></i> Khóa điều khiển`
    : `<i class="fa-solid fa-lock"></i> Mở khóa điều khiển`;
}

function updateAllDevices() {
  Object.entries(devices_status).forEach(([name, device]) => {
    renderDevice(name, device);
  });
  updateDeviceOverview();
}

// ==========================================
// PASSWORD MODAL
// ==========================================
function openPasswordModal(deviceName) {
  selectedDevice = deviceName;
  passwordInput.value = "";
  passwordError.textContent = "";
  passwordOverlay.classList.add("show");
  passwordInput.focus();
}

function closePasswordModal() {
  passwordOverlay.classList.remove("show");
  passwordInput.value = "";
  passwordError.textContent = "";
  selectedDevice = null;
}

closePassword.addEventListener("click", closePasswordModal);
cancelPassword.addEventListener("click", closePasswordModal);
passwordOverlay.addEventListener("click", (event) => {
  if (event.target === passwordOverlay) closePasswordModal();
});

togglePassword.addEventListener("click", () => {
  const isPassword = passwordInput.type === "password";
  passwordInput.type = isPassword ? "text" : "password";
  togglePassword.innerHTML = isPassword
    ? '<i class="fa-solid fa-eye-slash"></i>'
    : '<i class="fa-solid fa-eye"></i>';
});

// ==========================================
// VERIFY PASSWORD → UNLOCK
// ==========================================
passwordForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!selectedDevice) return;

  const password = passwordInput.value;
  if (!password) {
    passwordError.textContent = "Vui lòng nhập mật khẩu";
    return;
  }

  const submitButton = passwordForm.querySelector(".verify-button");
  submitButton.disabled = true;
  passwordError.textContent = "";

  try {
    // FIX: gửi kèm device
    const result = await requestAPI("/verifyDevicePassword", {
      method: "POST",
      body: JSON.stringify({
        password,
        device: selectedDevice,
      }),
    });

    if (!result.success || !result.token) {
      throw new Error("Xác thực thất bại");
    }

    const deviceName = selectedDevice;

    unlockedDevices.add(deviceName);
    deviceTokens.set(deviceName, result.token);

    closePasswordModal();
    updateAllDevices();
  } catch (err) {
    passwordError.textContent =
      err.message === "Sai mật khẩu"
        ? "Sai mật khẩu! Vui lòng thử lại."
        : err.message;
    passwordInput.value = "";
    passwordInput.focus();
  } finally {
    submitButton.disabled = false;
  }
});

// ==========================================
// LOCK / UNLOCK BUTTON
// ==========================================
deviceGrid.addEventListener("click", async (event) => {
  const unlockButton = event.target.closest(".unlock-button");
  if (!unlockButton) return;

  const deviceName = unlockButton.dataset.device;

  if (unlockedDevices.has(deviceName)) {
    // Lock device
    const token = deviceTokens.get(deviceName);

    try {
      await requestAPI("/lockDevice", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ device: deviceName }),
      });

      unlockedDevices.delete(deviceName);
      deviceTokens.delete(deviceName);
      renderDevice(deviceName, devices_status[deviceName]);
    } catch (err) {
      alert(`Khóa thiết bị thất bại: ${err.message}`);
    }
    return;
  }

  openPasswordModal(deviceName);
});

// ==========================================
// DEVICE CONTROL
// ==========================================
deviceGrid.addEventListener("change", async (event) => {
  const toggle = event.target.closest(".device-toggle");
  if (!toggle) return;

  const deviceName = toggle.dataset.device;

  if (!unlockedDevices.has(deviceName)) {
    toggle.checked = devices_status[deviceName].status;
    return;
  }

  const oldStatus = devices_status[deviceName].status;
  const newStatus = toggle.checked;
  const token = deviceTokens.get(deviceName);

  toggle.disabled = true;

  try {
    // FIX: gửi {device, status}
    const result = await requestAPI("/controlDevice", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        device: deviceName,
        status: newStatus,
      }),
    });

    if (!result.success) {
      throw new Error("Không thể điều khiển thiết bị");
    }

    devices_status[deviceName].status = newStatus;
    updateAllDevices();
  } catch (err) {
    console.error(err.message);
    devices_status[deviceName].status = oldStatus;
    alert(`Điều khiển ${DEVICE_NAMES[deviceName]} thất bại: ${err.message}`);
    updateAllDevices();
  }
});

// ==========================================
// KHI RELOAD / RỜI TRANG → KHÓA TẤT CẢ
// ==========================================
async function lockAllOnLeave() {
  // Dùng sendBeacon để đảm bảo request gửi đi dù trang đóng
  try {
    const blob = new Blob([JSON.stringify({})], {
      type: "application/json",
    });
    navigator.sendBeacon(`${API_URL}/lockAllDevices`, blob);
  } catch (err) {
    // fallback: fetch keepalive
    fetch(`${API_URL}/lockAllDevices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
      keepalive: true,
    }).catch(() => {});
  }
}

window.addEventListener("beforeunload", () => {
  if (unlockedDevices.size > 0) {
    lockAllOnLeave();
  }
});

// ==========================================
// INITIALIZE
// ==========================================
// Mỗi lần tải trang → chưa unlock gì
unlockedDevices.clear();
deviceTokens.clear();

updateAllDevices();