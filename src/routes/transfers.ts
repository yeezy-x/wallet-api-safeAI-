import { Router } from 'express';
import type { AccountStore } from '../storage/accounts.ts';

export function transfersRouter(accounts: AccountStore): Router {
  const router = Router();
  router.post('/', (req, res) => {
    const { fromAccountId, toAccountId, amountPaise, amount = amountPaise } = req.body ?? {};
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      res.status(400).json({ error: 'Amount must be a positive safe integer.' });
      return;
    }
    if (fromAccountId === toAccountId) {
      res.status(400).json({ error: 'Transfers require two different accounts.' });
      return;
    }
    const fromAccount = accounts.get(fromAccountId);
    const toAccount = accounts.get(toAccountId);
    if (!fromAccount || !toAccount) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    if (fromAccount.balancePaise < amount) {
      res.status(409).json({ error: 'Insufficient funds.' });
      return;
    }
    const updatedBalance = toAccount.balancePaise + amount;
    if (!Number.isSafeInteger(updatedBalance)) {
      res.status(409).json({ error: 'Transfer would exceed the maximum balance.' });
      return;
    }
    const sender = { ...fromAccount, balancePaise: fromAccount.balancePaise - amount };
    const recipient = { ...toAccount, balancePaise: updatedBalance };
    accounts.save(sender, recipient);
    res.status(200).json({ fromAccount: sender, toAccount: recipient });
  });

  return router;
}
