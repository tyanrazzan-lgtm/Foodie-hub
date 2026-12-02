import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// Konfigurasi pool koneksi database MySQL
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'db_foodiehub',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  // Dukung koneksi SSL otomatis jika menggunakan Cloud Database (cth: Aiven, PlanetScale, TiDB, Clever Cloud)
  ssl:
    process.env.DB_SSL === 'true' || process.env.DB_HOST?.includes('aivencloud.com')
      ? { rejectUnauthorized: false }
      : undefined,
});

/**
 * Menguji koneksi database saat startup server
 */
export const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log(`[Database] Terhubung ke MySQL [${process.env.DB_NAME || 'db_foodiehub'}] pada host ${process.env.DB_HOST || 'localhost'}`);
    connection.release();
    return true;
  } catch (error) {
    console.error(`[Database Error] Gagal terhubung ke MySQL:`, error.message);
    return false;
  }
};

export default pool;
