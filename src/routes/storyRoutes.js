const express = require('express');
const router = express.Router();
const uploadAudio = require('../middleware/uploadAudio');
const { submitStory } = require('../controllers/storyController');

// POST /api/stories/report
router.post('/report', uploadAudio.single('stories_audio'), submitStory);

module.exports = router;