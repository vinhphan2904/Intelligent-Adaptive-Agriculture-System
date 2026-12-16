const path = require("path");
require("dotenv").config({
  path: path.join(__dirname, "..", ".env"),
});
const mysql = require("mysql2/promise");

async function createConnection() {
  const connection = await mysql.createConnection({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT),
    dateStrings: true,
    timezone: "+00:00"
  });
  return connection;
}

module.exports = createConnection;
