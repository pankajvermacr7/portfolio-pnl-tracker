const express = require('express');
const { createTrade } = require('../controllers/trades.controller');

const router = express.Router();
router.post('/', createTrade);

module.exports = router;
