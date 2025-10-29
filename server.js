/**
 * Simple demo backend for MOBAYUREN
 * - Node.js + Express
 * - Mock FPX and VIP-Reseller integration (replace with real providers)
 * 
 * Usage:
 * 1) npm install
 * 2) node server.js
 */
const express = require('express');
const bodyParser = require('body-parser');
const crypto = require('crypto');
const cors = require('cors');

const app = express();
app.use(bodyParser.json());
app.use(cors());

// In-memory store for demo. Use real DB in production.
const ORDERS = {};

const FPX_VERIFY_SECRET = process.env.FPX_VERIFY_SECRET || 'fpxtestsecret';
const VIP_KEY = process.env.VIP_KEY || 'vipkey123';

app.post('/api/create-order', (req, res) => {
  const { playerId, zone, packageCode, qty, currency } = req.body;
  if (!playerId) return res.status(400).json({ message: 'Missing playerId' });
  const orderId = Date.now().toString();
  // NOTE: In production, calculate amount from packageCode and currency
  const amount = 10000;
  ORDERS[orderId] = { orderId, playerId, zone, packageCode, qty, currency, status: 'pending', amount };

  // Mock payment URL (in prod call FPX API to create session)
  const payUrl = `https://sandbox-fpx.example/pay?orderId=${orderId}`;
  ORDERS[orderId].payUrl = payUrl;

  res.json({ orderId, payUrl, amount });
});

app.get('/api/order-status', (req, res) => {
  const { orderId } = req.query;
  const order = ORDERS[orderId];
  if (!order) return res.status(404).json({ message: 'Order not found' });
  res.json({ status: order.status, detail: order.detail || null });
});

// FPX webhook simulation endpoint
app.post('/api/webhook/fpx', (req, res) => {
  // In real provider: verify signature from headers
  const { orderId, status } = req.body;
  if (ORDERS[orderId]) {
    ORDERS[orderId].status = status === 'SUCCESS' ? 'paid' : 'failed';
  }
  res.json({ ok: true });
});

app.post('/api/trigger-topup', async (req, res) => {
  const { orderId } = req.body;
  const order = ORDERS[orderId];
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (order.status !== 'paid') return res.status(400).json({ message: 'Order not paid yet' });

  // Mock call to VIP-Reseller / Digiflazz
  try {
    const jr = { status: 'DELIVERED', provider_trx_id: 'TRX12345' };
    if (jr.status === 'DELIVERED') {
      order.status = 'delivered';
      order.detail = jr;
      return res.json({ status: 'delivered', detail: jr });
    }
    order.status = 'processing';
    order.detail = jr;
    res.json({ status: order.status, detail: jr });
  } catch (err) {
    order.status = 'failed';
    order.detail = { error: err.message };
    res.status(500).json({ message: 'Topup failed', error: err.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`MOBAYUREN backend listening on ${PORT}`));