const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { createNotification } = require('./notifications');

// Create assignment (Teacher)
router.post('/create', authenticateToken, authorizeRole('teacher'), async (req, res) => {
    try {
        const { courseId, title, description, deadline } = req.body;
        const [result] = await db.execute(
            'INSERT INTO assignments (course_id, title, description, deadline, created_by) VALUES (?, ?, ?, ?, ?)',
            [courseId, title, description, deadline, req.user.id]
        );
        
        const assignmentId = result.insertId;

        // Notify students enrolled in the course
        const [students] = await db.execute('SELECT student_id FROM enrollments WHERE course_id = ?', [courseId]);
        for (const student of students) {
            await createNotification(
                student.student_id,
                'New Assignment',
                `A new assignment "${title}" has been posted.`,
                'assignment',
                assignmentId
            );
        }

        res.status(201).json({ message: 'Assignment created successfully', assignmentId });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get assignments for a course
router.get('/course/:courseId', authenticateToken, async (req, res) => {
    try {
        const [assignments] = await db.execute(
            'SELECT * FROM assignments WHERE course_id = ? ORDER BY deadline ASC',
            [req.params.courseId]
        );
        
        // If student, also get their submission status
        if (req.user.role === 'student') {
            const [submissions] = await db.execute(
                'SELECT assignment_id, status FROM submissions WHERE student_id = ?',
                [req.user.id]
            );
            const subMap = submissions.reduce((acc, s) => ({ ...acc, [s.assignment_id]: s.status }), {});
            const enrichAssignments = assignments.map(a => ({ ...a, submissionStatus: subMap[a.id] || 'pending' }));
            return res.json(enrichAssignments);
        }
        
        res.json(assignments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Submit assignment (Student)
router.post('/submit', authenticateToken, authorizeRole('student'), async (req, res) => {
    try {
        const { assignmentId, filePath } = req.body;
        
        // Check if deadline passed
        const [assignment] = await db.execute('SELECT deadline FROM assignments WHERE id = ?', [assignmentId]);
        if (assignment.length === 0) return res.status(404).json({ message: 'Assignment not found' });
        
        const deadline = new Date(assignment[0].deadline);
        const now = new Date();
        const status = now > deadline ? 'late' : 'submitted';
        
        await db.execute(
            `INSERT INTO submissions (assignment_id, student_id, file_path, submission_date, status) 
             VALUES (?, ?, ?, ?, ?) 
             ON DUPLICATE KEY UPDATE file_path = ?, submission_date = ?, status = ?`,
            [assignmentId, req.user.id, filePath, now, status, filePath, now, status]
        );
        
        res.json({ message: 'Assignment submitted successfully', status });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get submissions for an assignment (Teacher)
router.get('/submissions/:assignmentId', authenticateToken, authorizeRole('teacher'), async (req, res) => {
    try {
        const [submissions] = await db.execute(
            `SELECT s.*, u.name as student_name 
             FROM submissions s 
             JOIN users u ON s.student_id = u.id 
             WHERE s.assignment_id = ?`,
            [req.params.assignmentId]
        );
        res.json(submissions);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
