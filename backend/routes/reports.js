const express = require('express');
const router = express.Router();
const { authenticateToken, isAdmin } = require('../middleware/auth');
const reportController = require('../controllers/reportController');

router.get('/students', authenticateToken, isAdmin, reportController.getStudentsReport);
router.get('/courses', authenticateToken, isAdmin, reportController.getCoursesReport);
router.get('/events', authenticateToken, isAdmin, reportController.getEventsReport);
router.get('/attendance', authenticateToken, isAdmin, reportController.getAttendanceReport);
router.get('/users', authenticateToken, isAdmin, reportController.exportUsers);

module.exports = router;
