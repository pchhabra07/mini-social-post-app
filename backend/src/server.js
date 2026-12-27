import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';

/** Validate environment settings, initialize persistence, and start the HTTP listener. */
async function startServer() {
  const { MONGODB_URI, JWT_SECRET, CLIENT_ORIGIN, PORT = 5000 } = process.env;
  if (
    !MONGODB_URI ||
    !JWT_SECRET ||
    JWT_SECRET.length < 32 ||
    JWT_SECRET.startsWith('replace-with')
  ) {
    throw new Error('Set MONGODB_URI and a private JWT_SECRET of at least 32 characters.');
  }

  await connectDatabase(MONGODB_URI);
  const app = createApp({ jwtSecret: JWT_SECRET, clientOrigin: CLIENT_ORIGIN });
  app.listen(PORT, () => console.log('SocialLoop API listening on port ' + PORT));
}

try {
  await startServer();
} catch (error) {
  console.error('Startup failed:', error.message);
  process.exit(1);
}
