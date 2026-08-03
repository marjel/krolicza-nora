import { spawn } from 'node:child_process';
import { connect } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const frontendDirectory = resolve(scriptDirectory, '..');
const repositoryDirectory = resolve(frontendDirectory, '../..');
const angularCli = join(repositoryDirectory, 'node_modules', '@angular', 'cli', 'bin', 'ng.js');
const nestCli = join(repositoryDirectory, 'node_modules', '@nestjs', 'cli', 'bin', 'nest.js');
const ownedProcesses = [];
let stopping = false;

function isPortOpen(port) {
  return new Promise((resolvePort) => {
    const socket = connect({ host: '127.0.0.1', port });
    const finish = (open) => { socket.destroy(); resolvePort(open); };
    socket.setTimeout(500);
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.once('timeout', () => finish(false));
  });
}

async function waitForPort(port, processToWatch, serviceName, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isPortOpen(port)) return;
    if (processToWatch.exitCode !== null) throw new Error(`${serviceName} zakończyło działanie z kodem ${processToWatch.exitCode}.`);
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
  throw new Error(`${serviceName} nie otworzyło portu ${port} w ciągu ${timeoutMs / 1000} s.`);
}

function startNode(args, cwd) {
  const child = spawn(process.execPath, args, { cwd, stdio: 'inherit' });
  ownedProcesses.push(child);
  return child;
}

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of ownedProcesses) if (child.exitCode === null) child.kill();
  process.exitCode = code;
}

async function ensureApi(name, port, directory) {
  if (await isPortOpen(port)) { console.log(`[WKN] ${name} już działa na porcie ${port}.`); return null; }
  console.log(`[WKN] Uruchamiam wymagany ${name} na porcie ${port}...`);
  const child = startNode(['--env-file-if-exists=.env', nestCli, 'start', '--watch'], directory);
  await waitForPort(port, child, name);
  return child;
}

process.once('SIGINT', () => shutdown(130));
process.once('SIGTERM', () => shutdown(143));

const services = [
  ['Content API', 3000, join(repositoryDirectory, 'apps', 'content-api')],
  ['Commerce API', 3001, join(repositoryDirectory, 'apps', 'commerce-api')],
  ['Identity API', 3002, join(repositoryDirectory, 'apps', 'identity-api')],
];
const apiProcesses = [];
for (const [name, port, directory] of services) apiProcesses.push([name, await ensureApi(name, port, directory)]);

console.log('[WKN] Wszystkie API gotowe. Uruchamiam frontend na porcie 4400...');
const frontendProcess = startNode([angularCli, 'serve', 'wkn-frontend', '--proxy-config', 'proxy.conf.json', '--port=4400', '--prebundle=false'], frontendDirectory);
frontendProcess.once('exit', (code) => shutdown(code ?? 1));
for (const [name, child] of apiProcesses) child?.once('exit', (code) => {
  if (!stopping) { console.error(`[WKN] ${name} zakończyło działanie z kodem ${code ?? 1}. Zatrzymuję frontend.`); shutdown(code ?? 1); }
});
