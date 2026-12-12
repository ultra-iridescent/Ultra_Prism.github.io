/*
 * Ultra Link — détection des processus et lancement des applications (Node).
 */
(function (UL) {
  'use strict';

  const fs = UL.node('fs');
  const path = UL.node('path');
  const cp = UL.node('child_process');
  const isWin = UL.CEP.isWin;

  const APPS = {
    PHXS: {
      bt: 'photoshop',
      dir: /^Adobe Photoshop(?: (\d{4}))?$/,
      winExe: 'Photoshop.exe',
      winProc: 'photoshop.exe',
      macProc: /Adobe Photoshop[^/]*\.app\/Contents\/MacOS\//,
    },
    PPRO: {
      bt: 'premierepro',
      dir: /^Adobe Premiere Pro(?: (\d{4}))?$/,
      winExe: 'Adobe Premiere Pro.exe',
      winProc: 'adobe premiere pro.exe',
      macProc: /Adobe Premiere Pro[^/]*\.app\/Contents\/MacOS\//,
    },
    AEFT: {
      bt: 'aftereffects',
      dir: /^Adobe After Effects(?: (\d{4}))?$/,
      winExe: 'Support Files\\AfterFX.exe',
      winProc: 'afterfx.exe',
      macProc: /Adobe After Effects[^/]*\.app\/Contents\/MacOS\//,
    },
    AME: {
      bt: 'ame',
      dir: /^Adobe Media Encoder(?: (\d{4}))?$/,
      winExe: 'Adobe Media Encoder.exe',
      winProc: 'adobe media encoder.exe',
      macProc: /Adobe Media Encoder[^/]*\.app\/Contents\/MacOS\//,
    },
  };

  function execFile(cmd, args) {
    return new Promise((resolve) => {
      cp.execFile(cmd, args, { windowsHide: true, maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => {
        resolve(err ? '' : String(stdout));
      });
    });
  }

  /** @returns {Promise<Set<string>>} identifiants des applications en cours d'exécution */
  async function runningApps() {
    const running = new Set();
    if (isWin) {
      const out = await execFile('tasklist', ['/FO', 'CSV', '/NH']);
      const names = new Set(out.split(/\r?\n/).map((l) => (l.split('","')[0] || '').replace(/^"/, '').toLowerCase()));
      Object.keys(APPS).forEach((id) => { if (names.has(APPS[id].winProc)) running.add(id); });
    } else {
      const out = await execFile('ps', ['-axo', 'comm']);
      Object.keys(APPS).forEach((id) => { if (APPS[id].macProc.test(out)) running.add(id); });
    }
    return running;
  }

  async function isRunning(id) {
    return (await runningApps()).has(id);
  }

  /** Cherche l'installation de l'année la plus récente. */
  function findInstall(id) {
    const app = APPS[id];
    const candidates = [];
    if (isWin) {
      const roots = [process.env.ProgramW6432, process.env.ProgramFiles, 'C:\\Program Files']
        .filter(Boolean)
        .map((r) => path.join(r, 'Adobe'));
      new Set(roots).forEach((root) => {
        let names = [];
        try { names = fs.readdirSync(root); } catch (e) { return; }
        names.forEach((n) => {
          const m = app.dir.exec(n);
          if (!m) return;
          const exe = path.join(root, n, app.winExe);
          if (fs.existsSync(exe)) candidates.push({ year: m[1] ? +m[1] : 0, target: exe });
        });
      });
    } else {
      let names = [];
      try { names = fs.readdirSync('/Applications'); } catch (e) { /* rien */ }
      names.forEach((n) => {
        const m = app.dir.exec(n);
        if (!m) return;
        const bundle = path.join('/Applications', n, n + '.app');
        if (fs.existsSync(bundle)) candidates.push({ year: m[1] ? +m[1] : 0, target: bundle });
      });
    }
    candidates.sort((a, b) => b.year - a.year);
    return candidates.length ? candidates[0].target : null;
  }

  function launch(id) {
    const target = findInstall(id);
    if (!target) {
      throw new UL.ULError('E_APP_NOT_FOUND', UL.Rules.NAMES[id] + ' est introuvable dans le dossier d\'installation par défaut.');
    }
    const child = isWin
      ? cp.spawn(target, [], { detached: true, stdio: 'ignore', cwd: path.dirname(target) })
      : cp.spawn('open', ['-a', target], { detached: true, stdio: 'ignore' });
    child.unref();
    UL.Cache.log('Lancement de ' + id + ' : ' + target);
    return target;
  }

  UL.Launcher = { APPS, runningApps, isRunning, findInstall, launch };
})(window.UL);
