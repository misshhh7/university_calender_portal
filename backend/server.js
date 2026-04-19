const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const eventRoutes = require('./routes/events');
const courseRoutes = require('./routes/courses');
const { router: notificationRoutes } = require('./routes/notifications');
const attendanceRoutes = require('./routes/attendance');
const assignmentRoutes = require('./routes/assignments');
const materialRoutes = require('./routes/materials');
const enrollmentRoutes = require('./routes/enrollment');
const announcementRoutes = require('./routes/announcements');
const analyticsRoutes = require('./routes/analytics');
const reminderRoutes = require('./routes/reminders');
const reportRoutes = require('./routes/reports');
const discussionRoutes = require('./routes/discussions');
const initReminderJob = require('./jobs/reminderJob');

const path = require('path');



app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/enrollment', enrollmentRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/discussions', discussionRoutes);


// Static for file downloads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));



app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    initReminderJob(); // Start background cron job
});

