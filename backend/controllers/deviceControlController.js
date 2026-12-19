const crypto = require("crypto");

const {
    publishDeviceCommand,
    publishPowerOn,
    publishPowerOff,
} = require("../config/configMqtt_Connection");

const createConnection = require("../config/createConnectionMysql");

const ALLOWED_DEVICES = [
    "fan",
    "pump",
    "led",
    "misting",
    "window",
];

// token -> { device, expiresAt }
const deviceTokens = new Map();

const TOKEN_DURATION = 15 * 60 * 1000;

// =====================================================
// UPDATE devices.lock TRONG DB
// =====================================================
async function setDeviceLock(device, lockValue) {
    const connection = await createConnection();
    try {
        await connection.execute(
            "UPDATE devices SET `lock` = ? WHERE device_id = ?",
            [lockValue ? 1 : 0, device]
        );
    } finally {
        await connection.end();
    }
}

// =====================================================
// VERIFY PASSWORD — CHỈ VERIFY, KHÔNG POWER ON
// =====================================================
const verifyDevicePassword = (req, res) => {
    const { password, device } = req.body;

    if (!ALLOWED_DEVICES.includes(device)) {
        return res.status(400).json({
            success: false,
            message: "Thiết bị không hợp lệ",
        });
    }

    if (typeof password !== "string" || !password) {
        return res.status(400).json({
            success: false,
            message: "Vui lòng nhập mật khẩu",
        });
    }

    const correctPassword = process.env.DEVICE_CONTROL_PASSWORD;

    if (!correctPassword) {
        return res.status(500).json({
            success: false,
            message: "Chưa cấu hình mật khẩu",
        });
    }

    const input = Buffer.from(password);
    const correct = Buffer.from(correctPassword);

    const isCorrect =
        input.length === correct.length &&
        crypto.timingSafeEqual(input, correct);

    if (!isCorrect) {
        return res.status(401).json({
            success: false,
            message: "Sai mật khẩu",
        });
    }

    const token = crypto.randomBytes(32).toString("hex");

    deviceTokens.set(token, {
        device,
        expiresAt: Date.now() + TOKEN_DURATION,
    });

    return res.status(200).json({
        success: true,
        message: "Xác thực thành công",
        token,
    });
};

// =====================================================
// POWER ON DEVICE (cần token)
// =====================================================
const powerOnDevice = async (req, res) => {
    try {
        const authorization = req.headers.authorization || "";
        const token = authorization.startsWith("Bearer ")
            ? authorization.slice(7)
            : "";

        const session = deviceTokens.get(token);

        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Chưa được cấp quyền điều khiển",
            });
        }

        const { device } = req.body;

        if (device !== session.device) {
            return res.status(403).json({
                success: false,
                message: "Không có quyền điều khiển thiết bị này",
            });
        }

        await publishPowerOn(device);
        await setDeviceLock(device, false);

        return res.status(200).json({
            success: true,
            message: "Đã bật nguồn thiết bị",
        });
    } catch (err) {
        console.error(err.message);
        return res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

// =====================================================
// POWER OFF DEVICE (cần token)
// =====================================================
const powerOffDevice = async (req, res) => {
    try {
        const authorization = req.headers.authorization || "";
        const token = authorization.startsWith("Bearer ")
            ? authorization.slice(7)
            : "";

        const session = deviceTokens.get(token);

        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Chưa được cấp quyền điều khiển",
            });
        }

        const { device } = req.body;

        if (device !== session.device) {
            return res.status(403).json({
                success: false,
                message: "Không có quyền điều khiển thiết bị này",
            });
        }

        deviceTokens.delete(token);

        await publishPowerOff(device);
        await setDeviceLock(device, true);

        return res.status(200).json({
            success: true,
            message: "Đã tắt nguồn thiết bị",
        });
    } catch (err) {
        console.error(err.message);
        return res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

// =====================================================
// CONTROL DEVICE — KHÔNG CẦN TOKEN
// (chỉ có tác dụng khi device đang powered — ESP sẽ tự check)
// =====================================================
const controlDevice = async (req, res) => {
    try {
        const { device, status } = req.body;

        if (!ALLOWED_DEVICES.includes(device)) {
            return res.status(400).json({
                success: false,
                message: "Thiết bị không hợp lệ",
            });
        }

        if (typeof status !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Trạng thái không hợp lệ",
            });
        }

        const result = await publishDeviceCommand(device, status);

        return res.status(200).json({
            success: true,
            message: "Publish thành công",
            data: result,
        });
    } catch (err) {
        console.error(err.message);
        return res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

module.exports = {
    verifyDevicePassword,
    powerOnDevice,
    powerOffDevice,
    controlDevice,
};