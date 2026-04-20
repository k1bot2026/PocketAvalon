#!/usr/bin/env node
import 'dotenv/config';

export function loadDeployConfig(env = process.env) {
  const host = env.STRATO_HOST;
  const user = env.STRATO_USER;
  const remotePath = env.STRATO_REMOTE_PATH;
  const port = env.STRATO_PORT ? Number(env.STRATO_PORT) : 22;
  const password = env.STRATO_PASSWORD || undefined;
  const privateKeyPath = env.STRATO_PRIVATE_KEY_PATH || undefined;

  const missing = [];
  if (!host) missing.push('STRATO_HOST');
  if (!user) missing.push('STRATO_USER');
  if (!remotePath) missing.push('STRATO_REMOTE_PATH');
  if (!privateKeyPath && !password) missing.push('STRATO_PRIVATE_KEY_PATH or STRATO_PASSWORD');

  if (missing.length) {
    throw new Error(`Missing deploy env vars: ${missing.join(', ')}`);
  }

  return {
    host,
    port,
    user,
    password: privateKeyPath ? undefined : password,
    privateKeyPath,
    remotePath,
  };
}

export async function deploy(_opts) {
  throw new Error('not implemented');
}
