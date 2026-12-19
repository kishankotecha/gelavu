import { BadRequestException, Injectable, OnModuleInit } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import {
  WalletTransaction,
  WalletTxType,
} from '../../database/entities/wallet-transaction.entity';

@Injectable()
export class WalletService implements OnModuleInit {
  private tableReady = false;

  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit() {
    await this.ensureTableExists();
  }

  async ensureTableExists() {
    if (this.tableReady) return;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type varchar(30) NOT NULL,
        amount numeric(10, 2) NOT NULL,
        description varchar(255) NOT NULL,
        reference_id varchar(100) NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_wallet_tx_user_id ON wallet_transactions(user_id);
      CREATE INDEX IF NOT EXISTS idx_wallet_tx_type ON wallet_transactions(type);
    `);
    this.tableReady = true;
  }

  private isCredit(type: WalletTxType): boolean {
    return (
      type === WalletTxType.REFUND_CREDIT || type === WalletTxType.BOSS_CREDIT
    );
  }

  private async lockUserWallet(manager: EntityManager, userId: string) {
    await manager.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [userId]);
  }

  private computeSummary(txs: WalletTransaction[]) {
    let balance = 0;
    let totalCredited = 0;
    let totalSpent = 0;
    for (const tx of txs) {
      const amt = Number(tx.amount || 0);
      if (this.isCredit(tx.type)) {
        balance += amt;
        totalCredited += amt;
      } else {
        balance -= amt;
        totalSpent += amt;
      }
    }
    return {
      balance: Math.max(0, Number(balance.toFixed(2))),
      totalCredited: Number(totalCredited.toFixed(2)),
      totalSpent: Number(totalSpent.toFixed(2)),
    };
  }

  async getMyWallet(userId: string) {
    await this.ensureTableExists();
    const repo = this.dataSource.getRepository(WalletTransaction);
    const txs = await repo.find({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
      take: 100,
    });

    const summary = this.computeSummary(txs);

    return {
      ...summary,
      transactions: txs.slice(0, 40).map((t) => ({
        id: t.id,
        type: t.type,
        amount: Number(t.amount),
        description: t.description,
        referenceId: t.reference_id,
        createdAt: t.created_at,
      })),
    };
  }

  async creditWallet(
    userId: string,
    amount: number,
    type: WalletTxType.REFUND_CREDIT | WalletTxType.BOSS_CREDIT,
    description: string,
    referenceId?: string,
  ) {
    await this.ensureTableExists();
    const cleanAmt = Number(amount);
    if (!Number.isFinite(cleanAmt) || cleanAmt <= 0 || cleanAmt > 200_000) {
      throw new BadRequestException('Credit amount must be between ₹1 and ₹2,00,000.');
    }

    return this.dataSource.transaction(async (manager) => {
      await this.lockUserWallet(manager, userId);
      const repo = manager.getRepository(WalletTransaction);

      if (referenceId) {
        const existing = await repo.findOne({
          where: { user_id: userId, reference_id: referenceId, type },
        });
        if (existing) {
          const txs = await repo.find({ where: { user_id: userId } });
          return {
            credited: true,
            duplicate: true,
            transactionId: existing.id,
            balance: this.computeSummary(txs).balance,
          };
        }
      }

      const saved = await repo.save(
        repo.create({
          user_id: userId,
          type,
          amount: cleanAmt,
          description: description.trim() || 'Gelavu Wallet Credit',
          reference_id: referenceId ?? null,
        }),
      );
      const txs = await repo.find({ where: { user_id: userId } });
      return {
        credited: true,
        transactionId: saved.id,
        balance: this.computeSummary(txs).balance,
      };
    });
  }

  async debitWallet(
    userId: string,
    amount: number,
    type: WalletTxType.ENTRY_DEBIT | WalletTxType.BOSS_DEBIT,
    description: string,
    referenceId?: string,
  ) {
    await this.ensureTableExists();
    const cleanAmt = Number(amount);
    if (!Number.isFinite(cleanAmt) || cleanAmt <= 0 || cleanAmt > 200_000) {
      throw new BadRequestException('Debit amount must be between ₹1 and ₹2,00,000.');
    }

    return this.dataSource.transaction(async (manager) => {
      await this.lockUserWallet(manager, userId);
      const repo = manager.getRepository(WalletTransaction);

      if (referenceId) {
        const existing = await repo.findOne({
          where: { user_id: userId, reference_id: referenceId, type },
        });
        if (existing) {
          const txs = await repo.find({ where: { user_id: userId } });
          return {
            debited: true,
            duplicate: true,
            transactionId: existing.id,
            balance: this.computeSummary(txs).balance,
          };
        }
      }

      const allTxs = await repo.find({ where: { user_id: userId } });
      const current = this.computeSummary(allTxs);
      if (current.balance < cleanAmt) {
        throw new BadRequestException(
          `Insufficient Gelavu Wallet balance (₹${current.balance} available, ₹${cleanAmt} required).`,
        );
      }

      const saved = await repo.save(
        repo.create({
          user_id: userId,
          type,
          amount: cleanAmt,
          description: description.trim() || 'Tournament Entry via Gelavu Wallet',
          reference_id: referenceId ?? null,
        }),
      );
      return {
        debited: true,
        transactionId: saved.id,
        balance: Math.max(0, Number((current.balance - cleanAmt).toFixed(2))),
      };
    });
  }

  async getBossWalletOverview() {
    await this.ensureTableExists();
    const repo = this.dataSource.getRepository(WalletTransaction);
    const all = await repo.find({
      relations: { user: true },
      order: { created_at: 'DESC' },
      take: 200,
    });

    const userMap = new Map<
      string,
      {
        userId: string;
        name: string;
        email: string;
        balance: number;
        credited: number;
        spent: number;
      }
    >();

    let totalFloat = 0;
    let totalRefundedToWallets = 0;
    let totalSpentViaWallets = 0;

    for (const tx of all) {
      const amt = Number(tx.amount || 0);
      let row = userMap.get(tx.user_id);
      if (!row) {
        row = {
          userId: tx.user_id,
          name: tx.user?.name || 'Athlete',
          email: tx.user?.email || '',
          balance: 0,
          credited: 0,
          spent: 0,
        };
        userMap.set(tx.user_id, row);
      }

      if (this.isCredit(tx.type)) {
        row.balance += amt;
        row.credited += amt;
        totalFloat += amt;
        if (tx.type === WalletTxType.REFUND_CREDIT) {
          totalRefundedToWallets += amt;
        }
      } else {
        row.balance -= amt;
        row.spent += amt;
        totalFloat -= amt;
        if (tx.type === WalletTxType.ENTRY_DEBIT) {
          totalSpentViaWallets += amt;
        }
      }
    }

    const recentTransactions = all.slice(0, 25).map((t) => ({
      id: t.id,
      userId: t.user_id,
      userName: t.user?.name || 'Athlete',
      type: t.type,
      amount: Number(t.amount),
      description: t.description,
      referenceId: t.reference_id,
      createdAt: t.created_at,
    }));

    return {
      summary: {
        totalFloat: Math.max(0, Number(totalFloat.toFixed(2))),
        totalRefundedToWallets: Number(totalRefundedToWallets.toFixed(2)),
        totalSpentViaWallets: Number(totalSpentViaWallets.toFixed(2)),
        activeWallets: userMap.size,
      },
      wallets: Array.from(userMap.values())
        .map((w) => ({ ...w, balance: Math.max(0, Number(w.balance.toFixed(2))) }))
        .sort((a, b) => b.balance - a.balance),
      recentTransactions,
    };
  }
}
