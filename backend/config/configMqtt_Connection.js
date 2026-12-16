
const mqtt = require("mqtt");

const subscribeTopic = "ESP8266-To-GreenHouse";
const publishTopic = "GreenHouse-To-ESP8266";

const mqttClient = mqtt.connect(
    process.env.MQTT_URL || "mqtt://localhost:1883"
);

function createMqtt_Connection() {
    mqttClient.on("connect", () => {
        console.log("Connected to MQTT Server!");

        mqttClient.subscribe(subscribeTopic, (err) => {
            if (err) {
                console.error("Subscribe error:", err.message);
                return;
            }

            console.log("Subscribed:", subscribeTopic);
        });
    });

    mqttClient.on("message", (topic, message) => {
        try {
            const data = JSON.parse(message.toString());

            console.log("MQTT Topic:", topic);
            console.log("MQTT Data:", data);
        } catch (err) {
            console.error("MQTT message error:", err.message);
        }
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

function publishDeviceCommand(device, status) {
    return new Promise((resolve, reject) => {
        if (!mqttClient.connected) {
            return reject(new Error("MQTT chưa kết nối"));
        }

        const payload = {
            type: "device_control",
            device,
            status,
            timestamp: Date.now()
        };

        mqttClient.publish(
            publishTopic,
            JSON.stringify(payload),
            { qos: 1 },
            (err) => {
                if (err) {
                    return reject(err);
                }

                console.log("Published:", payload);
                resolve(payload);
            }
        );
    });
}

module.exports = {
    createMqtt_Connection,
    publishDeviceCommand
};
