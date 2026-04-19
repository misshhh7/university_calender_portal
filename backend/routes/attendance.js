const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// Get enrolled students with their status for a specific date (Teacher)
router.get('/course/:courseId/date/:date', authenticateToken, authorizeRole('teacher'), async (req, res) => {
    try {
        const { courseId, date } = req.params;

        // Verify teacher ownership
        const [assignment] = await db.execute(
            'SELECT * FROM course_assignments WHERE course_id = ? AND teacher_id = ?',
            [courseId, req.user.id]
        );
        if (assignment.length === 0) return res.status(403).json({ message: 'Unauthorized: You are not assigned to this course.' });

        // Fetch students + status
        const [students] = await db.execute(`
            SELECT u.id, u.name, u.student_id, a.status 
            FROM enrollments e
            JOIN users u ON e.student_id = u.id
            LEFT JOIN attendance a ON a.student_id = u.id AND a.course_id = e.course_id AND a.date = ?
            WHERE e.course_id = ?
            ORDER BY u.name ASC
        `, [date, courseId]);

        res.json({ students });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Mark attendance (Teacher)
router.post('/mark', authenticateToken, authorizeRole('teacher'), async (req, res) => {
    try {
        const { courseId, studentRecords, date } = req.body; // records: [{studentId, status}]
        
        for (const record of studentRecords) {
            await db.execute(
                `INSERT INTO attendance (course_id, student_id, date, status, marked_by) 
                 VALUES (?, ?, ?, ?, ?) 
                 ON DUPLICATE KEY UPDATE status = ?, marked_by = ?`,
                [courseId, record.studentId, date, record.status, req.user.id, record.status, req.user.id]
            );
        }
        
        res.json({ message: 'Attendance marked successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get attendance for a course (Teacher)
router.get('/course/:courseId', authenticateToken, async (req, res) => {
    try {
        const [records] = await db.execute(
            `SELECT a.*, u.name as student_name 
             FROM attendance a 
             JOIN users u ON a.student_id = u.id 
             WHERE a.course_id = ? 
             ORDER BY a.date DESC`,
            [req.params.courseId]
        );
        res.json(records);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get student attendance history
router.get('/student/:studentId', authenticateToken, async (req, res) => {
    try {
        const [records] = await db.execute(
            `SELECT a.*, c.title as course_name 
             FROM attendance a 
             JOIN courses c ON a.course_id = c.id 
             WHERE a.student_id = ? 
             ORDER BY a.date DESC`,
            [req.params.studentId]
        );
        res.json(records);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Calculate attendance percentage for a student in a specific course
router.get('/percentage/:studentId/:courseId', authenticateToken, async (req, res) => {
    try {
        const [totalSessions] = await db.execute(
            'SELECT COUNT(DISTINCT date) as total FROM attendance WHERE course_id = ?',
            [req.params.courseId]
        );
        
        const [presentSessions] = await db.execute(
            'SELECT COUNT(*) as present FROM attendance WHERE student_id = ? AND course_id = ? AND status IN ("Present", "Late")',
            [req.params.studentId, req.params.courseId]
        );
        
        const total = totalSessions[0].total || 0;
        const present = presentSessions[0].present || 0;
        const percentage = total > 0 ? (present / total) * 100 : 0;
        
        res.json({ total, present, percentage: percentage.toFixed(2) });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
