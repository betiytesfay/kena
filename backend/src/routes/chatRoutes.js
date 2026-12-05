const express = require('express');
const { noCache } = require('../middleware/privacyGuard');
const { chatWithAssistant } = require('../controllers/chatController');

const router = express.Router();

router.use(noCache);
router.post('/', chatWithAssistant);

module.exports = router;
