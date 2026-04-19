const db = require('../config/db');

// @desc    Post a new discussion topic
// @route   POST /api/discussions/create
exports.createTopic = async (req, res) => {
    const { course_id, message } = req.body;
    try {
        await db.query(
            'INSERT INTO discussions (course_id, user_id, message) VALUES (?, ?, ?)',
            [course_id, req.user.id, message]
        );
        res.status(201).json({ message: 'Discussion topic posted' });
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

// @desc    Reply to a discussion
// @route   POST /api/discussions/reply
exports.postReply = async (req, res) => {
    const { discussion_id, reply } = req.body;
    try {
        await db.query(
            'INSERT INTO discussion_replies (discussion_id, user_id, reply) VALUES (?, ?, ?)',
            [discussion_id, req.user.id, reply]
        );
        res.status(201).json({ message: 'Reply posted' });
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

// @desc    Get threaded discussions for a course
// @route   GET /api/discussions/course/:courseId
exports.getDiscussions = async (req, res) => {
    try {
        const [discussions] = await db.query(`
            SELECT d.*, u.name as user_name, u.role as user_role 
            FROM discussions d 
            JOIN users u ON d.user_id = u.id 
            WHERE d.course_id = ? 
            ORDER BY d.created_at DESC
        `, [req.params.courseId]);

        // For each discussion, fetch replies
        for (let d of discussions) {
            const [replies] = await db.query(`
                SELECT dr.*, u.name as user_name, u.role as user_role 
                FROM discussion_replies dr 
                JOIN users u ON dr.user_id = u.id 
                WHERE dr.discussion_id = ? 
                ORDER BY dr.created_at ASC
            `, [d.id]);
            d.replies = replies;
        }

        res.json(discussions);
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

// @desc    Delete discussion or reply
// @route   DELETE /api/discussions/:type/:id
exports.deleteMessage = async (req, res) => {
    const { type, id } = req.params;
    const table = type === 'reply' ? 'discussion_replies' : 'discussions';
    try {
        const [message] = await db.query(`SELECT * FROM ${table} WHERE id = ?`, [id]);
        if (message.length === 0) return res.status(404).json({ message: 'Not found' });

        if (req.user.role !== 'admin' && req.user.id !== message[0].user_id) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        await db.query(`DELETE FROM ${table} WHERE id = ?`, [id]);
        res.json({ message: 'Deleted successfully' });
    } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
