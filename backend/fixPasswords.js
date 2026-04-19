const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'university_calendar_db'
};

async function fixPasswords() {
    try {
        const pool = mysql.createPool(dbConfig);
        const salt = await bcrypt.genSalt(10);
        const validHash = await bcrypt.hash('password123', salt);
        
        console.log('Generated valid hash for password123:', validHash);
        
        // Update users who have the dummy hash
        await pool.execute('UPDATE users SET password = ?', [validHash]);
        console.log('Database updated successfully.');
        
        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
}

fixPasswords();
