const tradeStore = require('../services/tradeStore');
const { computePortfolioAndPnL } = require('../services/portfolioEngine');
const { validateTradePayload } = require('../utils/validators');
const latestPrices = require('../constants/latestPrices');
const { bn } = require('../utils/bigNumber');

function createTrade(req, res) {
  const errors = validateTradePayload(req.body);
  if (errors.length) {
    return res.status(400).json({ error: errors.join(', ') });
  }

  const payload = {
    id: req.body.id,
    symbol: req.body.symbol,
    side: req.body.side,
    price: req.body.price,
    quantity: req.body.quantity,
    timestamp: req.body.timestamp,
  };

  if (tradeStore.existsById(payload.id)) {
    return res.status(400).json({ error: 'id must be unique' });
  }

  if (payload.side === 'SELL') {
    try {
      const snapshot = computePortfolioAndPnL(tradeStore.getAllTrades(), latestPrices);
      const holding = snapshot.holdings.find((h) => h.symbol === payload.symbol);
      const available = holding ? bn(holding.quantity) : bn(0);
      if (bn(payload.quantity).gt(available)) {
        return res.status(400).json({ error: `SELL quantity exceeds holdings for ${payload.symbol}` });
      }
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  const stored = tradeStore.addTrade(payload);
  return res.status(201).json({
    message: 'Trade recorded successfully',
    trade: {
      id: stored.id,
      symbol: stored.symbol,
      side: stored.side,
      price: stored.price,
      quantity: stored.quantity,
      timestamp: stored.timestamp,
    },
  });
}

module.exports = { createTrade };
