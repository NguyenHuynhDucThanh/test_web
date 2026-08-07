import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'occ_db',
  port: parseInt(process.env.DB_PORT || '3306'),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Kết nối Cơ sở dữ liệu MySQL thành công!');
    
    // Tự động đồng bộ thêm cột file vào bảng chat_messages nếu chưa có
    try {
      await connection.query("SELECT `file_name` FROM `chat_messages` LIMIT 1");
    } catch (err) {
      console.log('🔄 Cấu trúc bảng chat_messages chưa có cột file. Đang nâng cấp...');
      try {
        await connection.query("ALTER TABLE `chat_messages` ADD COLUMN `file_name` VARCHAR(255) DEFAULT NULL");
        await connection.query("ALTER TABLE `chat_messages` ADD COLUMN `file_type` VARCHAR(100) DEFAULT NULL");
        await connection.query("ALTER TABLE `chat_messages` ADD COLUMN `file_data` LONGTEXT DEFAULT NULL");
        console.log('✅ Đã nâng cấp thành công cấu trúc bảng chat_messages (đính kèm tệp)!');
      } catch (alterErr) {
        console.error('❌ Không thể tự động nâng cấp bảng chat_messages:', alterErr);
      }
    }

    connection.release();
    return true;
  } catch (error) {
    console.error('❌ Lỗi kết nối Cơ sở dữ liệu MySQL:', error);
    return false;
  }
}

export default pool;
