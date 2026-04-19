const db = require('../config/db');

// @desc    Teacher uploads course material
// @route   POST /api/materials/upload
exports.uploadMaterial = async (req, res) => {
    const { course_id, title } = req.body;
    const file_path = req.file ? req.file.path : null;

    if (!file_path || !course_id || !title) {
        return res.status(400).json({ message: 'Missing required fields' });
    }

    try {
        await db.query(
            'INSERT INTO course_materials (course_id, title, file_path, uploaded_by) VALUES (?, ?, ?, ?)',
            [course_id, title, file_path, req.user.id]
        );
        res.status(201).json({ message: 'Material uploaded successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Get materials for a specific course
// @route   GET /api/materials/course/:courseId
exports.getMaterials = async (req, res) => {
    try {
        const [materials] = await db.query(
            'SELECT cm.*, u.name as uploader_name FROM course_materials cm JOIN users u ON cm.uploaded_by = u.id WHERE cm.course_id = ? ORDER BY cm.upload_date DESC',
            [req.params.courseId]
        );
        res.json(materials);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Delete material
// @route   DELETE /api/materials/:id
exports.deleteMaterial = async (req, res) => {
    try {
        const [material] = await db.query('SELECT * FROM course_materials WHERE id = ?', [req.params.id]);
        if (material.length === 0) return res.status(404).json({ message: 'Material not found' });

        if (req.user.role !== 'admin' && req.user.id !== material[0].uploaded_by) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        await db.query('DELETE FROM course_materials WHERE id = ?', [req.params.id]);
        res.json({ message: 'Material deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
