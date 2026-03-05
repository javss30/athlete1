const mysql = require("mysql2/promise");

function required(name, value) {
  if (value === undefined || value === null) throw new Error(`Missing env: ${name}`);
  return value;
}

const pool = mysql.createPool({
  host: required("DB_HOST", process.env.DB_HOST),
  port: Number(process.env.DB_PORT || 3306),
  user: required("DB_USER", process.env.DB_USER),
  password: process.env.DB_PASSWORD ?? "",
  database: required("DB_NAME", process.env.DB_NAME),
  waitForConnections: true,
  connectionLimit: 10,
  timezone: "Z"
});

module.exports = { pool };

