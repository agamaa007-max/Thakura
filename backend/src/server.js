import app from './app.js';
import { env, isSupabaseAuthConfigured, isSupabaseConfigured } from './config/env.js';

app.listen(env.port, () => {
  console.log(`Thakura API listening on http://localhost:${env.port}`);
  console.log(`  Environment : ${env.nodeEnv}`);
  console.log(`  Supabase    : ${isSupabaseAuthConfigured() ? (isSupabaseConfigured() ? 'configured (full)' : 'configured (RLS/publishable mode)') : 'unconfigured (see docs/SUPABASE_SETUP.md)'}`);
});
