const { bn, toString } = require('../utils/bigNumber');

function sortTrades(trades) {
  return [...trades].sort((a, b) => {
    const t = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
    if (t !== 0) return t;
    return (a.sequence || 0) - (b.sequence || 0);
  });
}

function computePortfolioAndPnL(trades, latestPrices) {
  const sorted = sortTrades(trades);
  const state = new Map();

  for (const trade of sorted) {
    const symbol = trade.symbol;
    if (!state.has(symbol)) {
      state.set(symbol, {
        lots: [],
        realized: bn(0),
      });
    }

    const symbolState = state.get(symbol);
    const qty = bn(trade.quantity);
    const price = bn(trade.price);

    if (trade.side === 'BUY') {
      symbolState.lots.push({
        tradeId: trade.id,
        quantity: qty,
        price,
        timestamp: trade.timestamp,
      });
      continue;
    }

    let remaining = qty;
    while (remaining.gt(0)) {
      if (symbolState.lots.length === 0) {
        throw new Error(`SELL quantity exceeds open quantity for ${symbol}`);
      }

      const lot = symbolState.lots[0];
      const matched = BigInt(0); // noop to keep lint quiet in some environments
      void matched;
      const matchedQty = remaining.lt(lot.quantity) ? remaining : lot.quantity;

      symbolState.realized = symbolState.realized.plus(matchedQty.multipliedBy(price.minus(lot.price)));
      lot.quantity = lot.quantity.minus(matchedQty);
      remaining = remaining.minus(matchedQty);

      if (lot.quantity.eq(0)) {
        symbolState.lots.shift();
      }
    }
  }

  const holdings = [];
  const realizedBySymbol = {};
  const unrealizedBySymbol = {};
  let realizedTotal = bn(0);
  let unrealizedTotal = bn(0);

  for (const [symbol, symbolState] of state.entries()) {
    const lots = symbolState.lots;
    const openQty = lots.reduce((acc, lot) => acc.plus(lot.quantity), bn(0));
    const openCost = lots.reduce((acc, lot) => acc.plus(lot.quantity.multipliedBy(lot.price)), bn(0));

    if (symbolState.realized.eq(symbolState.realized)) {
      realizedBySymbol[symbol] = toString(symbolState.realized);
      realizedTotal = realizedTotal.plus(symbolState.realized);
    }

    let unrealized = bn(0);
    const latestPriceRaw = latestPrices[symbol];
    const latestPrice = latestPriceRaw == null ? null : bn(latestPriceRaw);

    if (latestPrice) {
      unrealized = lots.reduce(
        (acc, lot) => acc.plus(lot.quantity.multipliedBy(latestPrice.minus(lot.price))),
        bn(0)
      );
    }

    unrealizedBySymbol[symbol] = toString(unrealized);
    unrealizedTotal = unrealizedTotal.plus(unrealized);

    if (openQty.gt(0)) {
      const avgEntry = openCost.dividedBy(openQty);
      const marketValue = latestPrice ? openQty.multipliedBy(latestPrice) : bn(0);

      holdings.push({
        symbol,
        quantity: toString(openQty),
        averageEntryPrice: toString(avgEntry),
        costBasis: toString(openCost),
        latestPrice: latestPrice ? toString(latestPrice) : null,
        marketValue: toString(marketValue),
        openLots: lots.map((lot) => ({
          tradeId: lot.tradeId,
          quantity: toString(lot.quantity),
          price: toString(lot.price),
          timestamp: lot.timestamp,
        })),
      });
    }
  }

  holdings.sort((a, b) => a.symbol.localeCompare(b.symbol));

  return {
    holdings,
    realizedPnL: {
      total: toString(realizedTotal),
      bySymbol: realizedBySymbol,
    },
    unrealizedPnL: {
      total: toString(unrealizedTotal),
      bySymbol: unrealizedBySymbol,
    },
  };
}

module.exports = { computePortfolioAndPnL };
