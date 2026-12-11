#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');

const ROOT_DIR = __dirname;
const PID_FILE = path.join(ROOT_DIR, '.watch.pid');
const SYNC_STATE_FILE = path.join(ROOT_DIR, '.sync-state.json');
const AUTOSTART_VBS_FILE = path.join(ROOT_DIR, '.autostart.vbs');
const AUTOSTART_REG_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const AUTOSTART_REG_NAME = 'DoubaoContextViewer';
const DEFAULT_PORT = 9229;
const POLL_INTERVAL_MS = 2500;
const CONTROL_PORT_START = 19230;

const GITHUB_REPO = 'z1251175960-cyber/doubao-context-viewer';
const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`;
const GITHUB_API_LATEST = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
const ALLOWED_GITHUB_URL_RE = /^https:\/\/github\.com\/z1251175960-cyber\/doubao-context-viewer(?:[/?#].*)?$/i;

const CLI_STARTUP_HASH = (() => {
  try {
    return crypto.createHash('sha1').update(fs.readFileSync(__filename, 'utf8')).digest('hex');
  } catch {
    return '';
  }
})();

let updatingLock = false;

function parseArgs(argv) {
  const args = argv.slice(2);
  let cmd = null;
  let subcmd = null;
  let port = DEFAULT_PORT;
  let relaunch = false;
  let focus = false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--relaunch') {
      relaunch = true;
    } else if (a === '--focus') {
      focus = true;
    } else if (a === '--port' && args[i + 1]) {
      const p = Number(args[i + 1]);
      if (Number.isInteger(p) && p > 0 && p < 65536) port = p;
      i++;
    } else if (a === '--help' || a === '-h') {
      cmd = 'help';
    } else if (!a.startsWith('-')) {
      if (!cmd) cmd = a;
      else if (!subcmd) subcmd = a;
    }
  }
  return { cmd: cmd || 'help', subcmd: subcmd || '', port, relaunch, focus };
}

function printHelp() {
  console.log(`豆包额度与上下文看板 (Doubao Context Viewer) CLI 伴侣

用法:
  node cli.js check                               检查豆包安装路径、进程与 CDP 端口状态 (只读)
  node cli.js status                              查看后台守护进程与 CDP 端口状态 (只读)
  node cli.js start-daemon [--relaunch] [--focus] 后台静默启动守护并挂载/热更新看板
  node cli.js stop                                停止后台守护进程
  node cli.js inject [--port 9229]                单次热注入/刷新运行中的豆包窗口
  node cli.js watch [--port 9229]                 前台持续监听并挂载看板（含本地更新服务）
  node cli.js autostart [status|on|off]           管理开机自动启动后台静默守护 (Windows 当前用户注册表)
  node cli.js check-update                        检查 GitHub 仓库与最新 Release 版本
  node cli.js update [--port 9229]                从 GitHub 拉取最新版并热更新运行中的豆包窗口
`);
}

function compareSemver(a, b) {
  const parse = (v) =>
    String(v || '0.0.0')
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((x) => {
        const n = Number(x);
        return Number.isFinite(n) && n >= 0 ? n : 0;
      });
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(3, pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

function readLocalVersion() {
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'manifest.json'), 'utf8'));
    return String(manifest.version || '0.0.0').trim();
  } catch {
    return '0.0.0';
  }
}

function runGit(args, timeoutMs = 8000) {
  const r = spawnSync('git', args, {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    timeout: timeoutMs,
    windowsHide: true,
  });
  return {
    ok: r.status === 0,
    status: r.status,
    stdout: String(r.stdout || '').trim(),
    stderr: String(r.stderr || '').trim(),
  };
}

async function fetchGithubJson(url, timeoutMs = 6000) {
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'User-Agent': 'doubao-context-viewer-cli',
      Accept: 'application/vnd.github+json',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

async function checkUpdateStatus() {
  const currentVersion = readLocalVersion();
  const hasGitDir = fs.existsSync(path.join(ROOT_DIR, '.git'));
  let branch = null;
  let localCommit = null;
  let remoteCommit = null;
  let behindCount = 0;
  let aheadCount = 0;
  let dirty = false;
  let gitFetchOk = false;

  if (hasGitDir) {
    const b = runGit(['rev-parse', '--abbrev-ref', 'HEAD'], 3000);
    if (b.ok) branch = b.stdout;
    const lc = runGit(['rev-parse', '--short', 'HEAD'], 3000);
    if (lc.ok) localCommit = lc.stdout;
    const st = runGit(['status', '--porcelain', '--untracked-files=no'], 3000);
    if (st.ok) dirty = st.stdout.length > 0;

    const fetched = runGit(['fetch', 'origin', 'main', '--quiet'], 8000);
    if (fetched.ok) {
      gitFetchOk = true;
      const rc = runGit(['rev-parse', '--short', 'origin/main'], 3000);
      if (rc.ok) remoteCommit = rc.stdout;
      const bh = runGit(['rev-list', '--count', 'HEAD..origin/main'], 3000);
      if (bh.ok) behindCount = Math.max(0, Number(bh.stdout) || 0);
      const ah = runGit(['rev-list', '--count', 'origin/main..HEAD'], 3000);
      if (ah.ok) aheadCount = Math.max(0, Number(ah.stdout) || 0);
    }
  }

  let latestVersion = null;
  let tagName = null;
  let releaseNotes = '';
  let publishedAt = null;
  let releaseUrl = `${GITHUB_REPO_URL}/releases/latest`;
  let apiError = '';

  try {
    const rel = await fetchGithubJson(GITHUB_API_LATEST, 6500);
    if (rel && rel.tag_name) {
      tagName = String(rel.tag_name).trim();
      latestVersion = tagName.replace(/^v/i, '');
      releaseNotes = String(rel.body || '').trim().slice(0, 1200);
      publishedAt = rel.published_at || null;
      releaseUrl = rel.html_url || releaseUrl;
    }
  } catch (err) {
    apiError = String(err?.message || err);
  }

  const hasReleaseUpdate = Boolean(latestVersion && compareSemver(latestVersion, currentVersion) > 0);
  const hasCommitUpdate = behindCount > 0;
  const hasUpdate = hasReleaseUpdate || hasCommitUpdate;

  return {
    ok: true,
    mode: 'daemon',
    repo: GITHUB_REPO,
    repoUrl: GITHUB_REPO_URL,
    currentVersion,
    latestVersion: latestVersion || currentVersion,
    tagName,
    hasUpdate,
    hasReleaseUpdate,
    hasCommitUpdate,
    hasGitDir,
    branch,
    localCommit,
    remoteCommit,
    behindCount,
    aheadCount,
    dirty,
    gitFetchOk,
    releaseNotes,
    publishedAt,
    releaseUrl,
    apiError: apiError || undefined,
    checkedAt: new Date().toISOString(),
  };
}

async function downloadRawFallback(ref) {
  const safeRef = String(ref || 'main').replace(/[^a-zA-Z0-9._/-]/g, '');
  const coreFiles = [
    'manifest.json',
    'package.json',
    'main-world-hook.js',
    'content.js',
    'popup.html',
    'popup.js',
    'README.md',
    'cli.js',
    'test-self.mjs',
  ];
  const downloaded = [];
  for (const rel of coreFiles) {
    const rawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO}/${safeRef}/${rel}`;
    const res = await fetch(rawUrl, {
      headers: { 'User-Agent': 'doubao-context-viewer-cli' },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`下载 ${rel} 失败 (HTTP ${res.status})`);
    const text = await res.text();
    const tmpPath = path.join(ROOT_DIR, `${rel}.dbcv-tmp`);
    fs.writeFileSync(tmpPath, text, 'utf8');
    if (rel.endsWith('.js') || rel.endsWith('.mjs')) {
      const chk = spawnSync(process.execPath, ['--check', tmpPath], {
        encoding: 'utf8',
        timeout: 4000,
        windowsHide: true,
      });
      if (chk.status !== 0) {
        try { fs.unlinkSync(tmpPath); } catch {}
        throw new Error(`语法校验失败: ${rel}`);
      }
    }
    downloaded.push({ rel, tmpPath, finalPath: path.join(ROOT_DIR, rel) });
  }
  for (const item of downloaded) {
    fs.renameSync(item.tmpPath, item.finalPath);
  }
}

async function performSelfUpdate(cdpPort, daemonInfo = null, isDaemonSelf = false) {
  if (updatingLock) {
    return { ok: false, error: '正在执行更新中，请稍候…' };
  }
  updatingLock = true;
  try {
    const prevVersion = readLocalVersion();
    const hasGitDir = fs.existsSync(path.join(ROOT_DIR, '.git'));
    let method = 'git';
    let stashed = false;

    if (hasGitDir) {
      const originRes = runGit(['remote', 'get-url', 'origin'], 3000);
      const originUrl = originRes.stdout || '';
      if (!originRes.ok || !/github\.com[:/]z1251175960-cyber\/doubao-context-viewer(?:\.git)?$/i.test(originUrl)) {
        return { ok: false, error: '当前 Git origin 不是受信任的 doubao-context-viewer 仓库' };
      }

      const fetchRes = runGit(['fetch', 'origin', 'main', '--tags', '--force'], 12000);
      if (!fetchRes.ok) {
        return { ok: false, error: `拉取 GitHub 远端失败: ${fetchRes.stderr || '请检查网络连接'}` };
      }

      const dirtyCheck = runGit(['status', '--porcelain', '--untracked-files=no'], 3000);
      if (dirtyCheck.ok && dirtyCheck.stdout.length > 0) {
        const stashRes = runGit(['stash', 'push', '-m', 'dbcv-pre-update'], 5000);
        if (stashRes.ok) stashed = true;
      }

      const pullRes = runGit(['pull', '--ff-only', 'origin', 'main'], 12000);
      if (!pullRes.ok) {
        return { ok: false, error: `快进合并失败: ${pullRes.stderr || pullRes.stdout}` };
      }
    } else {
      method = 'raw-download';
      let targetRef = 'main';
      try {
        const rel = await fetchGithubJson(GITHUB_API_LATEST, 6000);
        if (rel?.tag_name) targetRef = rel.tag_name;
      } catch {}
      await downloadRawFallback(targetRef);
    }

    const newVersion = readLocalVersion();
    const lc = hasGitDir ? runGit(['rev-parse', '--short', 'HEAD'], 3000) : { ok: false, stdout: '' };
    const newCommit = lc.ok ? lc.stdout : null;

    const newCliHash = crypto.createHash('sha1').update(fs.readFileSync(__filename, 'utf8')).digest('hex');
    const cliChanged = Boolean(CLI_STARTUP_HASH && newCliHash !== CLI_STARTUP_HASH);

    let hotSwapped = false;
    if (await isCdpAlive(cdpPort)) {
      const count = await injectAllTargetsOnce(cdpPort, false, daemonInfo, true);
      hotSwapped = count > 0;
    }

    const result = {
      ok: true,
      updated: true,
      method,
      stashed,
      prevVersion,
      newVersion,
      newCommit,
      hotSwapped,
      restartingDaemon: Boolean(isDaemonSelf && cliChanged),
    };

    if (isDaemonSelf && cliChanged) {
      setTimeout(() => {
        try {
          const pid = spawnDetachedWindows(
            process.execPath,
            [__filename, 'watch', '--port', String(cdpPort)],
            ROOT_DIR
          );
          fs.writeFileSync(PID_FILE, `${pid}\n`, 'utf8');
        } catch {}
        process.exit(0);
      }, 350);
    }

    return result;
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  } finally {
    updatingLock = false;
  }
}

function openAllowlistedGithubUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!ALLOWED_GITHUB_URL_RE.test(url)) {
    return false;
  }
  const cleanUrl = url.replace(/[&|<>^"%\r\n]/g, '');
  if (!ALLOWED_GITHUB_URL_RE.test(cleanUrl)) return false;
  if (process.platform === 'win32') {
    const child = spawn('cmd.exe', ['/c', 'start', '', cleanUrl], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.on('error', () => {});
    child.unref();
    return true;
  }
  const opener = process.platform === 'darwin' ? 'open' : 'xdg-open';
  const child = spawn(opener, [cleanUrl], { detached: true, stdio: 'ignore' });
  child.on('error', () => {});
  child.unref();
  return true;
}

function resolveDoubaoExecutable() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  const candidates = [
    'E:\\LenovoSoftstore\\Install\\doubaogongzuoxingAIchushou\\Doubao\\app\\Doubao.exe',
    'E:\\LenovoSoftstore\\Install\\doubaogongzuoxingAIchushou\\Doubao\\Doubao.exe',
    path.join(localAppData, 'Doubao', 'Application', 'Doubao.exe'),
    path.join(programFiles, 'Doubao', 'Doubao.exe'),
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  try {
    const psOut = spawnSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        "$d = [Environment]::GetFolderPath('Desktop'); $w = New-Object -ComObject WScript.Shell; Get-ChildItem $d -Filter '*豆包*.lnk' -ErrorAction SilentlyContinue | ForEach-Object { $w.CreateShortcut($_.FullName).TargetPath }",
      ],
      { encoding: 'utf8', timeout: 3000, windowsHide: true }
    );
    const lines = String(psOut.stdout || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    for (const p of lines) {
      if (fs.existsSync(p)) return p;
    }
  } catch {}
  return null;
}

function resolveUserDataDir() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const p = path.join(localAppData, 'Doubao', 'User Data');
  return fs.existsSync(p) ? p : null;
}

function getRunningDoubaoProcesses() {
  try {
    const res = spawnSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        "Get-CimInstance Win32_Process -Filter \"Name='Doubao.exe'\" -ErrorAction SilentlyContinue | Select-Object ProcessId, CommandLine | ConvertTo-Json -Compress",
      ],
      { encoding: 'utf8', timeout: 4000, windowsHide: true }
    );
    const raw = String(res.stdout || '').trim();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return [];
  }
}

function httpGetJson(url, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (err) {
          reject(err);
        }
      });
    });
    req.on('timeout', () => {
      req.destroy(new Error('HTTP timeout'));
    });
    req.on('error', reject);
  });
}

async function isCdpAlive(port) {
  try {
    const ver = await httpGetJson(`http://127.0.0.1:${port}/json/version`, 1200);
    return Boolean(ver && ver.Browser);
  } catch {
    return false;
  }
}

function isTargetDoubaoPage(target) {
  if (!target || !target.webSocketDebuggerUrl) return false;
  const type = String(target.type || '').toLowerCase();
  if (type !== 'page' && type !== 'webview' && type !== 'app') return false;
  const u = String(target.url || '');
  if (/cross-site-support|doubao-background/i.test(u)) return false;
  return (
    /^https:\/\/([^/]+\.)?doubao\.com\//i.test(u) ||
    /^(?:chrome|doubao):\/\/doubao-chat/i.test(u) ||
    /^(?:chrome|doubao):\/\/doubao-launcher\/chat/i.test(u) ||
    /^(?:chrome|doubao):\/\/doubao-general-agent/i.test(u)
  );
}

function buildInjectBundle(daemonInfo = null) {
  const hook = fs.readFileSync(path.join(ROOT_DIR, 'main-world-hook.js'), 'utf8');
  const content = fs.readFileSync(path.join(ROOT_DIR, 'content.js'), 'utf8');
  const body = `${hook}\n;\n${content}`;
  // Hash computed strictly from code body so rotating daemon tokens never force full UI teardown
  const hash = crypto.createHash('sha1').update(body, 'utf8').digest('hex').slice(0, 12);
  const daemonSnippet = daemonInfo
    ? `window.__DBCV_DAEMON_INFO__ = ${JSON.stringify(daemonInfo)};\n`
    : '';
  const source = `${daemonSnippet}window.__DBCV_NEW_BUNDLE_HASH__ = ${JSON.stringify(hash)};\n${body}`;
  return { hash, source, daemonInfo };
}

async function attachAndInjectTarget(target, bundleInfo, forceInject = false, bringToFront = false) {
  const WS = globalThis.WebSocket;
  if (typeof WS !== 'function') {
    throw new Error('当前 Node.js 版本缺少内置 WebSocket 支持（请使用 Node 22+）。');
  }

  const bundleHash = typeof bundleInfo === 'string' ? '' : bundleInfo.hash;
  const bundleSource = typeof bundleInfo === 'string' ? bundleInfo : bundleInfo.source;
  const daemonInfo = typeof bundleInfo === 'string' ? null : bundleInfo.daemonInfo || null;

  return new Promise((resolve, reject) => {
    const ws = new WS(target.webSocketDebuggerUrl);
    let nextId = 1;
    const pending = new Map();
    const timer = setTimeout(() => {
      try { ws.close(); } catch {}
      reject(new Error('CDP attach timeout'));
    }, 5000);

    const callCdp = (method, params = {}) =>
      new Promise((resCall, rejCall) => {
        const id = nextId++;
        pending.set(id, { resCall, rejCall });
        ws.send(JSON.stringify({ id, method, params }));
      });

    ws.addEventListener('message', (evt) => {
      try {
        const msg = JSON.parse(String(evt.data || '{}'));
        if (msg.id && pending.has(msg.id)) {
          const { resCall, rejCall } = pending.get(msg.id);
          pending.delete(msg.id);
          if (msg.error) rejCall(new Error(msg.error.message || 'CDP error'));
          else resCall(msg.result);
        }
      } catch {}
    });

    ws.addEventListener('error', (err) => {
      clearTimeout(timer);
      reject(new Error(err?.message || 'WebSocket error'));
    });

    ws.addEventListener('open', async () => {
      try {
        if (bringToFront && /doubao-chat/i.test(target.url)) {
          await callCdp('Page.bringToFront').catch(() => {});
        }
        if (!forceInject) {
          const hashCheck = bundleHash ? ` && window.__DBCV_BUNDLE_HASH__ === ${JSON.stringify(bundleHash)}` : '';
          const probe = await callCdp('Runtime.evaluate', {
            expression: `(() => ({
              mounted: Boolean(window.__DBCV_CONTENT_ACTIVE__ && typeof window.__DBCV_TEARDOWN__ === "function"${hashCheck} && document.getElementById("doubao-context-viewer-root")),
              token: window.__DBCV_DAEMON_INFO__?.token || ""
            }))()`,
            returnByValue: true,
          });
          const pv = probe?.result?.value;
          if (pv && pv.mounted === true) {
            // Silently refresh daemon endpoint/token without tearing down the mounted UI
            if (daemonInfo && pv.token !== daemonInfo.token) {
              await callCdp('Runtime.evaluate', {
                expression: `window.__DBCV_DAEMON_INFO__ = ${JSON.stringify(daemonInfo)}; window.dispatchEvent(new CustomEvent("__dbcv_daemon_ready__"));`,
                silent: true,
              }).catch(() => {});
            }
            clearTimeout(timer);
            try { ws.close(); } catch {}
            resolve(false);
            return;
          }
        }
        await callCdp('Page.enable');
        await callCdp('Page.addScriptToEvaluateOnNewDocument', { source: bundleSource });
        const legacyCheck = await callCdp('Runtime.evaluate', {
          expression: 'Boolean(window.__DBCV_CONTENT_ACTIVE__ && typeof window.__DBCV_TEARDOWN__ !== "function")',
          returnByValue: true,
        });
        if (legacyCheck?.result?.value === true) {
          await callCdp('Page.reload', {});
        } else {
          const evalRes = await callCdp('Runtime.evaluate', { expression: bundleSource, silent: true });
          if (evalRes?.exceptionDetails) {
            throw new Error(evalRes.exceptionDetails.text || 'Runtime.evaluate exception');
          }
        }
        clearTimeout(timer);
        try { ws.close(); } catch {}
        resolve(true);
      } catch (err) {
        clearTimeout(timer);
        try { ws.close(); } catch {}
        reject(err);
      }
    });
  });
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function readDaemonPid() {
  try {
    if (!fs.existsSync(PID_FILE)) return null;
    const pid = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
    return Number.isInteger(pid) && pid > 0 ? pid : null;
  } catch {
    return null;
  }
}

function stopDaemonIfRunning() {
  const pid = readDaemonPid();
  let stopped = false;
  if (pid && isPidAlive(pid)) {
    try {
      process.kill(pid, 'SIGTERM');
      stopped = true;
    } catch {}
  }
  try {
    if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE);
  } catch {}
  return { pid, stopped };
}

function getAutostartStatus() {
  if (process.platform !== 'win32') {
    return { ok: true, supported: false, enabled: false };
  }
  try {
    const r = spawnSync('reg.exe', ['query', AUTOSTART_REG_KEY, '/v', AUTOSTART_REG_NAME], {
      encoding: 'utf8',
      timeout: 3000,
      windowsHide: true,
    });
    const out = String(r.stdout || '');
    const enabled =
      r.status === 0 &&
      out.toLowerCase().includes('.autostart.vbs') &&
      fs.existsSync(AUTOSTART_VBS_FILE);
    return { ok: true, supported: true, enabled };
  } catch (err) {
    return { ok: false, supported: true, enabled: false, error: String(err?.message || err) };
  }
}

function setAutostartEnabled(enabled, port = DEFAULT_PORT) {
  if (process.platform !== 'win32') {
    return { ok: false, supported: false, enabled: false, error: 'unsupported_platform' };
  }
  const safePort = Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_PORT;
  if (enabled) {
    try {
      const escVbs = (s) => String(s || '').replace(/"/g, '""');
      const vbs = [
        'Set WshShell = CreateObject("WScript.Shell")',
        `WshShell.CurrentDirectory = "${escVbs(ROOT_DIR)}"`,
        `WshShell.Run """${escVbs(process.execPath)}"" ""${escVbs(__filename)}"" start-daemon --relaunch --port ${safePort}", 0, False`,
        '',
      ].join('\r\n');
      fs.writeFileSync(AUTOSTART_VBS_FILE, vbs, 'utf8');
      const cmdVal = `wscript.exe //B //NoLogo "${AUTOSTART_VBS_FILE}"`;
      const r = spawnSync(
        'reg.exe',
        ['add', AUTOSTART_REG_KEY, '/v', AUTOSTART_REG_NAME, '/t', 'REG_SZ', '/d', cmdVal, '/f'],
        { encoding: 'utf8', timeout: 4000, windowsHide: true }
      );
      if (r.status !== 0) {
        return {
          ok: false,
          supported: true,
          enabled: false,
          error: String(r.stderr || r.stdout || 'reg add failed').trim(),
        };
      }
      return getAutostartStatus();
    } catch (err) {
      return { ok: false, supported: true, enabled: false, error: String(err?.message || err) };
    }
  }

  try {
    spawnSync('reg.exe', ['delete', AUTOSTART_REG_KEY, '/v', AUTOSTART_REG_NAME, '/f'], {
      encoding: 'utf8',
      timeout: 4000,
      windowsHide: true,
    });
    if (fs.existsSync(AUTOSTART_VBS_FILE)) {
      fs.unlinkSync(AUTOSTART_VBS_FILE);
    }
    return getAutostartStatus();
  } catch (err) {
    return { ok: false, supported: true, enabled: false, error: String(err?.message || err) };
  }
}

async function runCheck(port) {
  const exe = resolveDoubaoExecutable();
  const userDataDir = resolveUserDataDir();
  const procs = getRunningDoubaoProcesses();
  const hasDebugFlag = procs.some((p) => String(p.CommandLine || '').includes('--remote-debugging-port'));
  const cdpReady = await isCdpAlive(port);
  const daemonPid = readDaemonPid();
  const daemonAlive = daemonPid ? isPidAlive(daemonPid) : false;
  const autoSt = getAutostartStatus();

  console.log('豆包额度与上下文看板 (Doubao Context Viewer) 环境检测:');
  console.log(`  - 当前版本:       v${readLocalVersion()} (${GITHUB_REPO})`);
  console.log(`  - Node.js 版本:   ${process.version} (内置 WebSocket: ${typeof globalThis.WebSocket === 'function' ? '支持' : '不支持'})`);
  console.log(`  - 豆包可执行文件: ${exe || '未找到'}`);
  console.log(`  - 豆包用户数据目录: ${userDataDir || '未找到'}`);
  console.log(`  - 运行中豆包进程: ${procs.length} 个 (含调试参数: ${hasDebugFlag ? '是' : '否'})`);
  console.log(`  - CDP 端口 (${port}): ${cdpReady ? '已就绪' : '未开启'}`);
  console.log(`  - 后台守护进程:   ${daemonAlive ? `运行中 (PID ${daemonPid})` : '未运行'}`);
  console.log(`  - 开机自动守护:   ${autoSt.supported ? (autoSt.enabled ? '已开启 (HKCU\\...\\Run)' : '未开启') : '当前系统不支持'}`);
}

function stopRunningDoubao() {
  spawnSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      "$procs = Get-Process -Name 'Doubao' -ErrorAction SilentlyContinue; if ($procs) { $procs | ForEach-Object { $_.CloseMainWindow() | Out-Null }; Start-Sleep -Seconds 2; Get-Process -Name 'Doubao' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue }; $dl = (Get-Date).AddSeconds(6); while ((Get-Date) -lt $dl) { if (-not (Get-Process -Name 'Doubao' -ErrorAction SilentlyContinue)) { break }; Start-Sleep -Milliseconds 300 }; Start-Sleep -Seconds 1",
    ],
    { encoding: 'utf8', timeout: 12000, windowsHide: true }
  );
}

function spawnDetachedWindows(exePath, argsArray, cwd = ROOT_DIR) {
  const quoteArg = (a) => {
    const s = String(a);
    return /[\s"]/g.test(s) ? `"${s.replace(/"/g, '\\"')}"` : s;
  };
  const cmdLine = [quoteArg(exePath), ...argsArray.map(quoteArg)].join(' ');

  if (process.platform === 'win32') {
    const b64Cmd = Buffer.from(cmdLine, 'utf8').toString('base64');
    const b64Cwd = Buffer.from(cwd, 'utf8').toString('base64');
    const psScript = `
$cmd = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${b64Cmd}'))
$wd = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${b64Cwd}'))
$si = (Get-CimClass -ClassName Win32_ProcessStartup).CimInstanceProperties | Out-Null
$startup = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ ShowWindow = [uint16]0 }
$res = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmd; CurrentDirectory = $wd; ProcessStartupInformation = $startup }
if ($res.ReturnValue -eq 0) { Write-Output $res.ProcessId } else { exit 1 }
`;
    const r = spawnSync('powershell', ['-NoProfile', '-Command', psScript], {
      encoding: 'utf8',
      timeout: 5000,
      windowsHide: true,
    });
    const pid = Number(String(r.stdout || '').trim());
    if (r.status === 0 && Number.isInteger(pid) && pid > 0) {
      return pid;
    }
  }

  const child = spawn(exePath, argsArray, {
    cwd,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.on('error', () => {});
  child.unref();
  return child.pid;
}

function launchDoubaoWithDebug(exe, port) {
  const cmdLine = `"${exe}" --remote-debugging-port=${port} --remote-allow-origins=*`;
  if (process.platform === 'win32') {
    const b64Cmd = Buffer.from(cmdLine, 'utf8').toString('base64');
    const r = spawnSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `$cmd = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${b64Cmd}')); $res = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmd }; if ($res.ReturnValue -ne 0) { exit 1 }`,
      ],
      { encoding: 'utf8', timeout: 5000, windowsHide: true }
    );
    if (r.status === 0) return;
  }
  const child = spawn(exe, [`--remote-debugging-port=${port}`, '--remote-allow-origins=*'], {
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
  });
  child.on('error', () => {});
  child.unref();
}

async function ensureDoubaoWithCdp(port, relaunch) {
  let cdpReady = await isCdpAlive(port);
  if (cdpReady) return true;

  const exe = resolveDoubaoExecutable();
  if (!exe) {
    console.error('[错误] 未找到 Doubao.exe，请先安装豆包桌面客户端。');
    process.exit(1);
  }
  const procs = getRunningDoubaoProcesses();
  if (procs.length > 0 && !relaunch) {
    console.log(`[提示] 检测到豆包正在运行但未开启调试端口 (${port})。`);
    console.log('       请运行 `node cli.js start-daemon --relaunch` 或双击「启动豆包看板.bat」。');
    process.exit(1);
  }
  if (procs.length > 0 && relaunch) {
    console.log('[1/3] 正在关闭当前豆包窗口以启用本地调试端口...');
    stopRunningDoubao();
  }
  console.log(`[2/3] 正在带调试端口 (${port}) 启动豆包...`);
  launchDoubaoWithDebug(exe, port);

  const deadline = Date.now() + 18000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 600));
    if (await isCdpAlive(port)) {
      cdpReady = true;
      break;
    }
  }
  if (!cdpReady) {
    console.error(`[错误] 等待豆包 CDP 端口 (${port}) 超时。`);
    process.exit(1);
  }
  return true;
}

async function injectAllTargetsOnce(port, bringToFront = false, daemonInfo = null, forceInject = false) {
  let injectedCount = 0;
  try {
    const targets = await httpGetJson(`http://127.0.0.1:${port}/json/list`, 1500);
    if (!Array.isArray(targets)) return 0;
    let bundleCache = null;

    for (const target of targets) {
      if (!isTargetDoubaoPage(target)) continue;
      if (!bundleCache) bundleCache = buildInjectBundle(daemonInfo);
      try {
        const didMount = await attachAndInjectTarget(target, bundleCache, forceInject, bringToFront);
        if (didMount) {
          injectedCount++;
          console.log(`[已挂载/热更新] ${target.title || '豆包'} (${target.url})`);
        }
      } catch (err) {
        console.warn(`[重试中] 挂载 ${target.url} 失败: ${err.message}`);
      }
    }
  } catch {}
  return injectedCount;
}

function makeEmptyLedger(repairRev = 0) {
  return {
    repairRev,
    daily: {},
    models: {},
    recent: [],
    totalTurns: 0,
    totalTokens: 0,
    totalChars: 0,
    tpsSum: 0,
    tpsCount: 0,
    peakTps: 0,
    ttftSum: 0,
    ttftCount: 0,
  };
}

function readSyncState() {
  const def = { settings: null, settingsUpdatedAt: 0, ledger: makeEmptyLedger(), ledgerClearedAt: 0 };
  try {
    if (!fs.existsSync(SYNC_STATE_FILE)) return def;
    const raw = JSON.parse(fs.readFileSync(SYNC_STATE_FILE, 'utf8'));
    if (raw && typeof raw === 'object') {
      return {
        settings: raw.settings && typeof raw.settings === 'object' ? raw.settings : null,
        settingsUpdatedAt: Number(raw.settingsUpdatedAt || 0),
        ledger: raw.ledger && typeof raw.ledger === 'object' ? { ...makeEmptyLedger(), ...raw.ledger } : makeEmptyLedger(),
        ledgerClearedAt: Number(raw.ledgerClearedAt || 0),
      };
    }
  } catch {}
  return def;
}

function writeSyncState(state) {
  try {
    const tmp = `${SYNC_STATE_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state), 'utf8');
    fs.renameSync(tmp, SYNC_STATE_FILE);
  } catch {}
}

function mergeSyncState(current, incoming) {
  const next = {
    settings: current.settings ? { ...current.settings } : null,
    settingsUpdatedAt: Number(current.settingsUpdatedAt || 0),
    ledger: current.ledger ? { ...makeEmptyLedger(), ...current.ledger, daily: { ...(current.ledger.daily || {}) } } : makeEmptyLedger(),
    ledgerClearedAt: Number(current.ledgerClearedAt || 0),
  };

  if (incoming && typeof incoming === 'object') {
    if (incoming.clearLedger === true) {
      next.ledger = makeEmptyLedger(4);
      next.ledgerClearedAt = Date.now();
    } else if (
      incoming.ledger &&
      typeof incoming.ledger === 'object' &&
      (!next.ledgerClearedAt || Number(incoming.ledgerUpdatedAt || Date.now()) >= next.ledgerClearedAt)
    ) {
      const curRev = Number(next.ledger?.repairRev || 0);
      const incRev = Number(incoming.ledger?.repairRev || 0);

      if (incRev >= curRev) {
        const incDaily = incoming.ledger.daily || {};
        const mergedDaily = {};
        for (const [dk, curSt] of Object.entries(next.ledger.daily || {})) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dk) || !curSt || typeof curSt !== 'object') continue;
          // On repairRev upgrade, preserve valid days absent from incoming so secondary windows never wipe another day
          if (incRev <= curRev || (!incDaily[dk] && Number(curSt.turns || 0) <= 200)) {
            mergedDaily[dk] = curSt;
          }
        }
        for (const [dk, st] of Object.entries(incDaily)) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dk) || !st || typeof st !== 'object') continue;
          const cur = mergedDaily[dk];
          const incTok = Number(st.tokens || 0);
          const curTok = Number(cur?.tokens || 0);
          const incTr = Number(st.turns || 0);
          const curTr = Number(cur?.turns || 0);
          const incPeak = Number(st.peakTps || 0);
          const curPeak = Number(cur?.peakTps || 0);
          if (
            incRev > curRev ||
            !cur ||
            incTok > curTok ||
            (incTok === curTok && (incTr > curTr || incPeak > curPeak))
          ) {
            mergedDaily[dk] = st;
          }
        }

        // Recompute aggregate totals & models from mergedDaily
        let totalTurns = 0;
        let totalTokens = 0;
        let totalChars = 0;
        let tpsSum = 0;
        let tpsCount = 0;
        let peakTps = 0;
        let ttftSum = 0;
        let ttftCount = 0;
        const mergedModels = {};
        for (const st of Object.values(mergedDaily)) {
          totalTurns += Number(st.turns || 0);
          totalTokens += Number(st.tokens || 0);
          totalChars += Number(st.chars || 0);
          tpsSum += Number(st.tpsSum || 0);
          tpsCount += Number(st.tpsCount || 0);
          peakTps = Math.max(peakTps, Number(st.peakTps || 0));
          ttftSum += Number(st.ttftSum || 0);
          ttftCount += Number(st.ttftCount || 0);
          if (st.models && typeof st.models === 'object') {
            for (const [mn, mv] of Object.entries(st.models)) {
              const acc = mergedModels[mn] || {
                turns: 0,
                tokens: 0,
                chars: 0,
                quotaCost: 0,
                tpsSum: 0,
                tpsCount: 0,
                ttftSum: 0,
                ttftCount: 0,
              };
              acc.turns += Number(mv.turns || 0);
              acc.tokens += Number(mv.tokens || 0);
              acc.chars += Number(mv.chars || 0);
              acc.quotaCost = Number(((acc.quotaCost || 0) + Number(mv.quotaCost || 0)).toFixed(2));
              acc.tpsSum += Number(mv.tpsSum || 0);
              acc.tpsCount += Number(mv.tpsCount || 0);
              acc.ttftSum += Number(mv.ttftSum || 0);
              acc.ttftCount += Number(mv.ttftCount || 0);
              mergedModels[mn] = acc;
            }
          }
        }

        // Merge recent turns deduplicated by turn hash or ts (preserve other days while upgrading repairRev)
        const recentMap = new Map();
        const incRecent = Array.isArray(incoming.ledger.recent) ? incoming.ledger.recent : [];
        const curRecent = Array.isArray(next.ledger.recent) ? next.ledger.recent : [];
        const recentPool = incRev > curRev
          ? [
              ...curRecent.map((r) =>
                r && curRev < 4 && (Number(r.tps) === 180 || Number(r.tps) === 150) ? { ...r, tps: null } : r
              ),
              ...incRecent,
            ]
          : [...curRecent, ...incRecent];
        for (const r of recentPool) {
          if (r && Number.isFinite(Number(r.ts))) {
            const rk = r.h ? `h:${r.h}` : `t:${Number(r.ts)}`;
            const prev = recentMap.get(rk);
            if (
              !prev ||
              incRev > curRev ||
              Number(r.tokens || 0) > Number(prev.tokens || 0) ||
              (Number(r.tokens || 0) === Number(prev.tokens || 0) && r.tps != null && prev.tps == null)
            ) {
              recentMap.set(rk, r);
            }
          }
        }
        const mergedRecent = Array.from(recentMap.values())
          .sort((a, b) => Number(b.ts) - Number(a.ts))
          .slice(0, 60);

        next.ledger = {
          repairRev: Math.max(curRev, incRev),
          daily: mergedDaily,
          models: mergedModels,
          recent: mergedRecent,
          totalTurns,
          totalTokens,
          totalChars,
          tpsSum,
          tpsCount,
          peakTps,
          ttftSum,
          ttftCount,
        };
      }
    }

    if (incoming.settings && typeof incoming.settings === 'object') {
      const incTs = Number(incoming.settingsUpdatedAt || 0);
      if (!next.settings || incTs >= next.settingsUpdatedAt) {
        next.settings = { ...incoming.settings };
        next.settingsUpdatedAt = incTs || Date.now();
      }
    }
  }

  return next;
}

function readJsonBody(req, maxBytes = 8192) {
  return new Promise((resolve) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      if (body.length < maxBytes) body += chunk.slice(0, maxBytes - body.length);
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

async function startControlServer(cdpPort) {
  const daemonToken = crypto.randomBytes(24).toString('hex');
  let daemonInfo = null;

  const server = http.createServer(async (req, res) => {
    const headers = {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-DBCV-Token',
      'Access-Control-Allow-Private-Network': 'true',
      'Cache-Control': 'no-store',
    };

    if (req.method === 'OPTIONS') {
      res.writeHead(204, headers);
      res.end();
      return;
    }

    const token = String(req.headers['x-dbcv-token'] || '');
    if (token !== daemonToken) {
      res.writeHead(403, headers);
      res.end(JSON.stringify({ ok: false, error: 'forbidden' }));
      return;
    }

    const urlPath = String(req.url || '').split('?')[0];
    try {
      if (req.method === 'GET' && urlPath === '/api/ping') {
        res.writeHead(200, headers);
        res.end(
          JSON.stringify({
            ok: true,
            version: readLocalVersion(),
            repo: GITHUB_REPO,
            repoUrl: GITHUB_REPO_URL,
          })
        );
        return;
      }
      if (req.method === 'POST' && urlPath === '/api/check-update') {
        const status = await checkUpdateStatus();
        res.writeHead(200, headers);
        res.end(JSON.stringify(status));
        return;
      }
      if (req.method === 'POST' && urlPath === '/api/apply-update') {
        const result = await performSelfUpdate(cdpPort, daemonInfo, true);
        res.writeHead(result.ok ? 200 : 500, headers);
        res.end(JSON.stringify(result));
        return;
      }
      if (req.method === 'GET' && urlPath === '/api/sync-state') {
        const st = readSyncState();
        res.writeHead(200, headers);
        res.end(JSON.stringify({ ok: true, ...st }));
        return;
      }
      if (req.method === 'POST' && urlPath === '/api/sync-state') {
        const body = await readJsonBody(req, 262144);
        const cur = readSyncState();
        const merged = mergeSyncState(cur, body);
        writeSyncState(merged);
        res.writeHead(200, headers);
        res.end(JSON.stringify({ ok: true, ...merged }));
        return;
      }
      if (req.method === 'GET' && urlPath === '/api/autostart') {
        const st = getAutostartStatus();
        res.writeHead(st.ok ? 200 : 500, headers);
        res.end(JSON.stringify(st));
        return;
      }
      if (req.method === 'POST' && urlPath === '/api/autostart') {
        const body = await readJsonBody(req);
        const st = setAutostartEnabled(Boolean(body?.enabled), cdpPort);
        res.writeHead(st.ok ? 200 : 500, headers);
        res.end(JSON.stringify(st));
        return;
      }
      if (req.method === 'POST' && urlPath === '/api/open-url') {
        const body = await readJsonBody(req);
        const opened = openAllowlistedGithubUrl(body?.url || GITHUB_REPO_URL);
        res.writeHead(opened ? 200 : 400, headers);
        res.end(JSON.stringify({ ok: opened, error: opened ? undefined : 'url_not_allowed' }));
        return;
      }
      res.writeHead(404, headers);
      res.end(JSON.stringify({ ok: false, error: 'not_found' }));
    } catch (err) {
      res.writeHead(500, headers);
      res.end(JSON.stringify({ ok: false, error: String(err?.message || err) }));
    }
  });

  const candidatePorts = [];
  for (let p = CONTROL_PORT_START; p <= CONTROL_PORT_START + 8; p++) candidatePorts.push(p);
  candidatePorts.push(0);

  let boundPort = null;
  for (const p of candidatePorts) {
    try {
      await new Promise((resolve, reject) => {
        const onErr = (err) => {
          server.removeListener('listening', onListen);
          reject(err);
        };
        const onListen = () => {
          server.removeListener('error', onErr);
          resolve();
        };
        server.once('error', onErr);
        server.once('listening', onListen);
        server.listen(p, '127.0.0.1');
      });
      boundPort = server.address().port;
      break;
    } catch {}
  }

  if (boundPort) {
    daemonInfo = {
      url: `http://127.0.0.1:${boundPort}`,
      token: daemonToken,
      repo: GITHUB_REPO,
      repoUrl: GITHUB_REPO_URL,
    };
  }

  return { server, daemonInfo };
}

async function runWatchLoop(port, bringToFrontOnce = false) {
  // Single-owner watcher lock: stop any stale watch instance before taking over
  const existingPid = readDaemonPid();
  if (existingPid && existingPid !== process.pid && isPidAlive(existingPid)) {
    try {
      process.kill(existingPid, 'SIGTERM');
    } catch {}
  }
  try {
    fs.writeFileSync(PID_FILE, `${process.pid}\n`, 'utf8');
  } catch {}
  const cleanupOwnPid = () => {
    try {
      if (readDaemonPid() === process.pid && fs.existsSync(PID_FILE)) {
        fs.unlinkSync(PID_FILE);
      }
    } catch {}
    process.exit(0);
  };
  process.once('SIGINT', cleanupOwnPid);
  process.once('SIGTERM', cleanupOwnPid);

  const { daemonInfo } = await startControlServer(port);
  console.log(
    `[3/3] 豆包 CDP (${port}) 已就绪${daemonInfo ? `，本地更新服务 ${daemonInfo.url}` : ''}，正在持续监听并挂载看板...`
  );

  await injectAllTargetsOnce(port, bringToFrontOnce, daemonInfo, false);
  setInterval(() => injectAllTargetsOnce(port, false, daemonInfo, false), POLL_INTERVAL_MS);
}

async function runInjectOnce(port) {
  if (!(await isCdpAlive(port))) {
    console.error(`[错误] 豆包 CDP 端口 (${port}) 未开启，请先运行 node cli.js start-daemon --relaunch。`);
    process.exit(1);
  }
  const count = await injectAllTargetsOnce(port, false, null, true);
  console.log(`[热注入完成] 已刷新 ${count} 个豆包目标窗口 (v${readLocalVersion()})。`);
}

async function runWatch(port, relaunch, focus = false) {
  await ensureDoubaoWithCdp(port, relaunch);
  await runWatchLoop(port, focus);
}

async function runStartDaemon(port, relaunch, focus = false) {
  stopDaemonIfRunning();
  await ensureDoubaoWithCdp(port, relaunch);

  const watchArgs = [__filename, 'watch', '--port', String(port)];
  if (focus) watchArgs.push('--focus');
  const pid = spawnDetachedWindows(process.execPath, watchArgs, ROOT_DIR);
  fs.writeFileSync(PID_FILE, `${pid}\n`, 'utf8');
  // Wait briefly for daemon startup & first injection
  await new Promise((r) => setTimeout(r, 900));
  console.log(`[3/3] 后台静默守护已启动 (PID ${pid})，豆包 CDP 端口 ${port} 已就绪！`);
}

async function runCheckUpdateCli() {
  const st = await checkUpdateStatus();
  console.log('豆包额度与上下文看板 · GitHub 更新检测:');
  console.log(`  - GitHub 仓库:  ${st.repoUrl}`);
  console.log(`  - 当前本地版本: v${st.currentVersion}${st.localCommit ? ` (${st.branch || 'main'} @ ${st.localCommit})` : ''}`);
  console.log(`  - GitHub 最新版: v${st.latestVersion}${st.remoteCommit ? ` (origin/main @ ${st.remoteCommit})` : ''}`);
  if (st.behindCount > 0) console.log(`  - 落后提交数:   ${st.behindCount} 个提交`);
  if (st.apiError) console.log(`  - Release API:  ${st.apiError}`);
  console.log(`  - 更新状态:     ${st.hasUpdate ? '发现可用更新（运行 node cli.js update 一键更新）' : '已是最新版本'}`);
}

async function runUpdateCli(port) {
  console.log(`正在从 ${GITHUB_REPO_URL} 拉取最新版本...`);
  const res = await performSelfUpdate(port, null, false);
  if (!res.ok) {
    console.error(`[更新失败] ${res.error}`);
    process.exit(1);
  }
  console.log(`[更新完成] v${res.prevVersion} -> v${res.newVersion}${res.newCommit ? ` (@ ${res.newCommit})` : ''} (方式: ${res.method})`);
  if (readDaemonPid()) {
    await runStartDaemon(port, false, false);
  }
}

function runAutostartCli(subcmd, port) {
  const action = String(subcmd || 'status').toLowerCase();
  if (action === 'on' || action === 'enable') {
    const st = setAutostartEnabled(true, port);
    if (!st.ok) {
      console.error(`[开机自启设置失败] ${st.error || '未知错误'}`);
      process.exit(1);
    }
    console.log('[开机自启] 已开启 Windows 当前用户开机静默守护 (HKCU\\...\\Run -> .autostart.vbs)。');
    return;
  }
  if (action === 'off' || action === 'disable') {
    const st = setAutostartEnabled(false, port);
    if (!st.ok) {
      console.error(`[开机自启关闭失败] ${st.error || '未知错误'}`);
      process.exit(1);
    }
    console.log('[开机自启] 已关闭并清理 Windows 开机启动项。');
    return;
  }
  const st = getAutostartStatus();
  if (!st.supported) {
    console.log('[开机自启] 当前操作系统暂不支持 Windows 注册表自启管理。');
  } else {
    console.log(`[开机自启] 当前状态: ${st.enabled ? '已开启 (HKCU\\...\\Run)' : '未开启'}`);
  }
}

(async () => {
  const { cmd, subcmd, port, relaunch, focus } = parseArgs(process.argv);
  if (cmd === 'check' || cmd === 'status') {
    await runCheck(port);
  } else if (cmd === 'watch') {
    await runWatch(port, relaunch, focus);
  } else if (cmd === 'start-daemon') {
    await runStartDaemon(port, relaunch, focus);
  } else if (cmd === 'inject') {
    await runInjectOnce(port);
  } else if (cmd === 'stop') {
    const res = stopDaemonIfRunning();
    console.log(res.stopped ? `已停止后台守护进程 (PID ${res.pid})` : '当前没有运行中的后台守护进程。');
  } else if (cmd === 'autostart') {
    runAutostartCli(subcmd, port);
  } else if (cmd === 'check-update') {
    await runCheckUpdateCli();
  } else if (cmd === 'update') {
    await runUpdateCli(port);
  } else {
    printHelp();
  }
})();
