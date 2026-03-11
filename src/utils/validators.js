const { bn } = require('./bigNumber');

function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString() === value;
}

function isPositiveNumericString(value) {
  if (typeof value !== 'string' || value.trim() === '') return false;
  try {
    return bn(value).gt(0);
  } catch {
    return false;
  }
}

function validateTradePayload(body) {
  const errors = [];

  if (!body.id || typeof body.id !== 'string') errors.push('id is required');
  if (!body.symbol || typeof body.symbol !== 'string') errors.push('symbol is required');
  if (!['BUY', 'SELL'].includes(body.side)) errors.push('side must be BUY or SELL');
  if (!isPositiveNumericString(body.price)) errors.push('price must be > 0');
  if (!isPositiveNumericString(body.quantity)) errors.push('quantity must be > 0');
  if (!isValidIsoDate(body.timestamp)) errors.push('timestamp must be valid ISO date');

  return errors;
}

module.exports = { validateTradePayload };
