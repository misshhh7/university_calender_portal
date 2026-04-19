const mysql = require('mysql2/promise');

const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'university_calendar_db'
};

async function check() {
    const connection = await mysql.createConnection(dbConfig);
    const [tables] = await connection.execute('SHOW TABLES');
    
    for (const tableRow of tables) {
        const tableName = Object.values(tableRow)[0];
        console.log(`--- Table: ${tableName} ---`);
        const [columns] = await connection.execute(`DESCRIBE ${tableName}`);
        console.log(JSON.stringify(columns));
    }
    await connection.end();
}

check().catch(console.error);
