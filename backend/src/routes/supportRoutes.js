const express = require('express');
const { requireRole } = require('../middleware/privacyGuard');
const {
    listSupport,
    getSupportById,
    createSupport,
} = require('../controllers/supportController');

const router = express.Router();

router.get('/', listSupport);
router.get('/:id', getSupportById);
router.post('/', requireRole('admin'), createSupport);

module.exports = router;
