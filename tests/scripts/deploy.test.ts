import { describe, it, expect } from 'vitest';
import { loadDeployConfig } from '../../scripts/deploy.mjs';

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
