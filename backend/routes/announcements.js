const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, isAdmin, isTeacher } = require('../middleware/auth');

// @route   POST /api/announcements/create
// @desc    Admin or Teacher creates announcement
router.post('/create', verifyToken, async (req, res) => {
    const { title, message, target_role, priority, expiry_date } = req.body;

    // Only Admin can set target_role to 'both' or 'teacher'
    // Teachers can only create for 'student' (usually their own courses, but here we simplify for global system)
    if (req.user.role === 'teacher' && target_role !== 'student') {
        return res.status(403).json({ message: 'Teachers can only target students' });
    }

    try {
        await db.query(
            'INSERT INTO announcements (title, message, created_by, target_role, priority, expiry_date) VALUES (?, ?, ?, ?, ?, ?)',
            [title, message, req.user.id, target_role, priority, expiry_date || null]
        );
        res.status(201).json({ message: 'Announcement published' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   GET /api/announcements
// @desc    Get announcements for the current user
router.get('/', verifyToken, async (req, res) => {
    const role = req.user.role;
    try {
        // Show announcements targeting the user's role or 'both'
        // Filter out expired ones
        const [announcements] = await db.query(`
            SELECT a.*, u.name as creator_name 
            FROM announcements a 
            JOIN users u ON a.created_by = u.id 
            WHERE (a.target_role = ? OR a.target_role = 'both') 
            AND (a.expiry_date IS NULL OR a.expiry_date >= CURDATE())
            ORDER BY 
                CASE priority 
                    WHEN 'urgent' THEN 1 
                    WHEN 'important' THEN 2 
                    ELSE 3 
                END, 
                a.created_at DESC
        `, [role]);
        res.json(announcements);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   PUT /api/announcements/read/:id
// @desc    Mark announcement as read
router.put('/read/:id', verifyToken, async (req, res) => {
    try {
        await db.query(
            'INSERT IGNORE INTO announcement_reads (announcement_id, user_id, read_status, read_date) VALUES (?, ?, TRUE, NOW())',
            [req.params.id, req.user.id]
        );
        res.json({ message: 'Marked as read' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
