const db = require('../config/db');
const { Parser } = require('json2csv');

const exportCSV = (res, fileName, data, fields) => {
    try {
        const json2csvParser = new Parser({ fields });
        const csv = json2csvParser.parse(data);
        res.header('Content-Type', 'text/csv');
        res.attachment(fileName);
        return res.send(csv);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Error generating CSV' });
    }
};

exports.getStudentsReport = async (req, res) => {
    try {
        const [students] = await db.query('SELECT name, email, department, student_id, year, created_at FROM users WHERE role = "student"');
        const fields = ['name', 'email', 'department', 'student_id', 'year', 'created_at'];
        exportCSV(res, 'students_report.csv', students, fields);
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

exports.getCoursesReport = async (req, res) => {
    try {
        const [courses] = await db.query(`
            SELECT c.title, c.code, u.name as teacher_name, c.created_at 
            FROM courses c 
            LEFT JOIN course_assignments ca ON c.id = ca.course_id 
            LEFT JOIN users u ON ca.teacher_id = u.id
        `);
        const fields = ['title', 'code', 'teacher_name', 'created_at'];
        exportCSV(res, 'courses_report.csv', courses, fields);
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

exports.getEventsReport = async (req, res) => {
    try {
        const [events] = await db.query('SELECT title, category, event_date, start_time, target_audience FROM events');
        const fields = ['title', 'category', 'event_date', 'start_time', 'target_audience'];
        exportCSV(res, 'events_report.csv', events, fields);
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

exports.getAttendanceReport = async (req, res) => {
    try {
        const [attendance] = await db.query(`
            SELECT c.title as course_name, u.name as student_name, a.date, a.status 
            FROM attendance a 
            JOIN courses c ON a.course_id = c.id 
            JOIN users u ON a.student_id = u.id
        `);
        const fields = ['course_name', 'student_name', 'date', 'status'];
        exportCSV(res, 'attendance_report.csv', attendance, fields);
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

exports.exportUsers = async (req, res) => {
    try {
        const [rows] = await db.query("SELECT id, name, email, role FROM users");

        if (!rows || rows.length === 0) {
            return res.status(404).json({ message: "No data found" });
        }

        const parser = new Parser();
        const csv = parser.parse(rows);

        res.header("Content-Type", "text/csv");
        res.attachment("users_report.csv");
        res.send(csv);

    } catch (error) {
        console.error("CSV Export Error:", error);
        res.status(500).json({ message: "Export failed" });
    }
};
