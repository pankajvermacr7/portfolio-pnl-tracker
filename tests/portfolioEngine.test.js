const { computePortfolioAndPnL } = require('../src/services/portfolioEngine');
const tradeStore = require('../src/services/tradeStore');

const latestPrices = { BTC: '44000', ETH: '2000' };

describe('computePortfolioAndPnL', () => {
  it('single buy', () => {
    const trades = [
      { id: 't1', symbol: 'BTC', side: 'BUY', price: '40000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);
    expect(out.holdings[0].quantity).toBe('1');
    expect(out.holdings[0].averageEntryPrice).toBe('40000');
    expect(out.realizedPnL.total).toBe('0');
    expect(out.unrealizedPnL.bySymbol.BTC).toBe('4000');
  });

  it('multiple buys compute weighted average from open lots', () => {
    const trades = [
      { id: 't1', symbol: 'BTC', side: 'BUY', price: '40000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 't2', symbol: 'BTC', side: 'BUY', price: '42000', quantity: '2', timestamp: '2026-03-11T11:00:00.000Z', sequence: 2 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);
    expect(out.holdings[0].quantity).toBe('3');
    expect(out.holdings[0].averageEntryPrice).toBe('41333.33333333333333333333');
  });

  it('FIFO sell from first lot', () => {
    const trades = [
      { id: 'b1', symbol: 'BTC', side: 'BUY', price: '40000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 's1', symbol: 'BTC', side: 'SELL', price: '43000', quantity: '1', timestamp: '2026-03-11T11:00:00.000Z', sequence: 2 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);
    expect(out.realizedPnL.bySymbol.BTC).toBe('3000');
    expect(out.holdings.length).toBe(0);
  });

  it('sell across multiple lots', () => {
    const trades = [
      { id: 'b1', symbol: 'BTC', side: 'BUY', price: '40000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 'b2', symbol: 'BTC', side: 'BUY', price: '42000', quantity: '2', timestamp: '2026-03-11T10:30:00.000Z', sequence: 2 },
      { id: 's1', symbol: 'BTC', side: 'SELL', price: '43000', quantity: '2', timestamp: '2026-03-11T11:00:00.000Z', sequence: 3 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);
    expect(out.realizedPnL.bySymbol.BTC).toBe('4000');
    expect(out.holdings[0].openLots).toHaveLength(1);
    expect(out.holdings[0].openLots[0].quantity).toBe('1');
  });

  it('partial lot consumption keeps remainder', () => {
    const trades = [
      { id: 'b1', symbol: 'ETH', side: 'BUY', price: '1500', quantity: '5', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 's1', symbol: 'ETH', side: 'SELL', price: '1800', quantity: '2', timestamp: '2026-03-11T11:00:00.000Z', sequence: 2 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);
    expect(out.holdings[0].quantity).toBe('3');
    expect(out.realizedPnL.bySymbol.ETH).toBe('600');
  });

  it('full position close removes holding', () => {
    const trades = [
      { id: 'b1', symbol: 'ETH', side: 'BUY', price: '1500', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 's1', symbol: 'ETH', side: 'SELL', price: '1700', quantity: '1', timestamp: '2026-03-11T11:00:00.000Z', sequence: 2 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);
    expect(out.holdings.find((h) => h.symbol === 'ETH')).toBeUndefined();
  });

  it('oversell throws', () => {
    const trades = [
      { id: 's1', symbol: 'BTC', side: 'SELL', price: '43000', quantity: '1', timestamp: '2026-03-11T11:00:00.000Z', sequence: 1 },
    ];
    expect(() => computePortfolioAndPnL(trades, latestPrices)).toThrow(/exceeds/i);
  });

  it('same timestamp ordering uses sequence tie-breaker', () => {
    const trades = [
      { id: 'b2', symbol: 'BTC', side: 'BUY', price: '42000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 2 },
      { id: 'b1', symbol: 'BTC', side: 'BUY', price: '40000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 's1', symbol: 'BTC', side: 'SELL', price: '43000', quantity: '1', timestamp: '2026-03-11T11:00:00.000Z', sequence: 3 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);
    expect(out.realizedPnL.bySymbol.BTC).toBe('3000');
  });

  it('unknown latest price gives null latestPrice and zero unrealized', () => {
    const trades = [
      { id: 't1', symbol: 'SOL', side: 'BUY', price: '100', quantity: '2', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);
    expect(out.holdings[0].latestPrice).toBe(null);
    expect(out.unrealizedPnL.bySymbol.SOL).toBe('0');
  });


  it('handles decimal quantities and prices correctly', () => {
    const trades = [
      { id: 'b1', symbol: 'BTC', side: 'BUY', price: '40000.50', quantity: '0.75', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 's1', symbol: 'BTC', side: 'SELL', price: '41000.25', quantity: '0.25', timestamp: '2026-03-11T11:00:00.000Z', sequence: 2 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);

    expect(out.realizedPnL.bySymbol.BTC).toBe('249.9375');
    expect(out.holdings[0].quantity).toBe('0.5');
    expect(out.holdings[0].averageEntryPrice).toBe('40000.5');
  });

  it('keeps symbols isolated and aggregates totals correctly', () => {
    const trades = [
      { id: 'b1', symbol: 'BTC', side: 'BUY', price: '40000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 's1', symbol: 'BTC', side: 'SELL', price: '43000', quantity: '1', timestamp: '2026-03-11T11:00:00.000Z', sequence: 2 },
      { id: 'b2', symbol: 'ETH', side: 'BUY', price: '1500', quantity: '2', timestamp: '2026-03-11T12:00:00.000Z', sequence: 3 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);

    expect(out.realizedPnL.bySymbol.BTC).toBe('3000');
    expect(out.realizedPnL.total).toBe('3000');
    expect(out.unrealizedPnL.bySymbol.ETH).toBe('1000');
    expect(out.unrealizedPnL.total).toBe('1000');
    expect(out.holdings).toHaveLength(1);
    expect(out.holdings[0].symbol).toBe('ETH');
  });

  it('sorts by timestamp so backdated trades affect FIFO correctly', () => {
    const trades = [
      { id: 'b2', symbol: 'BTC', side: 'BUY', price: '42000', quantity: '1', timestamp: '2026-03-11T11:00:00.000Z', sequence: 2 },
      { id: 'b1', symbol: 'BTC', side: 'BUY', price: '40000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 's1', symbol: 'BTC', side: 'SELL', price: '43000', quantity: '1', timestamp: '2026-03-11T12:00:00.000Z', sequence: 3 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);

    expect(out.realizedPnL.bySymbol.BTC).toBe('3000');
    expect(out.holdings[0].quantity).toBe('1');
    expect(out.holdings[0].averageEntryPrice).toBe('42000');
  });

  it('sell exactly exhausting multiple lots removes all consumed lots', () => {
    const trades = [
      { id: 'b1', symbol: 'ETH', side: 'BUY', price: '1000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 'b2', symbol: 'ETH', side: 'BUY', price: '1200', quantity: '2', timestamp: '2026-03-11T10:30:00.000Z', sequence: 2 },
      { id: 's1', symbol: 'ETH', side: 'SELL', price: '1500', quantity: '3', timestamp: '2026-03-11T11:00:00.000Z', sequence: 3 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);

    expect(out.holdings.find((h) => h.symbol === 'ETH')).toBeUndefined();
    expect(out.realizedPnL.bySymbol.ETH).toBe('1100');
  });

  it('returns empty holdings and zero pnl for no trades', () => {
    const out = computePortfolioAndPnL([], latestPrices);

    expect(out.holdings).toEqual([]);
    expect(out.realizedPnL.total).toBe('0');
    expect(out.unrealizedPnL.total).toBe('0');
  });

  it('does not mutate input trades array', () => {
    const trades = [
      { id: 'b1', symbol: 'BTC', side: 'BUY', price: '40000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 's1', symbol: 'BTC', side: 'SELL', price: '43000', quantity: '1', timestamp: '2026-03-11T11:00:00.000Z', sequence: 2 },
    ];

    const original = JSON.parse(JSON.stringify(trades));
    computePortfolioAndPnL(trades, latestPrices);

    expect(trades).toEqual(original);
  });

  it('average entry after partial multi-lot sell uses only remaining open lots', () => {
    const trades = [
      { id: 'b1', symbol: 'BTC', side: 'BUY', price: '40000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 'b2', symbol: 'BTC', side: 'BUY', price: '42000', quantity: '2', timestamp: '2026-03-11T10:30:00.000Z', sequence: 2 },
      { id: 's1', symbol: 'BTC', side: 'SELL', price: '43000', quantity: '2', timestamp: '2026-03-11T11:00:00.000Z', sequence: 3 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);

    expect(out.holdings[0].quantity).toBe('1');
    expect(out.holdings[0].averageEntryPrice).toBe('42000');
    expect(out.holdings[0].costBasis).toBe('42000');
  });

  it('unrealized total aggregates multiple open symbols', () => {
    const trades = [
      { id: 'b1', symbol: 'BTC', side: 'BUY', price: '40000', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z', sequence: 1 },
      { id: 'b2', symbol: 'ETH', side: 'BUY', price: '1500', quantity: '2', timestamp: '2026-03-11T10:30:00.000Z', sequence: 2 },
    ];
    const out = computePortfolioAndPnL(trades, latestPrices);

    expect(out.unrealizedPnL.bySymbol.BTC).toBe('4000');
    expect(out.unrealizedPnL.bySymbol.ETH).toBe('1000');
    expect(out.unrealizedPnL.total).toBe('5000');
  });


});

describe('tradeStore duplicate behavior', () => {
  beforeEach(() => tradeStore.clear());

  it('existsById supports duplicate rejection checks', () => {
    tradeStore.addTrade({ id: 'dup1', symbol: 'BTC', side: 'BUY', price: '1', quantity: '1', timestamp: '2026-03-11T10:00:00.000Z' });
    expect(tradeStore.existsById('dup1')).toBe(true);
    expect(tradeStore.existsById('dup2')).toBe(false);
  });
});
