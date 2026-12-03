# TypeScript and Express Wallet API

An Express wallet API that stores accounts in a TypeScript `Map` keyed by account ID. Requires Node.js 24 or newer.

## Run locally

```sh
npm ci
npm run dev
```

The API listens on port 3000 by default. Set `PORT` to override it. The project starts with an empty `data.json` file containing `[]`. The server loads accounts from that file and updates it after every successful account creation, deposit, and transfer. Set `WALLET_DATA_PATH` to use a different file. Use one server process per file.

## Wallet API contract

Every balance and amount is expressed in paise. Account creation takes the starting balance in `ammount`.
Amounts and account IDs must be positive safe integers.

| Endpoint | Request | Success |
| --- | --- | --- |
| `POST /api/accounts` | `{ "id": 1, "name": "Asha", "ammount": 500 }` | `201` with the account, including `balancePaise` |
| `POST /api/accounts/:id/deposits` | `{ "amountPaise": 500 }` | `200` with `id` and the updated `balancePaise` |
| `GET /api/accounts/:id/balance` | No body | `200` with `id` and `balancePaise` |
| `POST /api/transfers` | `{ "fromAccountId": 1, "toAccountId": 2, "amountPaise": 250 }` | `200` with `fromAccount` and `toAccount`, each containing `id` and `balancePaise` |

Errors use `{ "error": "message" }`. Invalid input and same-account transfers return
`400`. Missing accounts return `404`. Duplicate account IDs, insufficient funds, or a balance that would
exceed JavaScript's safe integer range returns `409`. A failed transfer leaves both
balances unchanged.

## Try the wallet API

Create two accounts and use their returned IDs. The examples use IDs 1 and 2 from a fresh server.

```sh
curl http://localhost:3000/health

curl -X POST http://localhost:3000/api/accounts \
  -H 'Content-Type: application/json' \
  -d '{"id":1,"name":"Asha","ammount":0}'

curl -X POST http://localhost:3000/api/accounts/1/deposits \
  -H 'Content-Type: application/json' \
  -d '{"amountPaise":500}'

curl -X POST http://localhost:3000/api/transfers \
  -H 'Content-Type: application/json' \
  -d '{"fromAccountId":1,"toAccountId":2,"amountPaise":250}'
curl http://localhost:3000/api/accounts/1/balance
curl http://localhost:3000/api/accounts/2/balance
```

## Project layout

```text
src/
  app.ts          Express middleware and route registration
  server.ts       Configuration, startup, and shutdown
  storage/
    accounts.ts   Account store and JSON persistence
  routes/
    accounts.ts   Account routes
    transfers.ts  Transfer route
```

Run `npm test` for the transfer tests. Run `npm run typecheck` to check types, `npm run build` to compile into `dist/`, and `npm start` to run the compiled server.
