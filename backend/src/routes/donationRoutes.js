const express = require('express');
const { initializeDonation, verifyDonation } = require('../controllers/donationController');

const router = express.Router();

router.post('/', initializeDonation);
router.get('/verify/:txRef', verifyDonation);

module.exports = router;
