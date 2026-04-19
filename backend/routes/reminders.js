const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken } = require('../middleware/auth');

// @route   GET /api/reminders/user
router.get('/user', verifyToken, async (req, res) => {
    try {
        const [reminders] = await db.query(`
            SELECT er.*, e.title as event_name, e.event_date, e.start_time 
            FROM event_reminders er 
            JOIN events e ON er.event_id = e.id 
            WHERE er.user_id = ? AND er.reminder_date = CURDATE() AND er.status = 'pending'
            ORDER BY e.event_date ASC
        `, [req.user.id]);
        res.json(reminders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
