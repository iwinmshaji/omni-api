// Plain Express server for local development without the Netlify CLI (`npm run dev:full`).
import { createApp } from './server/app.js';

const port = process.env.PORT || 8787;
createApp().listen(port, () => console.log(`OmniAPI API running on http://localhost:${port}/api`));
