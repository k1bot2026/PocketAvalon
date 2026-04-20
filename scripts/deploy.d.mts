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
  localDir?: string;
  dryRun?: boolean;
}

export function deploy(opts?: DeployOptions): Promise<void>;
