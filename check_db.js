const db = require('./backend/config/db');

async function run() {
    try {
        const [users] = await db.execute('SELECT id, email, password, role FROM users');
        console.log('Users in DB:', users);
    } catch (e) {
        console.error(e);
    } finally {
        process.exit();
    }
}
run();
