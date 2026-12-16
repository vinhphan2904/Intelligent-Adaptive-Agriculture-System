
const crypto = require("crypto");

const {
    publishDeviceCommand
} = require("../config/configMqtt_Connection");

const ALLOWED_DEVICES = [
    "fan",
    "pump",
    "led",
    "misting",
    "window"
];

// token -> { device, expiresAt }
const deviceTokens = new Map();

const TOKEN_DURATION = 15 * 60 * 1000;

const verifyDevicePassword = (req, res) => {
    const { password, device } = req.body;

    if (!ALLOWED_DEVICES.includes(device)) {
        return res.status(400).json({
            success: false,
            message: "Thiết bị không hợp lệ"
        });
    }

    if (typeof password !== "string" || !password) {
        return res.status(400).json({
            success: false,
            message: "Vui lòng nhập mật khẩu"
        });
    }

    const correctPassword =
        process.env.DEVICE_CONTROL_PASSWORD;

    if (!correctPassword) {
        return res.status(500).json({
            success: false,
            message: "Chưa cấu hình mật khẩu"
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
            message: "Sai mật khẩu"
        });
    }

    const token = crypto.randomBytes(32).toString("hex");

    deviceTokens.set(token, {
        device,
        expiresAt: Date.now() + TOKEN_DURATION
    });

    return res.status(200).json({
        success: true,
        message: "Xác thực thành công",
        token
    });
};

const controlDevice = async (req, res) => {
    try {
        const authorization =
            req.headers.authorization || "";

        const token = authorization.startsWith("Bearer ")
            ? authorization.slice(7)
            : "";

        const session = deviceTokens.get(token);

        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Chưa được cấp quyền điều khiển"
            });
        }

        if (Date.now() > session.expiresAt) {
            deviceTokens.delete(token);

            return res.status(401).json({
                success: false,
                message: "Phiên điều khiển đã hết hạn"
            });
        }

        const { device, status } = req.body;

        if (
            !ALLOWED_DEVICES.includes(device) ||
            device !== session.device
        ) {
            return res.status(403).json({
                success: false,
                message: "Không có quyền điều khiển thiết bị này"
            });
        }

        if (typeof status !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Trạng thái không hợp lệ"
            });
        }

        const result = await publishDeviceCommand(
            device,
            status
        );

        return res.status(200).json({
            success: true,
            message: "Publish thành công",
            data: result
        });

    } catch (err) {
        console.error(err.message);

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

module.exports = {
    verifyDevicePassword,
    controlDevice
};
