// Type declarations for deploy.mjs — see tests/scripts/deploy.test.ts for contract.
export interface DeployConfig {
  host: string;
  port: number;
  user: string;
  password?: string;
  privateKeyPath?: string;
  remotePath: string;
}

export function loadDeployConfig(env?: NodeJS.ProcessEnv): DeployConfig;

export interface DeployOptions {
  distDir: string;
  config: DeployConfig;
  logger?: { log: (msg: string) => void };
}

export function deploy(opts: DeployOptions): Promise<void>;

export function walk(dir: string, base?: string): string[];
