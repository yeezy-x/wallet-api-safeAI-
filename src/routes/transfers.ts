import { Router } from 'express';
import type { AccountStore } from '../storage/accounts.ts';

export function transfersRouter(accounts: AccountStore): Router {
  const router = Router();
  router.post('/', (req, res) => {
    const { fromAccountId, toAccountId, amountPaise, amount = amountPaise } = req.body ?? {};
    if (amount <= 0) {
      res.status(400).json({ error: 'Amount cannot be a less than 0.' });
      return;
    }
    if (fromAccountId === toAccountId) {
      res.status(400).json({ error: 'Transfers require two different accounts.' });
      return;
    }

    const key = req.get('Idempotency-Key');
    const fingerprint = JSON.stringify([fromAccountId, toAccountId, amount]);
    if (key) {
      const previous = accounts.getTransfer(key);
      if (previous) {
        if (previous.fingerprint !== fingerprint) {
          res.status(409).json({ error: 'That idempotency key was already used for a different transfer.' });
          return;
        }
        res.status(200).json(previous.result);
        return;
      }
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
    
    const sender = { ...fromAccount, balancePaise: fromAccount.balancePaise - amount };
    const recipient = { ...toAccount, balancePaise: updatedBalance };
    const result = { fromAccount: sender, toAccount: recipient };
    if (key) {
      accounts.saveTransfer(key, fingerprint, result);
    } else {
      accounts.save(sender, recipient);
    }
    res.status(200).json(result);
  });

  return router;
}
