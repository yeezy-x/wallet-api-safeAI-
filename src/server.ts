import { createApp } from './app.ts';
import { AccountStore } from './storage/accounts.ts';

const port = 3000

const accounts = new AccountStore('data.json');
const server = createApp(accounts).listen(port, () => {
  console.log(`Listening on port ${port}`);
});

function shutdown() {
  server.close();
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
