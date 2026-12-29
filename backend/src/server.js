import { createServer } from 'node:http';
import { app } from './app.js';
import { env } from './config/env.js';
import { sequelize } from './models/index.js';
import { startRealtime } from './realtime.js';

try {
  await sequelize.authenticate();
} catch (err) {
  console.error(`Cannot connect to MySQL at ${env.db.host}:${env.db.port}/${env.db.name}: ${err.message}`);
  console.error('Check that MySQL is running, check backend/.env, then run "npm run db:setup".');
  process.exit(1);
}

const server = createServer(app);
startRealtime(server);
server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${env.port} is in use. Set another PORT in backend/.env.` : err);
  process.exit(1);
});
server.listen(env.port, () => console.log(`Server running at http://localhost:${env.port}`));
