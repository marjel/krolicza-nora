import http from 'node:http';

// =============================================================================
// Konfiguracja (z infra/.env.telegram)
// =============================================================================
const BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const CHAT_ID = (process.env.TELEGRAM_CHAT_ID || '').trim();
const THREAD_ID = (process.env.TELEGRAM_THREAD_ID || '').trim();
const ENVIRONMENT = (process.env.ALERT_ENVIRONMENT || 'prod').trim();
const TIMEZONE = process.env.ALERT_TIMEZONE || 'Europe/Warsaw';

const DOCKER_SOCKET = process.env.DOCKER_SOCKET || '/var/run/docker.sock';
const CONTAINER_PREFIX = process.env.WATCH_CONTAINER_PREFIX || 'krolicza_nora_';
const CONTAINER_SUFFIX = process.env.WATCH_CONTAINER_SUFFIX || '';
const CONTAINER_EXCLUDE = (process.env.WATCH_CONTAINER_EXCLUDE || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const SELF_NAME = process.env.SELF_CONTAINER_NAME || 'krolicza_nora_telegram_monitor_prod';

const SITE_CHECK_INTERVAL_MS = Number(process.env.SITE_CHECK_INTERVAL_SECONDS || 30) * 1000;
const SITE_FAIL_THRESHOLD = Number(process.env.SITE_FAIL_THRESHOLD || 2);
const ACCOUNT_MAIL_WINDOW_MS = Number(process.env.ACCOUNT_MAIL_WINDOW_MINUTES || 10) * 60 * 1000;
const ACCOUNT_MAIL_THRESHOLD = Number(process.env.ACCOUNT_MAIL_THRESHOLD || 2);
const LOG_RESOLVE_MS = Number(process.env.LOG_RESOLVE_MINUTES || 30) * 60 * 1000;
const MIN_SEND_INTERVAL_MS = Number(process.env.TELEGRAM_MIN_INTERVAL_MS || 3500);
const MAX_TELEGRAM_CHARS = 3900;

const SITE_TARGETS = parseSiteTargets(
  process.env.SITE_CHECK_URLS ||
    [
      'krolicza-nora.com.pl=https://krolicza-nora.com.pl/',
      'krolicza-nora.com.pl (auth API)=https://krolicza-nora.com.pl/api/auth/health',
      'krolicza-nora.com.pl (CMS API)=https://krolicza-nora.com.pl/api/cms/navigation',
      'wkroliczejnorze.pl=https://wkroliczejnorze.pl/',
    ].join(',')
);

const ERROR_REGEX = new RegExp(
  process.env.LOG_ERROR_PATTERN ||
    '(?:\\b(?:FATAL|CRITICAL|UnhandledPromiseRejection|UncaughtException|ECONNREFUSED|ENOMEM|ETIMEDOUT)\\b|"level"\\s*:\\s*(?:"fatal"|60))',
  'i'
);

const IGNORE_REGEX = process.env.LOG_IGNORE_PATTERN
  ? new RegExp(process.env.LOG_IGNORE_PATTERN, 'i')
  : null;

if (!BOT_TOKEN || !CHAT_ID) {
  console.error('[telegram-monitor] Brak TELEGRAM_BOT_TOKEN lub TELEGRAM_CHAT_ID. Kończę.');
  process.exit(1);
}

// =============================================================================
// Funkcje pomocnicze
// =============================================================================
function parseSiteTargets(raw) {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((entry) => {
      const eq = entry.indexOf('=');
      if (eq > 0) {
        return { label: entry.slice(0, eq).trim(), url: entry.slice(eq + 1).trim() };
      }
      return { label: entry.replace(/^https?:\/\//, '').replace(/\/$/, ''), url: entry };
    });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function stripAnsi(str) {
  // eslint-disable-next-line no-control-regex
  return str.replace(/\x1B\[[0-9;]*[A-Za-z]/g, '');
}

function redactSecrets(str) {
  return str
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[UKRYTO]')
    .replace(/(Authorization["']?\s*[:=]\s*["']?)[^\s"',}]+/gi, '$1[UKRYTO]')
    .replace(/((?:password|passwd|secret|token|api[_-]?key)["']?\s*[:=]\s*["']?)[^\s"',}&]+/gi, '$1[UKRYTO]')
    .replace(/(mysql:\/\/[^:\s/]+:)[^@\s/]+(@)/gi, '$1[UKRYTO]$2');
}

function truncate(str, maxLen) {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 16) + '\n... [ucięto]';
}

function formatTime(date = new Date()) {
  return new Intl.DateTimeFormat('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: TIMEZONE,
  }).format(date);
}

function formatDuration(ms) {
  const totalMin = Math.max(1, Math.round(ms / 60000));
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h} godz. ${m} min` : `${h} godz.`;
}

function normalizeSignature(line) {
  return line
    .replace(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?/g, '<ts>')
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<uuid>')
    .replace(/\b\d+\b/g, '<n>')
    .slice(0, 160);
}

function describeProviderReason(rawReason) {
  const clean = (rawReason || '').trim();
  if (/^429\b/.test(clean)) return `${clean} (prawdopodobnie limit dostawcy)`;
  if (/^401\b|^403\b/.test(clean)) return `${clean} (problem z kluczem API dostawcy)`;
  if (/^402\b/.test(clean)) return `${clean} (problem z płatnością / pakietem dostawcy)`;
  return clean || 'nieznany błąd';
}

function cleanContainerName(name) {
  return (name || '').replace(/^\//, '');
}

function shouldWatch(name) {
  const clean = cleanContainerName(name);
  if (!clean || clean === SELF_NAME) return false;
  if (CONTAINER_PREFIX && !clean.startsWith(CONTAINER_PREFIX)) return false;
  if (CONTAINER_SUFFIX && !clean.endsWith(CONTAINER_SUFFIX)) return false;
  if (CONTAINER_EXCLUDE.some((pattern) => clean.includes(pattern))) return false;
  return true;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// =============================================================================
// Kolejka wysyłki do Telegrama (z obsługą 429)
// =============================================================================
const sendQueue = [];
let sending = false;

function queueTelegramMessage(htmlText) {
  const safeText = truncate(htmlText, MAX_TELEGRAM_CHARS);
  if (sendQueue.length >= 50) sendQueue.shift();
  sendQueue.push(safeText);
  if (!sending) drainQueue();
}

async function drainQueue() {
  sending = true;
  while (sendQueue.length > 0) {
    const text = sendQueue.shift();
    await sendTelegramNow(text);
    await sleep(MIN_SEND_INTERVAL_MS);
  }
  sending = false;
}

async function sendTelegramNow(htmlText, attempt = 1) {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  const payload = {
    chat_id: CHAT_ID,
    text: htmlText,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };
  if (THREAD_ID) payload.message_thread_id = Number(THREAD_ID);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.status === 429 && attempt <= 3) {
      const data = await res.json().catch(() => ({}));
      const retryAfterSec = data?.parameters?.retry_after || 5;
      console.warn(`[telegram-monitor] Limit Telegrama (429). Ponawiam za ${retryAfterSec}s...`);
      await sleep((retryAfterSec + 1) * 1000);
      return sendTelegramNow(htmlText, attempt + 1);
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error(`[telegram-monitor] Błąd API Telegrama ${res.status}: ${body}`);
    }
  } catch (err) {
    console.error(`[telegram-monitor] Nie udało się wysłać wiadomości: ${err.message}`);
  }
}

// =============================================================================
// 1. Monitoring dostępności stron i API (alert raz do czasu naprawy)
// =============================================================================
const siteStates = new Map(); // url -> { consecutiveFails, incidentOpen, downSince, lastReason }

async function checkSite(target) {
  let state = siteStates.get(target.url);
  if (!state) {
    state = { consecutiveFails: 0, incidentOpen: false, downSince: null, lastReason: '' };
    siteStates.set(target.url, state);
  }

  let ok = false;
  let reason = '';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(target.url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.status >= 200 && res.status < 400) {
      ok = true;
    } else {
      reason = `błąd ${res.status}`;
    }
  } catch (err) {
    reason = err.name === 'AbortError' ? 'przekroczono czas odpowiedzi' : 'brak połączenia';
  }

  if (ok) {
    if (state.incidentOpen) {
      const downtime = formatDuration(Date.now() - state.downSince.getTime());
      queueTelegramMessage(
        [
          `🟢 <b>Strona znów działa</b>`,
          `${escapeHtml(target.label)} odpowiada (przerwa: ${escapeHtml(downtime)})`,
        ].join('\n')
      );
    }
    state.consecutiveFails = 0;
    state.incidentOpen = false;
    state.downSince = null;
    state.lastReason = '';
    return;
  }

  state.consecutiveFails += 1;
  state.lastReason = reason;
  if (!state.downSince) state.downSince = new Date();

  // Alert tylko RAZ, po przekroczeniu progu kolejnych nieudanych prób
  if (!state.incidentOpen && state.consecutiveFails >= SITE_FAIL_THRESHOLD) {
    state.incidentOpen = true;
    queueTelegramMessage(
      [
        `🔴 <b>Strona nie działa</b>`,
        `${escapeHtml(target.label)} nie odpowiada od ${escapeHtml(formatTime(state.downSince))} (${escapeHtml(reason)})`,
      ].join('\n')
    );
  }
}

function startSiteChecks() {
  if (SITE_TARGETS.length === 0) return;
  const runAll = async () => {
    for (const target of SITE_TARGETS) {
      await checkSite(target);
    }
  };
  // Pierwsze sprawdzenie po 15s (dajemy kontenerom chwilę po starcie)
  setTimeout(() => {
    void runAll();
    setInterval(() => void runAll(), SITE_CHECK_INTERVAL_MS).unref();
  }, 15_000).unref();
}

// =============================================================================
// 2. Maile z kont (identity-api) — okno 10 min, alert raz do ustania błędów
// =============================================================================
const accountMailFailures = []; // [{ ts, kind: 'rejestracja' | 'reset' }]
let accountMailIncidentOpen = false;
let accountMailIncidentSince = null;

function recordAccountMailFailure(kind) {
  const now = Date.now();
  accountMailFailures.push({ ts: now, kind });
  pruneAccountMailWindow(now);

  if (!accountMailIncidentOpen && accountMailFailures.length >= ACCOUNT_MAIL_THRESHOLD) {
    accountMailIncidentOpen = true;
    accountMailIncidentSince = new Date(now);

    const regCount = accountMailFailures.filter((f) => f.kind === 'rejestracja').length;
    const resetCount = accountMailFailures.filter((f) => f.kind === 'reset').length;
    const parts = [];
    if (regCount > 0) parts.push(`rejestracja: ${regCount}`);
    if (resetCount > 0) parts.push(`reset hasła: ${resetCount}`);
    const mins = Math.round(ACCOUNT_MAIL_WINDOW_MS / 60000);

    queueTelegramMessage(
      [
        `⚠️ <b>Nie wychodzą maile z kont</b>`,
        `Nieudane w ostatnich ${mins} min: ${accountMailFailures.length} (${parts.join(', ')})`,
      ].join('\n')
    );
  }
}

function pruneAccountMailWindow(now = Date.now()) {
  const cutoff = now - ACCOUNT_MAIL_WINDOW_MS;
  while (accountMailFailures.length > 0 && accountMailFailures[0].ts < cutoff) {
    accountMailFailures.shift();
  }
}

// Zamykamy incydent maili z kont, gdy przez całe okno nie ma nowych błędów
setInterval(() => {
  pruneAccountMailWindow();
  if (accountMailIncidentOpen && accountMailFailures.length === 0) {
    const duration = formatDuration(Date.now() - accountMailIncidentSince.getTime());
    accountMailIncidentOpen = false;
    accountMailIncidentSince = null;
    queueTelegramMessage(
      [
        `🟢 <b>Maile z kont — brak nowych błędów</b>`,
        `Nie odnotowano kolejnych nieudanych wysyłek (incydent trwał: ${escapeHtml(duration)})`,
      ].join('\n')
    );
  }
}, 60_000).unref();

// =============================================================================
// 3. Maile petycji (content-api) — alert raz do ustania problemu
// =============================================================================
const petitionMailIncident = {
  open: false,
  openedAt: null,
  lastSeenAt: 0,
  reason: '',
};

function recordPetitionMailFailure(rawReason, isProviderBlock) {
  const now = Date.now();
  petitionMailIncident.lastSeenAt = now;
  const reason = describeProviderReason(rawReason);

  if (!petitionMailIncident.open) {
    petitionMailIncident.open = true;
    petitionMailIncident.openedAt = new Date(now);
    petitionMailIncident.reason = reason;

    const subtitle = isProviderBlock
      ? `Kolejka wstrzymana od ${formatTime(petitionMailIncident.openedAt)}`
      : `Błąd wysyłki z kolejki od ${formatTime(petitionMailIncident.openedAt)}`;

    queueTelegramMessage(
      [
        `⚠️ <b>Maile petycji nie wychodzą</b>`,
        escapeHtml(subtitle),
        `Powód: ${escapeHtml(reason)}`,
      ].join('\n')
    );
  }
}

// Zamykamy incydent petycji po 30 min ciszy (pauza dostawcy to 15 min)
setInterval(() => {
  if (
    petitionMailIncident.open &&
    Date.now() - petitionMailIncident.lastSeenAt >= 30 * 60 * 1000
  ) {
    const duration = formatDuration(Date.now() - petitionMailIncident.openedAt.getTime());
    petitionMailIncident.open = false;
    petitionMailIncident.openedAt = null;
    petitionMailIncident.reason = '';
    queueTelegramMessage(
      [
        `🟢 <b>Maile petycji — brak nowych błędów</b>`,
        `Kolejka nie zgłasza już błędów wysyłki (czas trwania: ${escapeHtml(duration)})`,
      ].join('\n')
    );
  }
}, 60_000).unref();

// =============================================================================
// 4. Ogólne powtarzające się błędy w logach — alert raz do ustania (cisza 30 min)
// =============================================================================
const openLogIncidents = new Map(); // sig -> { openedAt, lastSeenAt, suppressedCount }

function handleGenericLogError(containerName, cleanedLine) {
  const redacted = redactSecrets(cleanedLine);
  const sig = `${containerName}:${normalizeSignature(redacted)}`;
  const now = Date.now();
  const existing = openLogIncidents.get(sig);

  if (existing) {
    // Incydent już otwarty — nie spamujemy, tylko aktualizujemy czas ostatniego wystąpienia
    existing.lastSeenAt = now;
    existing.suppressedCount += 1;
    return;
  }

  openLogIncidents.set(sig, { openedAt: now, lastSeenAt: now, suppressedCount: 0 });
  queueTelegramMessage(
    [
      `⚠️ <b>Błąd krytyczny w logach [${escapeHtml(ENVIRONMENT)}]</b>`,
      `<b>Usługa:</b> <code>${escapeHtml(containerName)}</code>`,
      `<pre>${escapeHtml(truncate(redacted, 1500))}</pre>`,
      `<i>Kolejne identyczne błędy są wyciszone do czasu ustania problemu.</i>`,
    ].join('\n')
  );
}

// Zamykamy wyciszone incydenty logów po LOG_RESOLVE_MS ciszy
setInterval(() => {
  const cutoff = Date.now() - LOG_RESOLVE_MS;
  for (const [sig, inc] of openLogIncidents.entries()) {
    if (inc.lastSeenAt < cutoff) {
      openLogIncidents.delete(sig);
    }
  }
}, 60_000).unref();

// =============================================================================
// Klient Docker Engine przez gniazdo Unix
// =============================================================================
function dockerRequestJson(path) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { socketPath: DOCKER_SOCKET, path, method: 'GET' },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          if (res.statusCode >= 400) {
            return reject(new Error(`Docker API ${res.statusCode}: ${raw}`));
          }
          try {
            resolve(JSON.parse(raw));
          } catch (err) {
            reject(err);
          }
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

function dockerTailLogs(containerId, tail = 12) {
  return new Promise((resolve) => {
    const path = `/containers/${containerId}/logs?stdout=1&stderr=1&tail=${tail}`;
    const req = http.request(
      { socketPath: DOCKER_SOCKET, path, method: 'GET' },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(decodeDockerLogBuffer(Buffer.concat(chunks))));
      }
    );
    req.setTimeout(5000, () => {
      req.destroy();
      resolve('');
    });
    req.on('error', () => resolve(''));
    req.end();
  });
}

function decodeDockerLogBuffer(buf) {
  if (buf.length < 8) return buf.toString('utf8');
  const firstType = buf[0];
  const looksFramed =
    (firstType === 1 || firstType === 2) &&
    buf[1] === 0 &&
    buf[2] === 0 &&
    buf[3] === 0;

  if (!looksFramed) return buf.toString('utf8');

  const parts = [];
  let offset = 0;
  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset + 4);
    offset += 8;
    if (offset + len > buf.length) {
      parts.push(buf.subarray(offset).toString('utf8'));
      break;
    }
    parts.push(buf.subarray(offset, offset + len).toString('utf8'));
    offset += len;
  }
  return parts.join('');
}

// =============================================================================
// Nasłuch logów kontenerów
// =============================================================================
const activeLogStreams = new Map();

function attachLogWatcher(containerId, containerName) {
  if (activeLogStreams.has(containerId)) return;

  const since = Math.floor(Date.now() / 1000);
  const path = `/containers/${containerId}/logs?follow=1&stdout=1&stderr=1&since=${since}`;
  const req = http.request({ socketPath: DOCKER_SOCKET, path, method: 'GET' }, (res) => {
    if (res.statusCode >= 400) {
      activeLogStreams.delete(containerId);
      res.resume();
      return;
    }

    let pendingBuf = Buffer.alloc(0);
    let lineRemainder = '';
    let streamMode = null;

    const handleTextChunk = (text) => {
      const combined = lineRemainder + text;
      const lines = combined.split(/\r?\n/);
      lineRemainder = lines.pop() || '';
      for (const rawLine of lines) {
        inspectLogLine(containerName, rawLine);
      }
    };

    res.on('data', (chunk) => {
      pendingBuf = Buffer.concat([pendingBuf, chunk]);

      if (streamMode === null && pendingBuf.length >= 8) {
        const t = pendingBuf[0];
        streamMode =
          (t === 1 || t === 2) &&
          pendingBuf[1] === 0 &&
          pendingBuf[2] === 0 &&
          pendingBuf[3] === 0
            ? 'framed'
            : 'raw';
      }

      if (streamMode === 'raw') {
        handleTextChunk(pendingBuf.toString('utf8'));
        pendingBuf = Buffer.alloc(0);
        return;
      }

      if (streamMode === 'framed') {
        while (pendingBuf.length >= 8) {
          const frameLen = pendingBuf.readUInt32BE(4);
          if (pendingBuf.length < 8 + frameLen) break;
          const payload = pendingBuf.subarray(8, 8 + frameLen).toString('utf8');
          pendingBuf = pendingBuf.subarray(8 + frameLen);
          handleTextChunk(payload);
        }
      }
    });

    res.on('end', () => activeLogStreams.delete(containerId));
    res.on('error', () => activeLogStreams.delete(containerId));
  });

  req.on('error', () => activeLogStreams.delete(containerId));
  req.end();
  activeLogStreams.set(containerId, req);
  console.log(`[telegram-monitor] Nasłuchuję logów: ${containerName}`);
}

function detachLogWatcher(containerId) {
  const req = activeLogStreams.get(containerId);
  if (req) {
    req.destroy();
    activeLogStreams.delete(containerId);
  }
}

function inspectLogLine(containerName, rawLine) {
  const cleaned = stripAnsi(rawLine).trim();
  if (!cleaned) return;
  if (IGNORE_REGEX && IGNORE_REGEX.test(cleaned)) return;

  // Dedykowane wykrywanie: maile z kont (identity-api)
  if (cleaned.includes('[identity-api] confirmation email failed')) {
    recordAccountMailFailure('rejestracja');
    return;
  }
  if (cleaned.includes('[identity-api] password reset email failed')) {
    recordAccountMailFailure('reset');
    return;
  }

  // Dedykowane wykrywanie: maile petycji (content-api)
  const providerMatch = cleaned.match(/Mail provider refuses messages \(([^)]+)\)/);
  if (providerMatch) {
    recordPetitionMailFailure(providerMatch[1], true);
    return;
  }
  const outboxFailMatch = cleaned.match(/Outbox message \d+ attempt \d+ failed \(([^)]+)\)/);
  if (outboxFailMatch) {
    recordPetitionMailFailure(outboxFailMatch[1], false);
    return;
  }

  // Ogólne błędy krytyczne
  if (ERROR_REGEX.test(cleaned)) {
    handleGenericLogError(containerName, cleaned);
  }
}

// =============================================================================
// 5. Zdarzenia Docker (awarie kontenerów, OOM, healthcheck) — alert raz do naprawy
// =============================================================================
const containerIncidents = new Map(); // name -> { openedAt, stableTimer }

async function handleDockerEvent(event) {
  if (event.Type !== 'container') return;
  const attrs = event.Actor?.Attributes || {};
  const name = cleanContainerName(attrs.name || event.id?.slice(0, 12));
  if (!shouldWatch(name)) return;

  const id = event.Actor?.ID || event.id;
  const action = event.Action || '';

  if (action === 'start') {
    attachLogWatcher(id, name);
    const inc = containerIncidents.get(name);
    if (inc) {
      // Czekamy 45s stabilnego działania przed wysłaniem komunikatu o naprawie
      if (inc.stableTimer) clearTimeout(inc.stableTimer);
      inc.stableTimer = setTimeout(() => {
        const current = containerIncidents.get(name);
        if (!current) return;
        const duration = formatDuration(Date.now() - current.openedAt.getTime());
        containerIncidents.delete(name);
        queueTelegramMessage(
          [
            `🟢 <b>Kontener znów działa</b>`,
            `<code>${escapeHtml(name)}</code> uruchomił się i działa stabilnie (przerwa: ${escapeHtml(duration)})`,
          ].join('\n')
        );
      }, 45_000);
      inc.stableTimer.unref();
    }
    return;
  }

  if (action === 'oom') {
    const existing = containerIncidents.get(name);
    if (existing?.stableTimer) clearTimeout(existing.stableTimer);
    if (!existing) {
      containerIncidents.set(name, { openedAt: new Date(), stableTimer: null });
      queueTelegramMessage(
        [
          `🔥 <b>Brak pamięci (OOM)</b>`,
          `Kontener <code>${escapeHtml(name)}</code> został zabity przez system (brak RAM).`,
        ].join('\n')
      );
    }
    return;
  }

  if (action === 'die') {
    detachLogWatcher(id);
    const exitCode = String(attrs.exitCode ?? 'nieznany');
    // Ignorujemy czyste zatrzymanie podczas deployu (exitCode 0 lub 143/SIGTERM)
    if (exitCode === '0' || exitCode === '143') return;

    const existing = containerIncidents.get(name);
    if (existing?.stableTimer) clearTimeout(existing.stableTimer);
    if (existing) return; // Alert już wysłany — nie spamujemy w pętli restartów

    containerIncidents.set(name, { openedAt: new Date(), stableTimer: null });
    const tail = redactSecrets(stripAnsi(await dockerTailLogs(id, 12)).trim());
    const tailBlock = tail
      ? `\n<b>Ostatnie logi:</b>\n<pre>${escapeHtml(truncate(tail, 1800))}</pre>`
      : '';

    queueTelegramMessage(
      [
        `🔴 <b>Kontener przestał działać</b>`,
        `<code>${escapeHtml(name)}</code> zatrzymał się o ${formatTime()} (kod wyjścia: <code>${escapeHtml(exitCode)}</code>)${tailBlock}`,
      ].join('\n')
    );
    return;
  }

  if (action === 'health_status: unhealthy') {
    const existing = containerIncidents.get(name);
    if (existing?.stableTimer) clearTimeout(existing.stableTimer);
    if (existing) return;

    containerIncidents.set(name, { openedAt: new Date(), stableTimer: null });
    queueTelegramMessage(
      [
        `🔴 <b>Kontener nie odpowiada (unhealthy)</b>`,
        `<code>${escapeHtml(name)}</code> nie przechodzi healthchecka od ${formatTime()}.`,
      ].join('\n')
    );
    return;
  }

  if (action === 'health_status: healthy') {
    const inc = containerIncidents.get(name);
    if (inc) {
      if (inc.stableTimer) clearTimeout(inc.stableTimer);
      const duration = formatDuration(Date.now() - inc.openedAt.getTime());
      containerIncidents.delete(name);
      queueTelegramMessage(
        [
          `🟢 <b>Kontener znów działa</b>`,
          `<code>${escapeHtml(name)}</code> przechodzi healthcheck (przerwa: ${escapeHtml(duration)})`,
        ].join('\n')
      );
    }
  }
}

function startEventsStream() {
  const filters = encodeURIComponent(JSON.stringify({ type: ['container'] }));
  const req = http.request(
    { socketPath: DOCKER_SOCKET, path: `/events?filters=${filters}`, method: 'GET' },
    (res) => {
      console.log('[telegram-monitor] Połączono ze strumieniem zdarzeń Docker.');
      let buffer = '';
      res.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            handleDockerEvent(JSON.parse(line)).catch((err) =>
              console.error('[telegram-monitor] Błąd obsługi zdarzenia:', err)
            );
          } catch {
            // ignoruj niekompletny fragment
          }
        }
      });

      res.on('end', () => {
        console.warn('[telegram-monitor] Strumień Docker zamknięty. Ponawiam za 5s...');
        setTimeout(startEventsStream, 5000);
      });
    }
  );

  req.on('error', (err) => {
    console.error(`[telegram-monitor] Błąd Docker events: ${err.message}. Ponawiam za 5s...`);
    setTimeout(startEventsStream, 5000);
  });

  req.end();
}

// =============================================================================
// Start
// =============================================================================
async function main() {
  console.log(`[telegram-monitor] Start (env=${ENVIRONMENT}, prefix=${CONTAINER_PREFIX})`);

  let containers = [];
  try {
    containers = await dockerRequestJson('/containers/json');
  } catch (err) {
    console.error(`[telegram-monitor] Nie można pobrać listy kontenerów: ${err.message}`);
    process.exit(1);
  }

  const watched = [];
  for (const c of containers) {
    const name = cleanContainerName(c.Names?.[0] || c.Id.slice(0, 12));
    if (shouldWatch(name)) {
      watched.push(name);
      attachLogWatcher(c.Id, name);
    }
  }

  startEventsStream();
  startSiteChecks();

  const listText =
    watched.length > 0
      ? watched.map((n) => `• <code>${escapeHtml(n)}</code>`).join('\n')
      : '<i>Brak uruchomionych kontenerów</i>';

  queueTelegramMessage(
    [
      `🟢 <b>Monitor serwera uruchomiony [${escapeHtml(ENVIRONMENT)}]</b>`,
      `Obserwuję <b>${watched.length}</b> kontenerów i <b>${SITE_TARGETS.length}</b> adresy HTTP:`,
      listText,
    ].join('\n')
  );
}

process.on('SIGTERM', () => {
  console.log('[telegram-monitor] Zamykanie...');
  for (const req of activeLogStreams.values()) req.destroy();
  process.exit(0);
});

main();
