import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { loadDeployConfig, walk } from '../../scripts/deploy.mjs';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('loadDeployConfig', () => {
  it('reads Strato credentials from env', () => {
    const env = {
      STRATO_HOST: 'ssh.strato.de',
      STRATO_PORT: '22',
      STRATO_USER: 'u',
      STRATO_PASSWORD: 'p',
      STRATO_REMOTE_PATH: '/avalon/',
    };
    const cfg = loadDeployConfig(env as unknown as NodeJS.ProcessEnv);
    expect(cfg.host).toBe('ssh.strato.de');
    expect(cfg.port).toBe(22);
    expect(cfg.user).toBe('u');
    expect(cfg.password).toBe('p');
    expect(cfg.remotePath).toBe('/avalon/');
  });

  it('prefers private key path over password', () => {
    const env = {
      STRATO_HOST: 'ssh.strato.de',
      STRATO_USER: 'u',
      STRATO_PASSWORD: 'p',
      STRATO_PRIVATE_KEY_PATH: '/home/user/.ssh/strato',
      STRATO_REMOTE_PATH: '/avalon/',
    };
    const cfg = loadDeployConfig(env as unknown as NodeJS.ProcessEnv);
    expect(cfg.privateKeyPath).toBe('/home/user/.ssh/strato');
    expect(cfg.password).toBeUndefined();
  });

  it('throws when required fields are missing', () => {
    expect(() => loadDeployConfig({} as NodeJS.ProcessEnv)).toThrow(/STRATO_HOST/);
  });
});

describe('loadDeployConfig robustness', () => {
  it('rejects whitespace-only required values', () => {
    const env = {
      STRATO_HOST: '   ',
      STRATO_USER: 'u',
      STRATO_REMOTE_PATH: '/avalon/',
      STRATO_PASSWORD: 'p',
    };
    expect(() => loadDeployConfig(env as unknown as NodeJS.ProcessEnv)).toThrow(/STRATO_HOST/);
  });

  it('throws on non-numeric STRATO_PORT', () => {
    const env = {
      STRATO_HOST: 'h',
      STRATO_USER: 'u',
      STRATO_REMOTE_PATH: '/avalon/',
      STRATO_PASSWORD: 'p',
      STRATO_PORT: 'abc',
    };
    expect(() => loadDeployConfig(env as unknown as NodeJS.ProcessEnv)).toThrow(/STRATO_PORT/);
  });

  it('throws on out-of-range STRATO_PORT', () => {
    const env = {
      STRATO_HOST: 'h',
      STRATO_USER: 'u',
      STRATO_REMOTE_PATH: '/avalon/',
      STRATO_PASSWORD: 'p',
      STRATO_PORT: '99999',
    };
    expect(() => loadDeployConfig(env as unknown as NodeJS.ProcessEnv)).toThrow(/STRATO_PORT/);
  });

  it('trims surrounding whitespace from valid values', () => {
    const env = {
      STRATO_HOST: '  ssh.strato.de  ',
      STRATO_USER: '  u  ',
      STRATO_PASSWORD: '  p  ',
      STRATO_REMOTE_PATH: '  /avalon/  ',
    };
    const cfg = loadDeployConfig(env as unknown as NodeJS.ProcessEnv);
    expect(cfg.host).toBe('ssh.strato.de');
    expect(cfg.user).toBe('u');
    expect(cfg.password).toBe('p');
    expect(cfg.remotePath).toBe('/avalon/');
  });

  it('refuses STRATO_REMOTE_PATH=/ (would wipe webspace root)', () => {
    const env = {
      STRATO_HOST: 'h',
      STRATO_USER: 'u',
      STRATO_PASSWORD: 'p',
      STRATO_REMOTE_PATH: '/',
    };
    expect(() => loadDeployConfig(env as unknown as NodeJS.ProcessEnv)).toThrow(/subdirectory/);
  });
});

describe('walk', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'deploy-walk-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('returns empty array for empty dir', () => {
    expect(walk(dir)).toEqual([]);
  });

  it('returns files at root', () => {
    writeFileSync(join(dir, 'a.txt'), 'a');
    writeFileSync(join(dir, 'b.js'), 'b');
    expect(walk(dir).sort()).toEqual(['a.txt', 'b.js']);
  });

  it('returns nested files with posix separators', () => {
    mkdirSync(join(dir, 'sub', 'inner'), { recursive: true });
    writeFileSync(join(dir, 'sub', 'inner', 'deep.js'), 'x');
    expect(walk(dir)).toEqual(['sub/inner/deep.js']);
  });

  it('skips .DS_Store and Thumbs.db', () => {
    writeFileSync(join(dir, '.DS_Store'), 'mac');
    writeFileSync(join(dir, 'Thumbs.db'), 'win');
    writeFileSync(join(dir, 'real.js'), 'x');
    expect(walk(dir)).toEqual(['real.js']);
  });
});
