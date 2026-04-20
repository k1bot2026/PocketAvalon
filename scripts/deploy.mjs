#!/usr/bin/env node

export function loadDeployConfig(env = process.env) {
  const host = env.STRATO_HOST?.trim();
  const user = env.STRATO_USER?.trim();
  const remotePath = env.STRATO_REMOTE_PATH?.trim();
  const password = env.STRATO_PASSWORD?.trim() || undefined;
  const privateKeyPath = env.STRATO_PRIVATE_KEY_PATH?.trim() || undefined;

  let port = 22;
  if (env.STRATO_PORT !== undefined && env.STRATO_PORT !== '') {
    const portStr = env.STRATO_PORT.trim();
    const parsed = Number(portStr);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
      throw new Error(`Invalid STRATO_PORT: ${env.STRATO_PORT}`);
    }
    port = parsed;
  }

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
