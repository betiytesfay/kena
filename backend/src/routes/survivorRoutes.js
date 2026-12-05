const express = require('express');
const { noCache, requireRole } = require('../middleware/privacyGuard');
const {
    createSurvivor,
    updateContactPreference,
    getSurvivor,
    deleteMyData,
} = require('../controllers/survivorController');

const router = express.Router();

router.use(noCache);

router.post('/', createSurvivor);
router.patch('/:id/contact', updateContactPreference);
router.delete('/:id', deleteMyData);

router.get('/:id', requireRole('admin', 'support_staff'), getSurvivor);

module.exports = router;
