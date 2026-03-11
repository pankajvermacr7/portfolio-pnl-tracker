const tradeStore = require('../services/tradeStore');
const { computePortfolioAndPnL } = require('../services/portfolioEngine');
const latestPrices = require('../constants/latestPrices');

function getPnL(_req, res) {
  const snapshot = computePortfolioAndPnL(tradeStore.getAllTrades(), latestPrices);
  res.json({
    realizedPnL: snapshot.realizedPnL,
    unrealizedPnL: snapshot.unrealizedPnL,
  });
}

module.exports = { getPnL };
