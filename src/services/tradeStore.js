const trades = [];
let sequence = 0;

function addTrade(trade) {
  sequence += 1;
  const stored = { ...trade, sequence };
  trades.push(stored);
  return stored;
}

function getAllTrades() {
  return [...trades];
}

function existsById(id) {
  return trades.some((t) => t.id === id);
}

function clear() {
  trades.length = 0;
  sequence = 0;
}

module.exports = {
  addTrade,
  getAllTrades,
  existsById,
  clear,
};
