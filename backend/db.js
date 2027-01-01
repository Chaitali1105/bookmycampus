const mysql = require('mysql2');
require('dotenv').config();

// Render connects to an external MySQL host over verified TLS.
if (process.env.RENDER) {
    for (const key of ['DB_HOST','DB_PORT','DB_NAME','DB_USER','DB_PASSWORD','DB_SSL_CA','SESSION_SECRET']) {
        if (!process.env[key]?.trim()) throw new Error('Missing configuration: ' + key);
    }
}
const ca = process.env.DB_SSL_CA?.replace(/\\n/g, '\n');
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'bookmycampus',
    socketPath: process.env.DB_SOCKET_PATH || undefined, // For Google Cloud SQL
    waitForConnections: true,
    ssl: ca ? { ca, rejectUnauthorized: true, verifyIdentity: true } : undefined,
    connectionLimit: 4,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

// Test connection
pool.getConnection((err, connection) => {
    if (err) {
        console.error('❌ Error connecting to database:', err.code);
        return;
    }
    console.log('✅ Connected to MySQL database');
    connection.release();
});

module.exports = pool.promise();