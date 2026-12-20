const mysql = require('mysql2/promise');
require('dotenv').config();

const DB_HOST = process.env.DB_HOST || 'localhost';

// MySQL 8 (caching_sha2_password) needs the server's RSA key for the first login
// after a restart. Fetching it without TLS is only safe on this machine; a remote
// database must use TLS instead.
const isLocalDb = ['localhost', '127.0.0.1', '::1'].includes(DB_HOST);

const pool = mysql.createPool({
  host: DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME,
  allowPublicKeyRetrieval: isLocalDb,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

module.exports = pool;