const mysql = require('mysql2/promise');
require('dotenv').config();

const updateDatabase = async () => {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'university_calendar_db'
    });

    try {
        console.log('Updating database schema...');

        // 1. Add category to events if not exists
        try {
            await connection.query('ALTER TABLE events ADD COLUMN category VARCHAR(50) DEFAULT "General" AFTER title');
            console.log('Added category column to events.');
        } catch (e) {
            console.log('Category column already exists or error:', e.message);
        }

        // 2. Course Materials
        await connection.query(`
            CREATE TABLE IF NOT EXISTS course_materials (
                id INT AUTO_INCREMENT PRIMARY KEY,
                course_id INT,
                title VARCHAR(255) NOT NULL,
                file_path VARCHAR(255) NOT NULL,
                uploaded_by INT,
                upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
                FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        console.log('Course materials table created/verified.');

        // 3. Enrollment Requests
        await connection.query(`
            CREATE TABLE IF NOT EXISTS enrollment_requests (
                id INT AUTO_INCREMENT PRIMARY KEY,
                student_id INT,
                course_id INT,
                status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
                request_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                reviewed_by INT,
                review_date TIMESTAMP,
                FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
                FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
            )
        `);
        console.log('Enrollment requests table created/verified.');

        // 4. Event Reminders
        await connection.query(`
            CREATE TABLE IF NOT EXISTS event_reminders (
                id INT AUTO_INCREMENT PRIMARY KEY,
                event_id INT,
                user_id INT,
                reminder_date DATE NOT NULL,
                status ENUM('pending', 'sent') DEFAULT 'pending',
                FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        console.log('Event reminders table created/verified.');

        // 5. Announcements
        await connection.query(`
            CREATE TABLE IF NOT EXISTS announcements (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                message TEXT NOT NULL,
                created_by INT,
                target_role ENUM('student', 'teacher', 'both') DEFAULT 'both',
                priority ENUM('normal', 'important', 'urgent') DEFAULT 'normal',
                expiry_date DATE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        console.log('Announcements table created/verified.');

        // 6. Announcement Reads
        await connection.query(`
            CREATE TABLE IF NOT EXISTS announcement_reads (
                id INT AUTO_INCREMENT PRIMARY KEY,
                announcement_id INT,
                user_id INT,
                read_status BOOLEAN DEFAULT FALSE,
                read_date TIMESTAMP,
                FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        console.log('Announcement reads table created/verified.');

        console.log('Database update completed successfully.');
    } catch (error) {
        console.error('Error updating database:', error);
    } finally {
        await connection.end();
    }
};

updateDatabase();
