const mqtt = require("mqtt");
const createConnection = require("./createConnectionMysql");

const TOPIC_FROM_ESP = {
    GREENHOUSE: "GREENHOUSE",
    ENVIRONMENT: "ENVIRONMENT",
};

const TOPIC_TO_ESP = "GreenHouse-To-ESP8266";

const mqttClient = mqtt.connect(
    process.env.MQTT_URL || "mqtt://localhost:1883"
);

// =====================================================
// HELPER: lấy week_id hiện tại (tuần mới nhất của season active)
// =====================================================
async function getCurrentWeekId(connection) {
    const [rows] = await connection.execute(`
        SELECT w.id
        FROM weeks w
        JOIN seasons s ON s.id = w.season
        WHERE s.ended_at IS NULL
        ORDER BY w.week_time DESC, w.id DESC
        LIMIT 1
    `);
    return rows.length > 0 ? rows[0].id : null;
}

// =====================================================
// LƯU DỮ LIỆU TỪ ESP GỬI LÊN
// =====================================================

// GREENHOUSE: { DEV_01, DEV_02, DEV_03, DEV_04 }
async function saveGreenhouseData(payload) {
    const connection = await createConnection();
    try {
        await connection.beginTransaction();

        const weekId = await getCurrentWeekId(connection);
        if (!weekId) {
            // chưa có season active → bỏ qua
            await connection.rollback();
            return;
        }

        const [batch] = await connection.execute(
            `INSERT INTO sensor_batches (week_id) VALUES (?)`,
            [weekId]
        );

        const map = {
            DEV_01: "temperature",
            DEV_02: "humidity",
            DEV_03: "soil",
            DEV_04: "light",
        };

        for (const [sensorId, value] of Object.entries(payload)) {
            if (!(sensorId in map)) continue;
            if (value === null || value === undefined) continue;

            // value có thể là float (nhiệt độ 24.5) → bảng value là INT
            // nên ta lưu int; nếu muốn giữ float cần đổi schema
            await connection.execute(
                `INSERT INTO sensor_data (batch_id, sensor_id, value, connection)
                 VALUES (?, ?, ?, ?)`,
                [batch.insertId, sensorId, Math.round(Number(value)), 1]
            );
        }

        await connection.commit();
    } catch (err) {
        await connection.rollback();
        console.error("saveGreenhouseData:", err.message);
    } finally {
        await connection.end();
    }
}

// ENVIRONMENT: { "Nhiệt độ": 32, "Độ ẩm không khí": 78 }
async function saveEnvironmentData(payload) {
    const connection = await createConnection();
    try {
        await connection.beginTransaction();

        const weekId = await getCurrentWeekId(connection);
        if (!weekId) {
            await connection.rollback();
            return;
        }

        const [batch] = await connection.execute(
            `INSERT INTO environmentData_batch (week_id) VALUES (?)`,
            [weekId]
        );

        for (const [parameter, value] of Object.entries(payload)) {
            if (value === null || value === undefined) continue;

            await connection.execute(
                `INSERT INTO environmentData_History (batch_id, parameter, value)
                 VALUES (?, ?, ?)`,
                [batch.insertId, parameter, Math.round(Number(value))]
            );

            await connection.execute(
                `UPDATE environmentData SET value = ? WHERE parameter = ?`,
                [Math.round(Number(value)), parameter]
            );
        }

        await connection.commit();
    } catch (err) {
        await connection.rollback();
        console.error("saveEnvironmentData:", err.message);
    } finally {
        await connection.end();
    }
}

// =====================================================
// MQTT MESSAGE HANDLER
// =====================================================

mqttClient.on("message", async (topic, message) => {
    try {
        const data = JSON.parse(message.toString());

        if (topic === TOPIC_FROM_ESP.GREENHOUSE) {
            await saveGreenhouseData(data);
        } else if (topic === TOPIC_FROM_ESP.ENVIRONMENT) {
            await saveEnvironmentData(data);
        }
    } catch (err) {
        console.error("MQTT message error:", err.message);
    }
});

// =====================================================
// KẾT NỐI
// =====================================================

function createMqtt_Connection() {
    mqttClient.on("connect", () => {
        console.log("Connected to MQTT Server!");

        const topics = [
            TOPIC_FROM_ESP.GREENHOUSE,
            TOPIC_FROM_ESP.ENVIRONMENT,
        ];

        mqttClient.subscribe(topics, (err) => {
            if (err) {
                console.error("Subscribe error:", err.message);
                return;
            }
            console.log("Subscribed:", topics.join(", "));
        });
    });

    mqttClient.on("error", (err) => {
        console.error("MQTT error:", err.message);
    });

    mqttClient.on("offline", () => {
        console.log("MQTT is offline");
    });

    mqttClient.on("reconnect", () => {
        console.log("MQTT reconnecting...");
    });
}

// =====================================================
// PUBLISH LỆNH XUỐNG ESP
// =====================================================

function publishRaw(payload) {
    return new Promise((resolve, reject) => {
        if (!mqttClient.connected) {
            return reject(new Error("MQTT chưa kết nối"));
        }

        mqttClient.publish(
            TOPIC_TO_ESP,
            JSON.stringify(payload),
            { qos: 1 },
            (err) => {
                if (err) return reject(err);
                resolve(payload);
            }
        );
    });
}

function publishDeviceCommand(device, status) {
    return publishRaw({
        type: "device_control",
        device,
        status,
        timestamp: Date.now(),
    });
}

function publishUnlockDevice(device) {
    return publishRaw({
        type: "unlock",
        device,
        timestamp: Date.now(),
    });
}

function publishLockDevice(device) {
    return publishRaw({
        type: "lock",
        device,
        timestamp: Date.now(),
    });
}

function publishLockAll() {
    return publishRaw({
        type: "lock_all",
        timestamp: Date.now(),
    });
}

module.exports = {
    createMqtt_Connection,
    publishDeviceCommand,
    publishUnlockDevice,
    publishLockDevice,
    publishLockAll,
};