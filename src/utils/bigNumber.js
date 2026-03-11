const BigNumber = require('bignumber.js');

BigNumber.config({ DECIMAL_PLACES: 20, ROUNDING_MODE: BigNumber.ROUND_HALF_UP });

function bn(value) {
  return new BigNumber(value);
}

function toString(value) {
  return bn(value).toFixed();
}

module.exports = { BigNumber, bn, toString };
