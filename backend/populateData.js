const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'university_calendar_db'
};

async function populate() {
    const connection = await mysql.createConnection(dbConfig);
    console.log('Connected to database.');

    const saltRounds = 10;
    const commonPassword = await bcrypt.hash('password123', saltRounds);

    console.log('Cleaning up old data (partial)...');
    
    // 1. Create Demo Teachers
    const teachers = [
        ['Dr. Alice Smith', 'alice@university.edu', commonPassword, 'teacher', 'Computer Science'],
        ['Prof. Bob Johnson', 'bob@university.edu', commonPassword, 'teacher', 'Mathematics'],
        ['Dr. Carol White', 'carol@university.edu', commonPassword, 'teacher', 'Electrical Engineering']
    ];

    for (const t of teachers) {
        await connection.execute(
            'INSERT IGNORE INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)',
            t
        );
    }

    // 2. Create Demo Students
    const students = [
        ['Dave Miller', 'dave@student.edu', commonPassword, 'student', 'Computer Science'],
        ['Eve Wilson', 'eve@student.edu', commonPassword, 'student', 'Mathematics'],
        ['Frank Thomas', 'frank@student.edu', commonPassword, 'student', 'Electrical Engineering'],
        ['Grace Lee', 'grace@student.edu', commonPassword, 'student', 'Computer Science']
    ];

    for (const s of students) {
        await connection.execute(
            'INSERT IGNORE INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)',
            s
        );
    }

    // Get IDs
    const [teacherRows] = await connection.execute('SELECT id FROM users WHERE role = "teacher"');
    const [studentRows] = await connection.execute('SELECT id FROM users WHERE role = "student"');
    
    const aliceId = teacherRows[0].id;
    const bobId = teacherRows[1].id;

    // 3. Create Courses
    const courses = [
        ['Data Structures', 'CSE101', 'Fundamental data structures and algorithms.'],
        ['Algorithm Design', 'CSE202', 'Advanced algorithm analysis and design.'],
        ['Linear Algebra', 'MAT101', 'Foundations of linear algebra and matrix theory.'],
        ['Web Development', 'CSE305', 'Modern full-stack web application development.']
    ];

    for (const c of courses) {
        await connection.execute(
            'INSERT IGNORE INTO courses (title, code, description) VALUES (?, ?, ?)',
            c
        );
    }

    const [courseRows] = await connection.execute('SELECT id FROM courses');
    const dsId = courseRows[0].id;
    const algoId = courseRows[1].id;
    const mathId = courseRows[2].id;
    const webId = courseRows[3].id;

    // Assign Teachers
    await connection.execute('INSERT IGNORE INTO course_assignments (course_id, teacher_id) VALUES (?, ?)', [dsId, aliceId]);
    await connection.execute('INSERT IGNORE INTO course_assignments (course_id, teacher_id) VALUES (?, ?)', [algoId, aliceId]);
    await connection.execute('INSERT IGNORE INTO course_assignments (course_id, teacher_id) VALUES (?, ?)', [mathId, bobId]);
    await connection.execute('INSERT IGNORE INTO course_assignments (course_id, teacher_id) VALUES (?, ?)', [webId, aliceId]);


    // 4. Enroll Students
    for (const s of studentRows) {
        await connection.execute(
            'INSERT IGNORE INTO enrollments (student_id, course_id) VALUES (?, ?)',
            [s.id, dsId]
        );
        await connection.execute(
            'INSERT IGNORE INTO enrollments (student_id, course_id) VALUES (?, ?)',
            [s.id, algoId]
        );
    }

    // 5. Add Assignments (id, course_id, title, description, deadline, created_by)
    const assignments = [
        [dsId, 'Binary Search Tree Implementation', 'Implement a BST with all core operations.', '2026-05-15', aliceId],
        [algoId, 'Dijkstra Protocol Analysis', 'Submit a detailed report on Dijkstra algorithm performance.', '2026-06-01', aliceId]
    ];

    for (const a of assignments) {
        await connection.execute(
            'INSERT IGNORE INTO assignments (course_id, title, description, deadline, created_by) VALUES (?, ?, ?, ?, ?)',
            a
        );
    }

    // 6. Add Events & Exams
    const events = [
        ['Spring Semester Convocation', 'General', '2026-04-25', '09:00:00', 'both'],
        ['Technical Seminar: AI in Health', 'Seminar', '2026-05-10', '14:00:00', 'both'],
        ['Labor Day Holiday', 'Holiday', '2026-05-01', '00:00:00', 'both'],
        ['Final Examination - Algorithms', 'Exam', '2026-06-15', '10:00:00', 'student'],
        ['Project Showcase', 'Workshop', '2026-05-28', '11:00:00', 'teacher']
    ];

    for (const e of events) {
        await connection.execute(
            'INSERT IGNORE INTO events (title, category, event_date, start_time, target_audience) VALUES (?, ?, ?, ?, ?)',
            e
        );
    }

    // 7. Add Attendance
    const today = new Date().toISOString().split('T')[0];
    for (const s of studentRows) {
        await connection.execute(
            'INSERT IGNORE INTO attendance (student_id, course_id, date, status, marked_by) VALUES (?, ?, ?, "present", ?)',
            [s.id, dsId, today, aliceId]
        );
    }

    // 8. Add Notifications
    for (const s of studentRows) {
        await connection.execute(
            'INSERT IGNORE INTO notifications (user_id, title, message, type, related_id, is_read) VALUES (?, ?, ?, ?, ?, ?)',
            [s.id, 'New Assignment Posted', 'DSA Assignment 1 is now available.', 'assignment', null, 0]
        );
    }

    console.log('Data population complete!');
    await connection.end();
}

populate().catch(console.error);
