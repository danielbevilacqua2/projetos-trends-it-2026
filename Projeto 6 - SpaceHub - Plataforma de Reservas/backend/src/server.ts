import { env } from './config/env.js';
import { createApp } from './app.js';

const { app } = createApp();

app.listen(env.port, () => {
  console.log(`[SpaceHub API] Running on http://localhost:${env.port} (${env.nodeEnv})`);
});
