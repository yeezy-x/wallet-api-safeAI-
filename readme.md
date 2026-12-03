# TypeScript and Express Wallet API

A small wallet service for creating accounts, depositing paise, transferring between accounts, and reading balances. It keeps accounts in a TypeScript `Map` and saves changes to a local JSON file.

## Run locally

Requires Node.js 24 or newer. Run these commands from the project root:

```sh
npm ci
npm run dev
```

The API listens at `http://localhost:3000`. Use `npm run typecheck` to check TypeScript, or run `npm run build` followed by `npm start` to run the compiled server.

## Endpoints

| Method and path | JSON body | Success response |
| --- | --- | --- |
| `GET /health` | — | `200` with `{ "status": "ok" }` |
| `POST /api/accounts` | `{ "id": 1, "name": "Asha", "ammount": 0 }` | `201` with the account |
| `POST /api/accounts/:id/deposits` | `{ "amountPaise": 500 }` | `200` with the updated account |
| `GET /api/accounts/:id/balance` | — | `200` with the account |
| `POST /api/transfers` | `{ "fromAccountId": 1, "toAccountId": 2, "amountPaise": 250 }` | `200` with `fromAccount` and `toAccount` |

Account responses include `id`, `name`, and `balancePaise`. Use a positive integer account ID, a nonempty name, and a nonnegative integer starting balance in the `ammount` field. Send deposit and transfer amounts as positive integers in paise. The transfer endpoint also accepts `amount` as an alias for `amountPaise`.

Errors use `{ "error": "message" }`. Missing accounts return `404`. Duplicate account IDs, insufficient funds, and conflicting idempotency keys return `409`. A transfer to the same account returns `400`.

## Try a transfer

These examples use accounts 1 and 2. Pick unused IDs if those accounts already exist.

```sh
curl -X POST http://localhost:3000/api/accounts \
  -H 'Content-Type: application/json' \
  -d '{"id":1,"name":"Asha","ammount":0}'

curl -X POST http://localhost:3000/api/accounts \
  -H 'Content-Type: application/json' \
  -d '{"id":2,"name":"Ravi","ammount":0}'

curl -X POST http://localhost:3000/api/accounts/1/deposits \
  -H 'Content-Type: application/json' \
  -d '{"amountPaise":500}'

curl -X POST http://localhost:3000/api/transfers \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: example-transfer-001' \
  -d '{"fromAccountId":1,"toAccountId":2,"amountPaise":250}'

curl http://localhost:3000/api/accounts/1/balance
curl http://localhost:3000/api/accounts/2/balance
```

The transfer accepts an optional `Idempotency-Key` header. Retrying a successful transfer with the same key and details returns the original response without applying the transfer again, including after a restart. Use a new key for each new transfer.

## Storage and concurrency

The server loads `data.json` from the working directory. If the file is missing, the wallet starts empty and creates it on the first successful write. The file is ignored by Git. Each write replaces the JSON snapshot, which contains accounts and saved transfer results.

The transfer handler checks the balance and saves both updated accounts synchronously. Requests within one server process cannot interleave between those steps. Run one server process per JSON file.

## Project layout

```text
src/
  app.ts               Express setup and route registration
  server.ts            Server startup and shutdown
  routes/accounts.ts   Account creation, deposits, and balance reads
  routes/transfers.ts  Transfers and idempotency
  storage/accounts.ts  In-memory account store and JSON persistence
```
