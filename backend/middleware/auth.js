const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your_jwt_secret_key'; // In production, use environment variable

exports.authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) return res.status(401).json({ message: 'Access Denied. No token provided.' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: 'Invalid token.' });
        req.user = user;
        next();
    });
};

exports.authorizeRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Forbidden: You do not have the required role to access this resource.' });
        }
        next();
    };
};

// Aliases for cleaner route definitions
exports.verifyToken = exports.authenticateToken;
exports.isAdmin = exports.authorizeRole('admin');
exports.isTeacher = exports.authorizeRole('teacher');

