/**
 * prisma/seed.js — Demo seed data for PayCore
 *
 * Creates 2 pre-funded demo accounts (age backdated 30 days)
 * so you can test transfers and fraud detection immediately.
 *
 * Run with:  node prisma/seed.js
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const DEMO_ACCOUNTS = [
  { email: 'alice@paycore.demo', password: 'demo1234', balance: 1000.00, name: 'Alice' },
  { email: 'bob@paycore.demo',   password: 'demo1234', balance: 1000.00, name: 'Bob'   },
];

async function main() {
  console.log('\n🌱  Seeding PayCore demo accounts...\n');

  for (const account of DEMO_ACCOUNTS) {
    const existing = await prisma.user.findUnique({
      where: { email: account.email },
      include: { wallet: true },
    });

    if (existing) {
      // Reset balance and backdate createdAt so fraud age-check passes
      await prisma.wallet.update({
        where: { userId: existing.id },
        data: { balance: account.balance },
      });
      await prisma.$executeRaw`
        UPDATE users SET created_at = NOW() - INTERVAL '30 days' WHERE id = ${existing.id}
      `;
      console.log(`  ✅  ${account.name} (${account.email}) — balance reset to $${account.balance}, age backdated 30 days`);
      console.log(`      Account ID: ${existing.id}\n`);
      continue;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(account.password, salt);

    const user = await prisma.user.create({
      data: {
        email: account.email,
        passwordHash,
        wallet: {
          create: { balance: account.balance, currency: 'USD' },
        },
      },
      include: { wallet: true },
    });

    // Record as a seed deposit in transaction history
    await prisma.transaction.create({
      data: {
        senderId:       user.id,
        receiverId:     user.id,
        amount:         account.balance,
        type:           'DEPOSIT',
        status:         'COMPLETED',
        idempotencyKey: `seed-deposit-${user.id}`,
      },
    });

    // Backdate createdAt so fraud age-check passes immediately
    await prisma.$executeRaw`
      UPDATE users SET created_at = NOW() - INTERVAL '30 days' WHERE id = ${user.id}
    `;

    console.log(`  ✅  Created: ${account.name} (${account.email})`);
    console.log(`      Account ID: ${user.id}`);
    console.log(`      Balance: $${account.balance} | Age: backdated 30 days\n`);
  }

  console.log('─────────────────────────────────────────');
  console.log('  Demo Credentials (both accounts):');
  console.log('  Password: demo1234');
  console.log('─────────────────────────────────────────\n');
}

main()
  .catch((e) => { console.error('❌ Seed failed:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
