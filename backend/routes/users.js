const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// Get all users (for Admin assigning courses)
router.get('/', authenticateToken, authorizeRole('admin'), async (req, res) => {
    try {
        const [users] = await db.execute('SELECT id, name, email, role, department FROM users');
        res.json({ users });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

// Get self profile
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const [users] = await db.execute('SELECT id, name, email, role, department, contact_number, address, blood_group, student_id, teacher_id, year, duration FROM users WHERE id = ?', [req.user.id]);
        res.json({ profile: users[0] });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

// Update self profile
router.put('/profile', authenticateToken, async (req, res) => {
    try {
        const { contact_number, address, blood_group, department, student_id, teacher_id, year, duration } = req.body;
        await db.execute(
            'UPDATE users SET contact_number=?, address=?, blood_group=?, department=?, student_id=?, teacher_id=?, year=?, duration=? WHERE id=?',
            [contact_number||null, address||null, blood_group||null, department||null, student_id||null, teacher_id||null, year||null, duration||null, req.user.id]
        );
        res.json({ message: 'Profile updated' });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

module.exports = router;
