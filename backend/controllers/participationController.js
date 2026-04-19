const db = require('../config/db');

// @desc    Respond to an event (Going, Maybe, Not Going)
// @route   POST /api/events/respond
exports.respondToEvent = async (req, res) => {
    const { event_id, status } = req.body;
    const user_id = req.user.id;

    if (!['going', 'maybe', 'not_going'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
    }

    try {
        // Use UPSERT logic (INSERT ... ON DUPLICATE KEY UPDATE)
        await db.query(
            'INSERT INTO event_participants (event_id, user_id, status) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE status = ?, response_date = NOW()',
            [event_id, user_id, status, status]
        );
        res.json({ message: `Response saved as ${status}` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Get counts and list of participants
// @route   GET /api/events/participants/:eventId
exports.getEventParticipants = async (req, res) => {
    const { eventId } = req.params;
    try {
        const [responses] = await db.query(
            'SELECT p.status, u.name, u.role FROM event_participants p JOIN users u ON p.user_id = u.id WHERE p.event_id = ?',
            [eventId]
        );

        const counts = {
            going: responses.filter(r => r.status === 'going').length,
            maybe: responses.filter(r => r.status === 'maybe').length,
            not_going: responses.filter(r => r.status === 'not_going').length
        };

        // Also check if current user has already responded
        const [[currentUserResponse]] = await db.query(
            'SELECT status FROM event_participants WHERE event_id = ? AND user_id = ?',
            [eventId, req.user.id]
        );

        res.json({ counts, participants: responses, userResponse: currentUserResponse ? currentUserResponse.status : null });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
