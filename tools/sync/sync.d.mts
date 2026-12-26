/** How to start gcloud on this machine: on Windows it's a script, which Node only starts through the shell. */
export function gcloudCommand(args: string[], platform?: NodeJS.Platform): { file: string; args: string[]; shell: boolean }
