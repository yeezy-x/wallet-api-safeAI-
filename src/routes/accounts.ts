import { Router } from 'express';
import type { AccountStore } from '../storage/accounts.ts';

function parseAccountId(value: string): number | undefined {
  return Number(value)
}

export function accountsRouter(accounts: AccountStore): Router {
  const router = Router();

  router.post('/', (req, res) => {
    const { id, name, ammount } = req.body ?? {};
    if (!Number.isSafeInteger(id) || id <= 0 || typeof name !== 'string' || name.trim() === '' || !Number.isSafeInteger(ammount) || ammount < 0) {
      res.status(400).json({error: 'Invalid details.'});
      return;
    }
    const account = accounts.create({ id, name: name.trim(), balancePaise: ammount });
    if (!account) {
      res.status(409).json({ error: 'Account ID already exists.' });
      return;
    }
    res.status(201).json(account);
  });


  router.post('/:id/deposits', (req, res) => {
    const id = parseAccountId(req.params.id);
    if (id === undefined) {
      res.status(400).json({ error: 'Account ID must be a integer.' });
      return;
    }
    const amount = req.body?.amountPaise;
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      res.status(400).json({ error: 'amount must be greater than 0' });
      return;
    }
    const account = accounts.get(id);
    if (!account) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const updatedBalance = account.balancePaise + amount;
    if (!Number.isSafeInteger(updatedBalance)) {
      res.status(409).json({ error: 'Deposit would exceed the maximum balance.' });
      return;
    }
    const updatedAccount = { ...account, balancePaise: updatedBalance };
    accounts.save(updatedAccount);
    res.status(200).json(updatedAccount);
  });

  router.get('/:id/balance', (req, res) => {
    const id = parseAccountId(req.params.id);
    if (id === undefined) {
      res.status(400).json({ error: 'Account ID must be a integer.' });
      return;
    }
    const account = accounts.get(id);
    if (!account) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.status(200).json(account);
  });
  return router;
}
