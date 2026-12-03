import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { createApp } from '../src/app.ts';
import { AccountStore } from '../src/storage/accounts.ts';

async function startWallet(t: TestContext, accounts = new AccountStore(), seed = true) {
  const server = createApp(accounts).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const close = () => new Promise<void>((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
  t.after(() => server.listening ? close() : undefined);

  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const base = 'http://127.0.0.1:' + address.port + '/api';

  const post = (path: string, body?: object) => fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (seed) {
    for (const id of [1, 2]) {
      const response = await post('/accounts', { id, name: 'Account ' + id, ammount: 0 });
      assert.equal(response.status, 201);
      await response.json();
    }
    const deposit = await post('/accounts/1/deposits', { amountPaise: 500 });
    assert.equal(deposit.status, 200);
    await deposit.json();
  }

  return {
    close,
    post,
    transfer: (amountPaise: number) => post('/transfers', {
      fromAccountId: 1,
      toAccountId: 2,
      amountPaise
    }),
    async balance(id: number) {
      const response = await fetch(base + '/accounts/' + id + '/balance');
      assert.equal(response.status, 200);
      return (await response.json()).balancePaise;
    }
  };
}

test('a transfer debits the sender and credits the recipient', async t => {
  const wallet = await startWallet(t);
  const response = await wallet.transfer(250);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    fromAccount: { id: 1, name: 'Account 1', balancePaise: 250 },
    toAccount: { id: 2, name: 'Account 2', balancePaise: 250 }
  });
  assert.equal(await wallet.balance(1), 250);
  assert.equal(await wallet.balance(2), 250);
});

test('an insufficient-funds transfer leaves both balances unchanged', async t => {
  const wallet = await startWallet(t);
  const response = await wallet.transfer(501);

  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), { error: 'Insufficient funds.' });
  assert.equal(await wallet.balance(1), 500);
  assert.equal(await wallet.balance(2), 0);
});

test('account creation accepts an explicit ID, name, and starting balance', async t => {
  const wallet = await startWallet(t);
  const body = { id: 3, name: 'Asha', ammount: 500 };
  const created = await wallet.post('/accounts', body);

  assert.equal(created.status, 201);
  assert.deepEqual(await created.json(), { id: 3, name: 'Asha', balancePaise: 500 });
  assert.equal((await wallet.post('/accounts', { ...body, ammount: 900 })).status, 409);
  assert.equal((await wallet.post('/accounts', { ...body, id: 4, ammount: -1 })).status, 400);
  assert.equal(await wallet.balance(3), 500);

  assert.equal((await wallet.post('/accounts')).status, 400);
});

test('a fresh wallet reloads accounts and balances from the JSON file', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'wallet-persistence-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const filename = join(directory, 'accounts.json');
  const wallet = await startWallet(t, new AccountStore(filename));
  const transfer = await wallet.transfer(125);
  assert.equal(transfer.status, 200);
  await transfer.json();
  await wallet.close();

  const reloadedWallet = await startWallet(t, new AccountStore(filename), false);
  assert.equal(await reloadedWallet.balance(1), 375);
  assert.equal(await reloadedWallet.balance(2), 125);
});
