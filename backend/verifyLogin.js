const bcrypt = require('bcrypt');
const db = require('./config/db');

async function verify() {
    const email = 'admin@univ.edu';
    const password = 'password123';
    
    try {
        const [users] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            console.log('User not found');
            return;
        }
        
        const user = users[0];
        console.log('User found:', user.email);
        console.log('Hash in DB:', user.password);
        
        const valid = await bcrypt.compare(password, user.password);
        console.log('Is password valid?', valid);
        
        if (!valid) {
            console.log('RE-HASHING for safety...');
            const newHash = await bcrypt.hash(password, 10);
            await db.execute('UPDATE users SET password = ? WHERE id = ?', [newHash, user.id]);
            console.log('Password re-hashed to password123');
        }
        
    } catch (err) {
        console.error('Error:', err);
    } finally {
        process.exit();
    }
}

verify();
