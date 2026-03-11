# Portfolio & PnL Tracker (Node.js)

Small backend service for a take-home assignment.

## Overview

Implements:

1. Add trade (`POST /trades`)
2. Get portfolio (`GET /portfolio`)
3. Get PnL (`GET /pnl`)

The service is single-user, in-memory only, and focused on financial correctness.

## Why FIFO

FIFO is a common and deterministic lot-matching method for cost-basis/PnL tracking. This implementation strictly applies FIFO for every SELL.

## Precision

All financial calculations use `bignumber.js`.

- `price` and `quantity` are accepted as **strings**.
- No JS float/number arithmetic is used for financial math.

## Assumptions

- Single user only
- No persistence; in-memory store only
- No short selling (oversell rejected)
- FIFO lot matching
- Average entry price computed from **open lots only**
- Latest prices are hardcoded (`BTC`, `ETH`)
- `price` and `quantity` passed as strings for precision safety

## Note on assignment example

If the assignment sample PnL differs from strict FIFO, this implementation still follows FIFO consistently.

## Setup

```bash
npm install
```

## Run locally

```bash
npm start
```

Server runs on `http://localhost:3000`.

## Run tests

```bash
npm test
```

## API usage

### 1) Add trade

```bash
curl -X POST http://localhost:3000/trades   -H "Content-Type: application/json"   -d '{
    "id": "t1",
    "symbol": "BTC",
    "side": "BUY",
    "price": "40000",
    "quantity": "1",
    "timestamp": "2026-03-11T10:00:00.000Z"
  }'
```

### 2) Get portfolio

```bash
curl http://localhost:3000/portfolio
```

### 3) Get PnL

```bash
curl http://localhost:3000/pnl
```

## Response notes`

- Portfolio excludes zero-quantity positions.
- Unknown latest price returns:
  - `latestPrice: null`
  - symbol unrealized PnL as `"0"`.

