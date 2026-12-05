const express = require('express');
const { noCache } = require('../middleware/privacyGuard');
const { login, me, logout } = require('../controllers/authController');

const router = express.Router();

router.use(noCache);

router.post('/login', login);
router.get('/me', me);
router.post('/logout', logout);

module.exports = router;
