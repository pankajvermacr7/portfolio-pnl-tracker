const tradeStore = require('../services/tradeStore');
const { computePortfolioAndPnL } = require('../services/portfolioEngine');
const latestPrices = require('../constants/latestPrices');

function getPortfolio(_req, res) {
  const snapshot = computePortfolioAndPnL(tradeStore.getAllTrades(), latestPrices);
  res.json({ holdings: snapshot.holdings });
}

module.exports = { getPortfolio };
