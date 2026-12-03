import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { renameSync } from 'node:fs';

type Account = {
  id: number;
  name?: string;
  balancePaise: number;
}

type TransferResult = {
  fromAccount: Account;
  toAccount: Account;
};

type SavedTransfer = {
  fingerprint: string;
  result: TransferResult;
};

type WalletData = {
  accounts: Account[];
  transfers: [string, SavedTransfer][];
};

export class AccountStore {
  private readonly accounts = new Map<number, Account>();
  private readonly transfers=new Map<string, SavedTransfer>();

  private readonly filename?: string;
  private nextId = 1;

  constructor(filename?: string) {
    this.filename = filename;
    if (!filename) return;
    let json: string;
    try {
      json = readFileSync(filename, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
      throw error;
    }
    const data: Account[] | WalletData = JSON.parse(json);
    const savedAccounts = Array.isArray(data) ? data : data.accounts;
    for (const account of savedAccounts) {
      this.accounts.set(account.id, account);
    }
    if (!Array.isArray(data)) {
      for (const [key, transfer] of data.transfers) {
        this.transfers.set(key, transfer);
      }
    }
  }

  create(account?: Account): Account | undefined {
    if (!account) {
      while (this.accounts.has(this.nextId)) {
        this.nextId++;
      }
      account = { id: this.nextId, balancePaise: 0 };
    }
    if (this.accounts.has(account.id)) {
      return undefined;
    }
    this.save(account);
    return account;
  }

  get(id: number): Account | undefined {
    return this.accounts.get(id);
  }

  getTransfer(key: string): SavedTransfer | undefined {
    return this.transfers.get(key);
  }

  save(...updatedAccounts: Account[]): void {
    this.commit(updatedAccounts);
  }

  saveTransfer(key: string, fingerprint: string, result: TransferResult): void {
    this.commit(
      [result.fromAccount, result.toAccount],
      [key, { fingerprint, result }]
    );
  }

  private commit(updatedAccounts: Account[],savedTransfer?: [string, SavedTransfer]): void {
    const accounts = new Map(this.accounts);
    const transfers = new Map(this.transfers);

    for (const account of updatedAccounts) {
      accounts.set(account.id, account);
    }

    if (savedTransfer) {
      const [key, transfer] = savedTransfer;
      transfers.set(key, transfer);
    }

    if (this.filename) {
      const data: WalletData = {
        accounts: [...accounts.values()],
        transfers: [...transfers]
      };

      const tempFile = `${this.filename}.${randomUUID()}.tmp`;
      writeFileSync(tempFile, JSON.stringify(data, null, 2));
      renameSync(tempFile, this.filename);
    }

    for (const account of updatedAccounts) {
      this.accounts.set(account.id, account);
    }

    if (savedTransfer) {
      const [key, transfer] = savedTransfer;
      this.transfers.set(key, transfer);
    }
  }
}
