import { readFileSync, writeFileSync } from 'node:fs';

type Account = {
  id: number;
  name?: string;
  balancePaise: number;
}

export class AccountStore {
  private readonly accounts = new Map<number, Account>();
  private readonly filename?: string;
  private nextId = 1;

  constructor(filename?: string) {
    this.filename = filename;
    if (!filename) return;
    let json: string;
    try {
      json = readFileSync(filename, 'utf8');
    } catch (error) {
      console.log(error)
      throw error;
    }
    const savedAccounts: Account[] = JSON.parse(json);
    for (const account of savedAccounts) {
      this.accounts.set(account.id, account);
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

  save(...updatedAccounts: Account[]): void {
    for (const account of updatedAccounts) {
      this.accounts.set(account.id, account);
    }
    if(this.filename){
      const accounts=Array.from(this.accounts.values())
      const json=JSON.stringify(accounts)
      writeFileSync(this.filename,json)
    }
  }
}
