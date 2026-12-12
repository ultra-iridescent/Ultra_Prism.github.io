/*
 * Ultra Link — dossier cache, journal et fichiers d'échange.
 *
 * ~/Documents/UltraLink_Cache/
 *   media/AAAA-MM-JJ/   médias exportés (jamais purgés automatiquement)
 *   tmp/                fichiers temporaires (purge > 24 h)
 *   inbox/<APP>/        jobs en attente pour chaque application cible
 *   outbox/             accusés de réception + fichiers <APP>.alive.json
 *   log.txt
 */
(function (UL) {
  'use strict';

  const fs = UL.node('fs');
  const path = UL.node('path');
  const os = UL.node('os');

  const ROOT = path.join(os.homedir(), 'Documents', 'UltraLink_Cache');
  const DIR = {
    media: path.join(ROOT, 'media'),
    tmp: path.join(ROOT, 'tmp'),
    inbox: path.join(ROOT, 'inbox'),
    outbox: path.join(ROOT, 'outbox'),
  };
  const LOG = path.join(ROOT, 'log.txt');
  const APPS = ['PHXS', 'PPRO', 'AEFT'];
  const HOUR = 3600 * 1000;

  function mkdir(p) {
    fs.mkdirSync(p, { recursive: true });
  }

  function ensure() {
    Object.values(DIR).forEach(mkdir);
    APPS.forEach((a) => mkdir(path.join(DIR.inbox, a)));
  }

  function sanitize(name) {
    const clean = String(name || 'media')
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, '_')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);
    return clean || 'media';
  }

  function today() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function mediaFile(job, ext) {
    const dir = path.join(DIR.media, today());
    mkdir(dir);
    return path.join(dir, job.id + '_' + sanitize(job.selection && job.selection.label) + '.' + ext);
  }

  function purgeDir(dir, maxAgeMs, keep) {
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { return; }
    const now = Date.now();
    names.forEach((n) => {
      if (keep && keep(n)) return;
      const p = path.join(dir, n);
      try {
        const st = fs.statSync(p);
        if (st.isFile() && now - st.mtimeMs > maxAgeMs) fs.unlinkSync(p);
      } catch (e) { /* fichier déjà supprimé ou verrouillé */ }
    });
  }

  function purge() {
    purgeDir(DIR.tmp, 24 * HOUR);
    purgeDir(DIR.outbox, HOUR, (n) => n.endsWith('.alive.json'));
    APPS.forEach((a) => purgeDir(path.join(DIR.inbox, a), HOUR));
  }

  function log(message) {
    try {
      try {
        if (fs.statSync(LOG).size > 1024 * 1024) fs.renameSync(LOG, path.join(ROOT, 'log.1.txt'));
      } catch (e) { /* pas encore de journal */ }
      fs.appendFileSync(LOG, new Date().toISOString() + ' ' + message + '\n');
    } catch (e) { /* le journal ne doit jamais casser le flux */ }
  }

  function writeJsonAtomic(file, obj) {
    const tmp = file + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), 'utf8');
    fs.renameSync(tmp, file);
  }

  function readJson(file) {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; }
  }

  /** Attend qu'un fichier existe et que sa taille soit stable (exports asynchrones). */
  async function waitForFile(p, timeoutMs, check) {
    const candidates = [p, p + '.png'];
    const start = Date.now();
    let lastSize = -1;
    while (Date.now() - start < timeoutMs) {
      if (check) check();
      for (const c of candidates) {
        try {
          const size = fs.statSync(c).size;
          if (size > 0 && size === lastSize) return c;
          lastSize = size;
        } catch (e) { /* pas encore là */ }
      }
      await UL.sleep(300);
    }
    throw new UL.ULError('E_EXPORT_FAILED', 'Le fichier exporté n\'est pas apparu : ' + p);
  }

  const aliveFile = (app) => path.join(DIR.outbox, app + '.alive.json');
  const ackFile = (id) => path.join(DIR.outbox, id + '.ack.json');

  function openRoot() {
    ensure();
    const cp = UL.node('child_process');
    const cmd = UL.CEP.isWin ? 'explorer' : 'open';
    cp.spawn(cmd, [ROOT], { detached: true, stdio: 'ignore' }).unref();
  }

  UL.Cache = {
    ROOT,
    DIR,
    ensure,
    purge,
    log,
    sanitize,
    mediaFile,
    waitForFile,
    writeJsonAtomic,
    readJson,
    openRoot,
    inboxDir: (app) => path.join(DIR.inbox, app),
    writeAlive: (app, data) => writeJsonAtomic(aliveFile(app), data),
    readAlive: (app) => readJson(aliveFile(app)),
    ackFile,
  };
})(window.UL);
