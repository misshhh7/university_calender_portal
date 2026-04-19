const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { createNotification } = require('./notifications');


// --- Courses Core ---
// GET all courses (Admin) or available courses (Student - not enrolled)
router.get('/', authenticateToken, async (req, res) => {
    try {
        let query = 'SELECT * FROM courses ORDER BY created_at DESC';
        const [courses] = await db.execute(query);
        
        if (req.user.role === 'student') {
            const [enrolled] = await db.execute('SELECT course_id FROM enrollments WHERE student_id = ?', [req.user.id]);
            const enrolledIds = enrolled.map(e => e.course_id);
            const available = courses.filter(c => !enrolledIds.includes(c.id));
            return res.json({ courses: available });
        }
        res.json({ courses });
    } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET My Courses
router.get('/my_courses', authenticateToken, async (req, res) => {
    try {
        if (req.user.role === 'teacher') {
            const [courses] = await db.execute(`
                SELECT c.*, ca.assigned_date FROM courses c 
                JOIN course_assignments ca ON c.id = ca.course_id 
                WHERE ca.teacher_id = ?
            `, [req.user.id]);
            return res.json({ courses });
        } else if (req.user.role === 'student') {
            const [courses] = await db.execute(`
                SELECT c.*, e.enrolled_date FROM courses c 
                JOIN enrollments e ON c.id = e.course_id 
                WHERE e.student_id = ?
            `, [req.user.id]);
            return res.json({ courses });
        }
        res.json({ courses: [] });
    } catch (err) { res.status(500).json({ message: err.message }); }
});

// CREATE Course (Admin)
router.post('/', authenticateToken, authorizeRole('admin'), async (req, res) => {
    try {
        const { title, code, description, teacher_id } = req.body;
        const [result] = await db.execute(
            'INSERT INTO courses (title, code, description) VALUES (?, ?, ?)',
            [title, code, description]
        );
        const courseId = result.insertId;
        
        if (teacher_id) {
            await db.execute('INSERT INTO course_assignments (course_id, teacher_id) VALUES (?, ?)', [courseId, teacher_id]);
            await createNotification(teacher_id, 'Course Assigned', `You have been assigned to teach course: ${title}`, 'enrollment', courseId);
        }
        res.status(201).json({ message: 'Course created successfully', courseId });

    } catch (err) { res.status(500).json({ message: err.message }); }
});

// STUDENT Join course
router.post('/:id/enroll', authenticateToken, authorizeRole('student'), async (req, res) => {
    try {
        await db.execute('INSERT INTO enrollments (course_id, student_id) VALUES (?, ?)', [req.params.id, req.user.id]);
        res.json({ message: 'Enrolled successfully' });
    } catch(err) { res.status(500).json({ message: err.message }); }
});

// --- Course Events (Teacher) ---
router.post('/:id/events', authenticateToken, authorizeRole('teacher'), async (req, res) => {
    try {
        const { event_name, event_date, event_time, description } = req.body;
        await db.execute(
            'INSERT INTO course_events (course_id, event_name, event_date, event_time, description) VALUES (?, ?, ?, ?, ?)',
            [req.params.id, event_name, event_date, event_time, description]
        );
        res.json({ message: 'Course event created' });
    } catch (err) { res.status(500).json({ message: err.message }); }
});
router.get('/:id/events', authenticateToken, async (req, res) => {
    const [events] = await db.execute('SELECT * FROM course_events WHERE course_id = ?', [req.params.id]);
    res.json({ events });
});

// --- Course Plan (Syllabus) ---
router.post('/:id/plan', authenticateToken, authorizeRole('teacher'), async (req, res) => {
    try {
        const { start_date, end_date, syllabus } = req.body;
        // Upsert logic
        const [existing] = await db.execute('SELECT * FROM course_plans WHERE course_id = ?', [req.params.id]);
        if (existing.length > 0) {
            await db.execute('UPDATE course_plans SET start_date=?, end_date=?, syllabus=? WHERE course_id=?', [start_date, end_date, syllabus, req.params.id]);
        } else {
            await db.execute('INSERT INTO course_plans (start_date, end_date, syllabus, course_id) VALUES (?, ?, ?, ?)', [start_date, end_date, syllabus, req.params.id]);
        }
        res.json({ message: 'Course plan saved' });
    } catch (err) { res.status(500).json({ message: err.message }); }
});
router.get('/:id/plan', authenticateToken, async (req, res) => {
    const [plan] = await db.execute('SELECT * FROM course_plans WHERE course_id = ?', [req.params.id]);
    res.json({ plan: plan[0] || null });
});

// --- Marks ---

router.post('/:id/marks', authenticateToken, authorizeRole('teacher'), async (req, res) => {
    try {
        const { student_id, term_test, final_term } = req.body;
        await db.execute(`
            INSERT INTO marks (course_id, student_id, term_test, final_term) 
            VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE term_test = ?, final_term = ?
        `, [req.params.id, student_id, term_test, final_term, term_test, final_term]);
        
        await createNotification(student_id, 'Marks Updated', `Your marks for course ${req.params.id} have been updated.`, 'marks', req.params.id);
        
        res.json({ message: 'Marks updated' });

    } catch (err) { res.status(500).json({ message: err.message }); }
});
router.get('/:id/marks', authenticateToken, async (req, res) => {
    if (req.user.role === 'student') {
        const [marks] = await db.execute('SELECT * FROM marks WHERE course_id = ? AND student_id = ?', [req.params.id, req.user.id]);
        return res.json({ marks: marks[0] || {} });
    } else {
        const [marks] = await db.execute(`
            SELECT m.*, u.name as student_name FROM marks m 
            JOIN users u ON m.student_id = u.id WHERE course_id = ?
        `, [req.params.id]);
        res.json({ marks });
    }
});
router.get('/:id/students', authenticateToken, authorizeRole('teacher'), async (req, res) => {
    const [students] = await db.execute(`
        SELECT u.id, u.name, u.student_id FROM enrollments e 
        JOIN users u ON e.student_id = u.id WHERE course_id = ?
    `, [req.params.id]);
    res.json({ students });
});

module.exports = router;
