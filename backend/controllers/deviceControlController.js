const crypto = require("crypto");

const {
    publishDeviceCommand,
    publishUnlockDevice,
    publishLockDevice,
    publishLockAll,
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
            `UPDATE devices SET lock = ? WHERE device_id = ?`,
            [lockValue ? 1 : 0, device]
        );
    } finally {
        await connection.end();
    }
}

// =====================================================
// VERIFY PASSWORD → UNLOCK DEVICE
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

    // Publish unlock xuống ESP + update DB
    // Không await để tránh block response
    publishUnlockDevice(device).catch((err) => {
        console.error("publishUnlockDevice:", err.message);
    });

    setDeviceLock(device, false).catch((err) => {
        console.error("setDeviceLock false:", err.message);
    });

    return res.status(200).json({
        success: true,
        message: "Xác thực thành công",
        token,
    });
};

// =====================================================
// LOCK DEVICE (cần token)
// =====================================================
const lockDevice = async (req, res) => {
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

        await publishLockDevice(device);
        await setDeviceLock(device, true);

        return res.status(200).json({
            success: true,
            message: "Đã khóa thiết bị",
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
// LOCK ALL (khi reload / rời trang)
// =====================================================
const lockAllDevices = async (req, res) => {
    try {
        // Xoá hết token
        deviceTokens.clear();

        // Publish lock_all xuống ESP
        await publishLockAll();

        // Update DB tất cả về lock = 1
        const connection = await createConnection();
        try {
            await connection.execute(`UPDATE devices SET lock = 1`);
        } finally {
            await connection.end();
        }

        return res.status(200).json({
            success: true,
            message: "Đã khóa tất cả thiết bị",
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
// CONTROL DEVICE
// =====================================================
const controlDevice = async (req, res) => {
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

        if (Date.now() > session.expiresAt) {
            deviceTokens.delete(token);
            return res.status(401).json({
                success: false,
                message: "Phiên điều khiển đã hết hạn",
            });
        }

        const { device, status } = req.body;

        if (
            !ALLOWED_DEVICES.includes(device) ||
            device !== session.device
        ) {
            return res.status(403).json({
                success: false,
                message: "Không có quyền điều khiển thiết bị này",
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
    lockDevice,
    lockAllDevices,
    controlDevice,
};