const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { verifyToken } = require('../middleware/auth');
const { 
    uploadMaterial, 
    getMaterials, 
    deleteMaterial 
} = require('../controllers/materialsController');

// Multer Storage Configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/materials/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// @route   POST /api/materials/upload
router.post('/upload', verifyToken, upload.single('file'), uploadMaterial);

// @route   GET /api/materials/course/:courseId
router.get('/course/:courseId', verifyToken, getMaterials);

// @route   DELETE /api/materials/:id
router.delete('/:id', verifyToken, deleteMaterial);

module.exports = router;
