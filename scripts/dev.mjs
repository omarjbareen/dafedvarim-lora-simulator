import { spawn } from 'node:child_process';

const services = [
  ['client', ['run', 'dev', '--prefix', 'client']],
  ['core-api', ['run', 'dev', '--prefix', 'core-api']],
  ['auth-api', ['run', 'dev', '--prefix', 'auth-api']],
];

const children = services.map(([name, args]) => {
  const child = spawn('npm', args, {
    cwd: process.cwd(),
    env: process.env,
    stdio: ['inherit', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (chunk) => process.stdout.write(`[${name}] ${chunk}`));
  child.stderr.on('data', (chunk) => process.stderr.write(`[${name}] ${chunk}`));
  child.on('exit', (code, signal) => {
    if (signal) {
      console.error(`[${name}] stopped by ${signal}`);
    } else if (code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return child;
});

function shutdown(signal) {
  for (const child of children) {
    if (!child.killed) child.kill(signal);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
