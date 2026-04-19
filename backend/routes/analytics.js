const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, isAdmin, isTeacher } = require('../middleware/auth');

// @route   GET /api/analytics/admin
router.get('/admin', verifyToken, isAdmin, async (req, res) => {
    try {
        const [[{count: students}]] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = "student"');
        const [[{count: teachers}]] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = "teacher"');
        const [[{count: courses}]] = await db.query('SELECT COUNT(*) as count FROM courses');
        const [[{count: events}]] = await db.query('SELECT COUNT(*) as count FROM events WHERE event_date >= CURDATE()');
        const [[{count: requests}]] = await db.query('SELECT COUNT(*) as count FROM enrollment_requests WHERE status = "pending"');

        res.json({ students, teachers, courses, events, requests });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   GET /api/analytics/teacher
router.get('/teacher', verifyToken, isTeacher, async (req, res) => {
    try {
        const teacher_id = req.user.id;
        const [[{count: courses}]] = await db.query('SELECT COUNT(*) as count FROM course_assignments WHERE teacher_id = ?', [teacher_id]);
        
        // Count distinct students in all courses assigned to this teacher
        const [[{count: students}]] = await db.query(`
            SELECT COUNT(DISTINCT student_id) as count 
            FROM enrollments e 
            JOIN course_assignments ca ON e.course_id = ca.course_id 
            WHERE ca.teacher_id = ?
        `, [teacher_id]);

        const [[{count: events}]] = await db.query(`
            SELECT COUNT(*) as count 
            FROM course_events ce 
            JOIN course_assignments ca ON ce.course_id = ca.course_id 
            WHERE ca.teacher_id = ? AND ce.event_date >= CURDATE()
        `, [teacher_id]);

        const [[{count: assignments}]] = await db.query('SELECT COUNT(*) as count FROM assignments WHERE created_by = ?', [teacher_id]);

        res.json({ courses, students, events, assignments });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   GET /api/analytics/student
router.get('/student', verifyToken, async (req, res) => {
    try {
        const student_id = req.user.id;
        const [[{count: courses}]] = await db.query('SELECT COUNT(*) as count FROM enrollments WHERE student_id = ?', [student_id]);
        
        const [[{count: events}]] = await db.query(`
            SELECT COUNT(*) as count 
            FROM (
                SELECT id FROM events WHERE (target_audience = 'student' OR target_audience = 'both') AND event_date >= CURDATE()
                UNION
                SELECT ce.id FROM course_events ce JOIN enrollments e ON ce.course_id = e.course_id WHERE e.student_id = ? AND ce.event_date >= CURDATE()
            ) as combined_events
        `, [student_id]);

        const [[{count: assignments}]] = await db.query(`
            SELECT COUNT(*) as count 
            FROM assignments a 
            JOIN enrollments e ON a.course_id = e.course_id 
            LEFT JOIN submissions s ON a.id = s.assignment_id AND s.student_id = ?
            WHERE e.student_id = ? AND s.id IS NULL AND a.deadline >= NOW()
        `, [student_id, student_id]);

        // Attendance avg
        const [[{avg: attendance}]] = await db.query(`
            SELECT (COUNT(CASE WHEN status='Present' THEN 1 END) / COUNT(*)) * 100 as avg 
            FROM attendance 
            WHERE student_id = ?
        `, [student_id]);

        res.json({ courses, events, assignments, attendance: Math.round(attendance || 0) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
