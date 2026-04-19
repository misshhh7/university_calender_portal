const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const JWT_SECRET = 'your_jwt_secret_key';

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const [users] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);

        if (users.length === 0) return res.status(400).json({ message: 'Invalid credentials' });

        const user = users[0];
        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '1d' });
        
        // Remove password before sending to frontend
        delete user.password;
        
        res.json({ token, user });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role, department } = req.body;
        const saltRounds = 10;
        const hash = await bcrypt.hash(password, saltRounds);


        await db.execute(
            'INSERT INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)',
            [name, email, hash, role, department]
        );
        res.status(201).json({ message: 'User registered.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
