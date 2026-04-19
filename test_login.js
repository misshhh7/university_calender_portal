const fetch = require('node-fetch') || require('axios');
const axios = require('axios');

async function testLogin() {
    try {
        const res = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'admin@univ.edu',
            password: 'password123'
        });
        console.log('Login success:', res.data);
    } catch (e) {
        console.error('Login failed:', e.response ? e.response.data : e.message);
    }
}
testLogin();
