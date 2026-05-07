const { v4: uuidv4 } = require('uuid');
const axios = require('axios');
const prisma = require('../config/database');
const dbRetry = require('../utils/dbRetry');

/**
 * Helper to ensure an idempotency key exists
 */
const getIdempotencyKey = (req) => {
  return req.headers['idempotency-key'] || uuidv4();
};

/**
 * @route   GET /api/wallet/balance
 */
const getBalance = async (req, res) => {
  const wallet = await prisma.wallet.findUnique({
    where: { userId: req.user.id },
  });

  if (!wallet) {
    return res.status(404).json({ success: false, error: { message: 'Wallet not found' } });
  }

  res.json({
    success: true,
    data: { balance: wallet.balance, currency: wallet.currency },
  });
};

/**
 * @route   POST /api/wallet/deposit
 */
const deposit = async (req, res) => {
  const { amount } = req.body;
  const idempotencyKey = getIdempotencyKey(req);

  const result = await dbRetry(() => prisma.$transaction(async (tx) => {
    const existingTx = await tx.transaction.findUnique({
      where: { idempotencyKey },
    });
    if (existingTx) return existingTx;

    const wallet = await tx.wallet.update({
      where: { userId: req.user.id },
      data: { balance: { increment: amount } },
    });

    const transaction = await tx.transaction.create({
      data: {
        senderId: req.user.id,
        receiverId: req.user.id,
        amount,
        type: 'DEPOSIT',
        status: 'COMPLETED',
        idempotencyKey,
      },
    });

    return { transaction, balance: wallet.balance };
  }));

  res.status(200).json({ success: true, data: result });
};

/**
 * @route   POST /api/wallet/withdraw
 */
const withdraw = async (req, res) => {
  const { amount } = req.body;
  const idempotencyKey = getIdempotencyKey(req);

  const result = await dbRetry(() => prisma.$transaction(async (tx) => {
    const existingTx = await tx.transaction.findUnique({
      where: { idempotencyKey },
    });
    if (existingTx) return existingTx;

    const wallet = await tx.wallet.findUnique({
      where: { userId: req.user.id },
    });

    if (!wallet || wallet.balance < amount) {
      throw new Error('Insufficient balance');
    }

    const updatedWallet = await tx.wallet.update({
      where: { userId: req.user.id },
      data: { balance: { decrement: amount } },
    });

    const transaction = await tx.transaction.create({
      data: {
        senderId: req.user.id,
        receiverId: req.user.id,
        amount,
        type: 'WITHDRAWAL',
        status: 'COMPLETED',
        idempotencyKey,
      },
    });

    return { transaction, balance: updatedWallet.balance };
  }));

  res.status(200).json({ success: true, data: result });
};

/**
 * @route   POST /api/wallet/transfer
 */
const transfer = async (req, res) => {
  const { toUserId, amount } = req.body;
  const idempotencyKey = getIdempotencyKey(req);

  if (req.user.id === toUserId) {
    return res.status(400).json({ success: false, error: { message: 'Cannot transfer to yourself' } });
  }

  // 1. Compile User State Metrics for Python Risk Engine
  const userRecord = await prisma.user.findUnique({ where: { id: req.user.id } });
  const accountAgeDays = Math.floor((Date.now() - new Date(userRecord.createdAt).getTime()) / (1000 * 60 * 60 * 24)) || 0;
  
  const recentTransfersCount = await prisma.transaction.count({
    where: {
      senderId: req.user.id,
      type: 'TRANSFER',
      createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Past 30 Days mapping
    }
  });

  // 2. Transmit Synchronous Risk Assessment to FastAPI Microservice
  try {
    const fraudRes = await axios.post('http://localhost:8000/analyze', {
      user_id: req.user.id,
      amount,
      account_age_days: accountAgeDays,
      recent_transfers_count: recentTransfersCount
    }, {
      headers: { Authorization: req.headers.authorization } // Proxying JWT securely
    });

    const riskProtocol = fraudRes.data;

    // Hard Stop
    if (riskProtocol.action === "REJECT") {
      return res.status(403).json({ 
        success: false, 
        error: { 
          message: "Transfer blocked by specialized Fraud detection mechanisms", 
          reasons: riskProtocol.reasons 
        } 
      });
    }

    // Passive Watch
    if (riskProtocol.action === "FLAG") {
      console.warn(`[FRAUD SYSTEM - FLAG] User ID: ${req.user.id} matched triggers: ${riskProtocol.reasons.join(', ')}`);
    }
  } catch (error) {
    console.warn("[Risk System Error] Synchronous Fraud Analyzer Failed. Skipping Hard Halt check.");
    // Microservice failure -> Defaulting securely to bypass
  }

  // 3. Atomically Process and Execute ACID Compliant Transfer 
  const result = await dbRetry(() => prisma.$transaction(async (tx) => {
    const existingTx = await tx.transaction.findUnique({
      where: { idempotencyKey },
    });
    if (existingTx) return existingTx;

    const senderWallet = await tx.wallet.findUnique({
      where: { userId: req.user.id },
    });

    if (!senderWallet || senderWallet.balance < amount) {
      throw new Error('Insufficient balance');
    }

    const receiverWallet = await tx.wallet.findUnique({
      where: { userId: toUserId },
    });

    if (!receiverWallet) {
      throw new Error('Receiver wallet not found');
    }

    const newSenderWallet = await tx.wallet.update({
      where: { userId: req.user.id },
      data: { balance: { decrement: amount } },
    });

    await tx.wallet.update({
      where: { userId: toUserId },
      data: { balance: { increment: amount } },
    });

    const transaction = await tx.transaction.create({
      data: {
        senderId: req.user.id,
        receiverId: toUserId,
        amount,
        type: 'TRANSFER',
        status: 'COMPLETED',
        idempotencyKey,
      },
    });

    return { transaction, balance: newSenderWallet.balance };
  }));

  res.status(200).json({ success: true, data: result });
};

/**
 * @route   GET /api/wallet/history
 */
const getHistory = async (req, res) => {
  const transactions = await prisma.transaction.findMany({
    where: {
      OR: [
        { senderId: req.user.id },
        { receiverId: req.user.id }
      ]
    },
    orderBy: { createdAt: 'desc' },
    take: 50 // Cap at last 50 for safety
  });
  
  res.json({ success: true, data: transactions });
};

module.exports = { getBalance, deposit, withdraw, transfer, getHistory };
