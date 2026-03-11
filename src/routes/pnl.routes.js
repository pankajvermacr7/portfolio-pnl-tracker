const express = require('express');
const { getPnL } = require('../controllers/pnl.controller');

const router = express.Router();
router.get('/', getPnL);

module.exports = router;
