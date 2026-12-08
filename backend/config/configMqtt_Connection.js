const mqtt = require("mqtt");
const topic = "ESP8266-To-GreenHouse";
const mqttClient = mqtt.connect("mqtt://localhost:1883");

function createMqtt_Connection() {
  mqttClient.on("connect", () => {
    console.log("Connected to Mqtt Server !");

    mqttClient.subscribe(topic, (err) => {
      if (err) {
        console.log("Subcribe error: ", err.message);
        return;
      } else {
        console.log("Subcribed successfully");
      }
    });
  });

  mqttClient.on("message", (topic, message) => {
    try {
      const data = JSON.parse(message.toString());
      console.log("Topic:", topic);
      console.log("Message:", data);
    } catch (err) {
      console.log(err.message);
    }
  });

  mqttClient.on("error", (err) => {
    console.log("MQTT error: ", err.message);
  });

  mqttClient.on("offline", () => {
    console.log("MQTT is offine");
  });

  mqttClient.on("reconnect", () => {
    console.log("MQTT is reconnecting");
  });
}


module.exports = createMqtt_Connection;