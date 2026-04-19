const bcrypt = require('bcrypt');
const db = require('./config/db');

async function seed() {
    console.log('Starting database seeding...');
    
    const users = [
        {
            name: 'System Admin',
            email: 'admin@univ.edu',
            password: 'password123',
            role: 'admin',
            department: 'Administration'
        },
        {
            name: 'Prof. Alan Turing',
            email: 'john@teacher.univ.edu',
            password: 'password123',
            role: 'teacher',
            department: 'Computer Science'
        },
        {
            name: 'Grace Hopper',
            email: 'jane@student.univ.edu',
            password: 'password123',
            role: 'student',
            department: 'Computer Science'
        }
    ];

    for (const u of users) {
        const hash = await bcrypt.hash(u.password, 10);
        
        // Check if user exists
        const [existing] = await db.execute('SELECT id FROM users WHERE email = ?', [u.email]);
        
        if (existing.length > 0) {
            console.log(`Updating user: ${u.email}`);
            await db.execute(
                'UPDATE users SET name = ?, password = ?, role = ?, department = ? WHERE email = ?',
                [u.name, hash, u.role, u.department, u.email]
            );
        } else {
            console.log(`Creating user: ${u.email}`);
            await db.execute(
                'INSERT INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)',
                [u.name, u.email, hash, u.role, u.department]
            );
        }
    }

    console.log('Seeding completed successfully.');
    process.exit(0);
}

seed().catch(err => {
    console.error('Seeding failed:', err);
    process.exit(1);
});
