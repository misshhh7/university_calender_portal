const db = require('../config/db');
const bcrypt = require('bcrypt');

async function fixPasswords() {
    try {
        const [users] = await db.execute('SELECT id, password FROM users');
        console.log(`Found ${users.length} users to check.`);

        for (const user of users) {
            // Very simple check: Bcrypt hashes usually start with $2a$, $2b$, or $2y$ and are 60 chars long
            const isHashed = user.password.startsWith('$2') && user.password.length === 60;

            if (!isHashed) {
                console.log(`User ID ${user.id} has potentially plain-text password. Hashing...`);
                const saltRounds = 10;
                const newHash = await bcrypt.hash(user.password, saltRounds);
                
                await db.execute('UPDATE users SET password = ? WHERE id = ?', [newHash, user.id]);
                console.log(`User ID ${user.id} updated.`);
            } else {
                console.log(`User ID ${user.id} is already hashed. Skipping.`);
            }
        }

        console.log('Password check and fix completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Error fixing passwords:', error);
        process.exit(1);
    }
}

fixPasswords();
