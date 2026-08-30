/** GitHub Actions integration: trigger the manual-deploy workflow. */

import { Octokit } from 'octokit';

const IMAGE_TAG_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

/** Only allow safe tag characters — the value ends up in shell commands in CI. */
export function isValidImageTag(tag: string): boolean {
  return IMAGE_TAG_RE.test(tag);
}

export type DeployAction = 'deploy' | 'promote' | 'abort' | 'undo';

export const DEPLOY_ACTIONS: readonly DeployAction[] = ['deploy', 'promote', 'abort', 'undo'];

export function isDeployAction(value: unknown): value is DeployAction {
  return typeof value === 'string' && (DEPLOY_ACTIONS as readonly string[]).includes(value);
}

function getOctokit(): Octokit {
  const token = process.env['GITHUB_TOKEN'];
  if (!token) {
    throw new Error('GITHUB_TOKEN is not configured (PAT with repo + workflow scopes required)');
  }
  return new Octokit({ auth: token });
}

export interface DispatchOptions {
  environment: string;
  imageTag?: string;
  action: DeployAction;
}

/** Fire the manual-deploy.yml workflow_dispatch event. */
export async function dispatchDeploy(options: DispatchOptions): Promise<void> {
  const owner = process.env['GITHUB_OWNER'];
  const repo = process.env['GITHUB_REPO'];
  const workflowId = process.env['DEPLOY_WORKFLOW'] ?? 'manual-deploy.yml';
  if (!owner || !repo) {
    throw new Error('GITHUB_OWNER and GITHUB_REPO must be configured');
  }
  const octokit = getOctokit();
  await octokit.request('POST /repos/{owner}/{repo}/actions/workflows/{workflow_id}/dispatches', {
    owner,
    repo,
    workflow_id: workflowId,
    ref: 'main',
    inputs: {
      environment: options.environment,
      image_tag: options.imageTag ?? 'n/a',
      action: options.action,
    },
  });
}
