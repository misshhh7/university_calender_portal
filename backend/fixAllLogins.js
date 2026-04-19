const bcrypt = require('bcrypt');
const db = require('./config/db');

async function fixAll() {
    const users = [
        'admin@univ.edu',
        'john@teacher.univ.edu',
        'jane@student.univ.edu'
    ];
    
    try {
        for (const email of users) {
            const hash = await bcrypt.hash('password123', 10);
            await db.execute('UPDATE users SET password = ? WHERE email = ?', [hash, email]);
            console.log(`Reset password for ${email} to 'password123'`);
        }
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

fixAll();
