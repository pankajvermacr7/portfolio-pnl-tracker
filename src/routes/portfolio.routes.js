const express = require('express');
const { getPortfolio } = require('../controllers/portfolio.controller');

const router = express.Router();
router.get('/', getPortfolio);

module.exports = router;
