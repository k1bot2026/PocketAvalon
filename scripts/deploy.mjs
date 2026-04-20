#!/usr/bin/env node
import SftpClient from 'ssh2-sftp-client';
import { readFileSync, statSync, readdirSync } from 'node:fs';
import { join, relative, posix, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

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

function walk(dir, base = dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, base));
    else if (entry.isFile()) out.push(relative(base, full).split(/[\\/]/).join('/'));
  }
  return out;
}

async function ensureRemoteDir(sftp, path) {
  if (await sftp.exists(path)) return;
  await sftp.mkdir(path, true);
}

async function collectRemote(sftp, base, prefix = '') {
  const out = [];
  const listing = await sftp.list(posix.join(base, prefix));
  for (const item of listing) {
    const rel = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.type === 'd') out.push(...await collectRemote(sftp, base, rel));
    else if (item.type === '-') out.push(rel);
  }
  return out;
}

export async function deploy({ distDir, config, logger = console }) {
  const sftp = new SftpClient();

  const connectOpts = {
    host: config.host,
    port: config.port,
    username: config.user,
  };
  if (config.privateKeyPath) connectOpts.privateKey = readFileSync(config.privateKeyPath);
  else connectOpts.password = config.password;

  logger.log(`[deploy] connecting to ${config.host}:${config.port} as ${config.user}`);
  await sftp.connect(connectOpts);

  try {
    await ensureRemoteDir(sftp, config.remotePath);

    const localFiles = walk(distDir);
    logger.log(`[deploy] uploading ${localFiles.length} files → ${config.remotePath}`);

    for (const rel of localFiles) {
      const local = join(distDir, rel);
      const remote = posix.join(config.remotePath, rel);
      await ensureRemoteDir(sftp, posix.dirname(remote));
      await sftp.fastPut(local, remote);
    }

    // Remove remote files not present locally (garbage collect old build output)
    const localSet = new Set(localFiles);
    const remoteAll = await collectRemote(sftp, config.remotePath);
    for (const rel of remoteAll) {
      if (localSet.has(rel)) continue;
      const remote = posix.join(config.remotePath, rel);
      logger.log(`[deploy] rm ${remote}`);
      await sftp.delete(remote);
    }

    logger.log(`[deploy] done`);
  } finally {
    await sftp.end();
  }
}

// CLI entrypoint — runs when invoked as `node scripts/deploy.mjs`
if (import.meta.url.startsWith('file://') && import.meta.url === `file://${process.argv[1]}`) {
  await import('dotenv/config');
  const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
  const distDir = join(projectRoot, 'dist');
  try { statSync(distDir); } catch { throw new Error('dist/ not found — run npm run build first'); }
  const cfg = loadDeployConfig();
  await deploy({ distDir, config: cfg });
}
