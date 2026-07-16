import { spawn } from 'node:child_process';
import { connect } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const frontendDirectory = resolve(scriptDirectory, '..');
const repositoryDirectory = resolve(frontendDirectory, '../..');
const contentApiDirectory = join(repositoryDirectory, 'apps', 'content-api');
const angularCli = join(repositoryDirectory, 'node_modules', '@angular', 'cli', 'bin', 'ng.js');
const nestCli = join(repositoryDirectory, 'node_modules', '@nestjs', 'cli', 'bin', 'nest.js');
const ownedProcesses = [];
let stopping = false;

function isPortOpen(port) {
  return new Promise((resolvePort) => {
    const socket = connect({ host: '127.0.0.1', port });
    const finish = (open) => {
      socket.destroy();
      resolvePort(open);
    };
    socket.setTimeout(500);
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.once('timeout', () => finish(false));
  });
}

async function waitForPort(port, processToWatch, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isPortOpen(port)) return;
    if (processToWatch?.exitCode !== null) {
      throw new Error(`Content API zakończyło działanie z kodem ${processToWatch.exitCode}.`);
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
  throw new Error(`Content API nie otworzyło portu ${port} w ciągu ${timeoutMs / 1000} s.`);
}

function startNode(args, cwd) {
  const child = spawn(process.execPath, args, { cwd, stdio: 'inherit' });
  ownedProcesses.push(child);
  return child;
}

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of ownedProcesses) {
    if (child.exitCode === null) child.kill();
  }
  process.exitCode = code;
}

process.once('SIGINT', () => shutdown(130));
process.once('SIGTERM', () => shutdown(143));

let contentApiProcess = null;
if (!(await isPortOpen(3000))) {
  console.log('[WKN] Uruchamiam wymagany content-api na porcie 3000...');
  contentApiProcess = startNode(['--env-file-if-exists=.env', nestCli, 'start', '--watch'], contentApiDirectory);
  await waitForPort(3000, contentApiProcess);
} else {
  console.log('[WKN] Content API już działa na porcie 3000.');
}

console.log('[WKN] Content API gotowe. Uruchamiam frontend na porcie 4400...');
const frontendProcess = startNode([
  angularCli,
  'serve',
  'wkn-frontend',
  '--proxy-config',
  'proxy.conf.json',
  '--port=4400',
  '--prebundle=false',
], frontendDirectory);

frontendProcess.once('exit', (code) => shutdown(code ?? 1));
contentApiProcess?.once('exit', (code) => {
  if (!stopping) {
    console.error(`[WKN] Content API zakończyło działanie z kodem ${code ?? 1}. Zatrzymuję frontend.`);
    shutdown(code ?? 1);
  }
});
