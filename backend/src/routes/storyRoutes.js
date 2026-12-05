const express = require('express');
const uploadAudio = require('../middleware/uploadAudio');
const { noCache, requireRole } = require('../middleware/privacyGuard');
const {
    submitStory,
    getPublicStories,
    likeStory,
    commentOnStory,
    getStaffStories,
    updateStory,
} = require('../controllers/storyController');

const router = express.Router();

router.use(noCache);

router.get('/public', getPublicStories);
router.post('/:id/like', likeStory);
router.post('/:id/comments', commentOnStory);
router.post('/', uploadAudio.single('audio'), submitStory);

router.get('/', requireRole('admin', 'support_staff'), getStaffStories);
router.patch('/:id', requireRole('admin', 'support_staff'), updateStory);

module.exports = router;
