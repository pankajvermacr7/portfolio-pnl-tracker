const express = require('express');

const tradesRoutes = require('./routes/trades.routes');
const portfolioRoutes = require('./routes/portfolio.routes');
const pnlRoutes = require('./routes/pnl.routes');

const app = express();
app.use(express.json());

app.use('/trades', tradesRoutes);
app.use('/portfolio', portfolioRoutes);
app.use('/pnl', pnlRoutes);

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

module.exports = app;
