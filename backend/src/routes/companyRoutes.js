const express = require('express');
const { requireRole } = require('../middleware/privacyGuard');
const {
    listCompanies,
    getCompanyById,
    createCompany,
    verifyCompany,
} = require('../controllers/companyController');

const router = express.Router();

router.get('/', listCompanies);
router.get('/:id', getCompanyById);
router.post('/', requireRole('admin'), createCompany);
router.patch('/:id/verify', requireRole('admin'), verifyCompany);

module.exports = router;
