const mysql = require('mysql2/promise');

async function update() {
    try {
        const pool = mysql.createPool({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'university_calendar_db'
        });
        
        await pool.execute("UPDATE users SET name='Prof. Alan Turing' WHERE email='john@teacher.univ.edu'");
        await pool.execute("UPDATE users SET name='Grace Hopper' WHERE email='jane@student.univ.edu'");
        console.log('Names updated successfully.');
        process.exit(0);
    } catch(err) {
        console.error(err);
        process.exit(1);
    }
}
update();
