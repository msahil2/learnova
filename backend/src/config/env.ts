import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`❌ Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, defaultValue: string): string {
  return process.env[key] ?? defaultValue;
}

export const config = {
  // ── Server ──────────────────────────────────────────────────────────────────
  NODE_ENV: optionalEnv('NODE_ENV', 'development'),
  PORT: parseInt(optionalEnv('PORT', '5000'), 10),

  // ── Database ─────────────────────────────────────────────────────────────────
  DATABASE_URL: requireEnv('DATABASE_URL'),

  // ── JWT ──────────────────────────────────────────────────────────────────────
  JWT_ACCESS_SECRET: requireEnv('JWT_ACCESS_SECRET'),
  JWT_REFRESH_SECRET: requireEnv('JWT_REFRESH_SECRET'),
  JWT_ACCESS_EXPIRES_IN: optionalEnv('JWT_ACCESS_EXPIRES_IN', '15m'),
  JWT_REFRESH_EXPIRES_IN: optionalEnv('JWT_REFRESH_EXPIRES_IN', '7d'),

  // ── supabase ───────────────────────────────────────────────────────────────────────
  SUPABASE_URL: requireEnv('SUPABASE_URL'),
  SUPABASE_SERVICE_KEY: requireEnv('SUPABASE_SERVICE_KEY'),
  SUPABASE_BUCKET: optionalEnv('SUPABASE_BUCKET', 'learnova-pdfs'),
  // ── Ollama ────────────────────────────────────────────────────────────────────
  OLLAMA_BASE_URL: optionalEnv('OLLAMA_BASE_URL', 'http://localhost:11434'),
  OLLAMA_MODEL: optionalEnv('OLLAMA_MODEL', 'llama3'),
  OLLAMA_EMBEDDING_MODEL: optionalEnv('OLLAMA_EMBEDDING_MODEL', 'nomic-embed-text'),

  // ── RAG ───────────────────────────────────────────────────────────────────────
  FAISS_INDEX_DIR: optionalEnv('FAISS_INDEX_DIR', './faiss_indexes'),
  CHUNK_SIZE: parseInt(optionalEnv('CHUNK_SIZE', '500'), 10),
  CHUNK_OVERLAP: parseInt(optionalEnv('CHUNK_OVERLAP', '50'), 10),
  TOP_K_RESULTS: parseInt(optionalEnv('TOP_K_RESULTS', '4'), 10),

  // ── CORS ─────────────────────────────────────────────────────────────────────
  CORS_ORIGIN: optionalEnv('CORS_ORIGIN', 'http://localhost:5173'),

  // ── Rate Limiting ─────────────────────────────────────────────────────────────
  RATE_LIMIT_WINDOW_MS: parseInt(optionalEnv('RATE_LIMIT_WINDOW_MS', '900000'), 10),
  RATE_LIMIT_MAX: parseInt(optionalEnv('RATE_LIMIT_MAX', '100'), 10),

  // ── File Upload ───────────────────────────────────────────────────────────────
  MAX_FILE_SIZE_MB: parseInt(optionalEnv('MAX_FILE_SIZE_MB', '20'), 10),
} as const;

export type Config = typeof config;
