const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, isAdmin } = require('../middleware/auth');

// @route   POST /api/enrollment/request
// @desc    Student requests to enroll in a course
router.post('/request', verifyToken, async (req, res) => {
    const { course_id } = req.body;
    const student_id = req.user.id;

    try {
        // Check if already enrolled
        const [enrolled] = await db.query('SELECT * FROM enrollments WHERE course_id = ? AND student_id = ?', [course_id, student_id]);
        if (enrolled.length > 0) return res.status(400).json({ message: 'Already enrolled' });

        // Check if request already exists
        const [existing] = await db.query('SELECT * FROM enrollment_requests WHERE course_id = ? AND student_id = ? AND status = "pending"', [course_id, student_id]);
        if (existing.length > 0) return res.status(400).json({ message: 'Request already pending' });

        await db.query(
            'INSERT INTO enrollment_requests (student_id, course_id) VALUES (?, ?)',
            [student_id, course_id]
        );
        res.status(201).json({ message: 'Enrollment request sent' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   GET /api/enrollment/requests
// @desc    Admin views all requests
router.get('/requests', verifyToken, isAdmin, async (req, res) => {
    try {
        const [requests] = await db.query(`
            SELECT er.*, u.name as student_name, c.title as course_name 
            FROM enrollment_requests er 
            JOIN users u ON er.student_id = u.id 
            JOIN courses c ON er.course_id = c.id 
            WHERE er.status = 'pending'
            ORDER BY er.request_date DESC
        `);
        res.json(requests);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   PUT /api/enrollment/approve/:id
// @desc    Admin approves enrollment request
router.put('/approve/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const [request] = await db.query('SELECT * FROM enrollment_requests WHERE id = ?', [req.params.id]);
        if (request.length === 0) return res.status(404).json({ message: 'Request not found' });

        const { student_id, course_id } = request[0];

        // 1. Update request status
        await db.query(
            'UPDATE enrollment_requests SET status = "approved", reviewed_by = ?, review_date = NOW() WHERE id = ?',
            [req.user.id, req.params.id]
        );

        // 2. Insert into enrollments
        await db.query(
            'INSERT IGNORE INTO enrollments (course_id, student_id) VALUES (?, ?)',
            [course_id, student_id]
        );

        // 3. Create notification for student
        await db.query(
            'INSERT INTO notifications (user_id, title, message, type, related_id) VALUES (?, ?, ?, ?, ?)',
            [student_id, 'Enrollment Approved', `Your request to join the course has been approved.`, 'enrollment', course_id]
        );

        res.json({ message: 'Request approved and student enrolled' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   PUT /api/enrollment/reject/:id
// @desc    Admin rejects enrollment request
router.put('/reject/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        await db.query(
            'UPDATE enrollment_requests SET status = "rejected", reviewed_by = ?, review_date = NOW() WHERE id = ?',
            [req.user.id, req.params.id]
        );
        res.json({ message: 'Request rejected' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
