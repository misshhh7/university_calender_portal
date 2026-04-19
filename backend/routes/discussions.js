const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const {
    createTopic,
    postReply,
    getDiscussions,
    deleteMessage
} = require('../controllers/discussionController');

router.post('/create', verifyToken, createTopic);
router.post('/reply', verifyToken, postReply);
router.get('/course/:courseId', verifyToken, getDiscussions);
router.delete('/:type/:id', verifyToken, deleteMessage);

module.exports = router;
