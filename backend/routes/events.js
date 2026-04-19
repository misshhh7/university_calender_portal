const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { createNotification } = require('./notifications');
const { respondToEvent, getEventParticipants } = require('../controllers/participationController');


// Get all events
router.get('/', authenticateToken, async (req, res) => {
    try {
        const [events] = await db.execute('SELECT * FROM events ORDER BY event_date ASC');
        
        let courseEvents = [];
        if (req.user.role === 'student') {
            const [cEvents] = await db.execute(`
                SELECT ce.id, ce.event_name as title, ce.event_date, ce.event_time as start_time, ce.description, 'course' as event_type 
                FROM course_events ce JOIN enrollments e ON ce.course_id = e.course_id WHERE e.student_id = ?
            `, [req.user.id]);
            courseEvents = cEvents;
        } else if (req.user.role === 'teacher') {
            const [cEvents] = await db.execute(`
                SELECT ce.id, ce.event_name as title, ce.event_date, ce.event_time as start_time, ce.description, 'course' as event_type 
                FROM course_events ce JOIN course_assignments ca ON ce.course_id = ca.course_id WHERE ca.teacher_id = ?
            `, [req.user.id]);
            courseEvents = cEvents;
        }
        
        const combined = [
            ...events.map(e => ({ ...e, category: e.category || 'General', event_type: 'global' })),
            ...courseEvents.map(ce => ({ ...ce, category: 'Class', event_type: 'course' }))
        ];
        
        res.json(combined);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get upcoming events
router.get('/upcoming', authenticateToken, async (req, res) => {
    try {
        const [events] = await db.execute(
            'SELECT * FROM events WHERE event_date >= CURDATE() ORDER BY event_date ASC LIMIT 50'
        );
        res.json(events);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// Create event (Admin only)
router.post('/', authenticateToken, authorizeRole('admin'), async (req, res) => {
    try {
        const { title, category, event_date, start_time, end_time, target_audience } = req.body;
        const [result] = await db.execute(
            'INSERT INTO events (title, category, event_date, start_time, end_time, target_audience, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [title, category || 'General', event_date, start_time || null, end_time || null, target_audience || 'both', req.user.id]
        );

        // Notify matching users
        const eventId = result.insertId;
        const [users] = await db.execute('SELECT id FROM users WHERE role = ? OR ? = "both"', [target_audience, target_audience]);
        for (const u of users) {
            await createNotification(u.id, 'New Event', `A new event "${title}" has been scheduled for ${event_date}.`, 'event', eventId);
        }

        res.status(201).json({ message: 'Event created successfully' });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Update event (Admin only)
router.put('/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
    try {
        const { title, category, event_date, start_time, end_time, target_audience } = req.body;
        await db.execute(
            'UPDATE events SET title=?, category=?, event_date=?, start_time=?, end_time=?, target_audience=? WHERE id=?',
            [title, category || 'General', event_date, start_time || null, end_time || null, target_audience || 'both', req.params.id]
        );
        res.json({ message: 'Event updated' });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

// Delete event (Admin only)
router.delete('/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
    try {
        await db.execute('DELETE FROM events WHERE id=?', [req.params.id]);
        res.json({ message: 'Event deleted' });
    } catch (error) { res.status(500).json({ message: error.message }); }
});

// Participation Endpoints
router.post('/respond', authenticateToken, respondToEvent);
router.get('/participants/:eventId', authenticateToken, getEventParticipants);

module.exports = router;

