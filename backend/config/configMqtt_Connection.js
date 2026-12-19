const mqtt = require("mqtt");
const createConnection = require("./createConnectionMysql");

const TOPIC_FROM_ESP = {
    GREENHOUSE: "GREENHOUSE",
    ENVIRONMENT: "ENVIRONMENT",
    WEATHER: "WEATHER",
    DEVICE_STATE: "DEVICE_STATE",
};

const TOPIC_TO_ESP = "GreenHouse-To-ESP8266";

const mqttClient = mqtt.connect(
    process.env.MQTT_URL || "mqtt://localhost:1883"
);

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
// GREENHOUSE
// =====================================================
async function saveGreenhouseData(payload) {
    const connection = await createConnection();
    try {
        await connection.beginTransaction();

        const weekId = await getCurrentWeekId(connection);
        if (!weekId) {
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

// =====================================================
// ENVIRONMENT
// =====================================================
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
// WEATHER
// =====================================================
async function saveWeather(payload) {
    const connection = await createConnection();
    try {
        await connection.beginTransaction();

        const weekId = await getCurrentWeekId(connection);
        if (!weekId) {
            await connection.rollback();
            return;
        }

        const statusMessage = payload.status || "Không mưa";

        const [current] = await connection.execute(
            `SELECT status_message FROM weather LIMIT 1`
        );

        if (current.length > 0 && current[0].status_message === statusMessage) {
            await connection.commit();
            return;
        }

        const [insert] = await connection.execute(
            `INSERT INTO weather_history (week_id, status_message) VALUES (?, ?)`,
            [weekId, statusMessage]
        );

        if (current.length > 0) {
            await connection.execute(
                `UPDATE weather SET status_message = ?, id = ?`,
                [statusMessage, insert.insertId]
            );
        } else {
            await connection.execute(
                `INSERT INTO weather (id, status_message) VALUES (?, ?)`,
                [insert.insertId, statusMessage]
            );
        }

        await connection.commit();
    } catch (err) {
        await connection.rollback();
        console.error("saveWeather:", err.message);
    } finally {
        await connection.end();
    }
}

// =====================================================
// DEVICE_STATE
// =====================================================
async function saveDeviceState(payload) {
    const connection = await createConnection();
    try {
        await connection.beginTransaction();

        const mapping = {
            fan: "DEV-01",
            pump: "DEV-02",
            led: "DEV-03",
            misting: "DEV-04",
            window: "DEV-05",
        };

        for (const [key, deviceId] of Object.entries(mapping)) {
            if (key in payload) {
                const status = payload[key] ? 1 : 0;
                await connection.execute(
                    "UPDATE devices SET status = ? WHERE device_id = ?",
                    [status, deviceId]
                );
            }
        }

        await connection.commit();
    } catch (err) {
        await connection.rollback();
        console.error("saveDeviceState:", err.message);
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
        } else if (topic === TOPIC_FROM_ESP.WEATHER) {
            await saveWeather(data);
        } else if (topic === TOPIC_FROM_ESP.DEVICE_STATE) {
            await saveDeviceState(data);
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
            TOPIC_FROM_ESP.WEATHER,
            TOPIC_FROM_ESP.DEVICE_STATE,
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
// PUBLISH RAW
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

function publishPowerOn(device) {
    return publishRaw({
        type: "power_on",
        device,
        timestamp: Date.now(),
    });
}

function publishPowerOff(device) {
    return publishRaw({
        type: "power_off",
        device,
        timestamp: Date.now(),
    });
}

function publishPowerAllOff() {
    return publishRaw({
        type: "power_all_off",
        timestamp: Date.now(),
    });
}

module.exports = {
    createMqtt_Connection,
    publishDeviceCommand,
    publishPowerOn,
    publishPowerOff,
    publishPowerAllOff,
};