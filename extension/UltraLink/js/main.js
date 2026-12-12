/*
 * Ultra Link — contrôleur du panneau.
 */
(function (UL) {
  'use strict';

  const { CEP, Rules, Cache, Launcher, HostBridge, Receiver, JobRunner } = UL;
  const $ = (id) => document.getElementById(id);

  const OPTIONS_KEY = 'ultralink.options';
  const DEFAULT_OPTIONS = {
    frameCapture: false,
    placeInTarget: true,
    psWholeDocument: false,
    amePresetPath: '',
    aeOutputTemplate: '',
    ameStart: false,
  };

  const KIND = {
    NONE: { icon: 'i-none', label: '' },
    IMAGE: { icon: 'i-image', label: 'Image' },
    VIDEO: { icon: 'i-video', label: 'Clip vidéo' },
    SEQUENCE: { icon: 'i-sequence', label: 'Séquence' },
    COMP: { icon: 'i-comp', label: 'Composition' },
    MULTI: { icon: 'i-multi', label: 'Sélection multiple' },
  };

  const APP_LOGO = {
    PHXS: 'img/apps/photoshop.png',
    PPRO: 'img/apps/premiere.png',
    AEFT: 'img/apps/after-effects.png',
    AME: 'img/apps/media-encoder.png',
  };

  const HOST_ROLE = {
    PHXS: 'depuis Photoshop',
    PPRO: 'depuis Premiere Pro',
    AEFT: 'depuis After Effects',
  };

  const PS_EVENTS = [
    1936483188, // 'slct'
    1298866208, // 'Mk  '
    1332768288, // 'Opn '
    1131180832, // 'Cls '
  ];

  const state = {
    hostId: CEP.hostId(),
    selection: null,
    selectionKey: '',
    options: loadOptions(),
    appStatus: {},
    runner: null,
  };

  /* -------------------------------------------------------------- options */

  function loadOptions() {
    try {
      return Object.assign({}, DEFAULT_OPTIONS, JSON.parse(localStorage.getItem(OPTIONS_KEY) || '{}'));
    } catch (e) {
      return Object.assign({}, DEFAULT_OPTIONS);
    }
  }

  function saveOptions() {
    try { localStorage.setItem(OPTIONS_KEY, JSON.stringify(state.options)); } catch (e) { /* non bloquant */ }
  }

  function bindOptions() {
    const checks = { 'opt-frame': 'frameCapture', 'opt-place': 'placeInTarget', 'opt-psdoc': 'psWholeDocument', 'opt-amestart': 'ameStart' };
    Object.keys(checks).forEach((id) => {
      const key = checks[id];
      $(id).checked = !!state.options[key];
      $(id).addEventListener('change', (e) => {
        state.options[key] = e.target.checked;
        saveOptions();
        render();
      });
    });
    const texts = { 'opt-preset': 'amePresetPath', 'opt-aetemplate': 'aeOutputTemplate' };
    Object.keys(texts).forEach((id) => {
      const key = texts[id];
      $(id).value = state.options[key] || '';
      $(id).addEventListener('change', (e) => {
        state.options[key] = e.target.value.trim();
        saveOptions();
      });
    });
    $('btn-preset').addEventListener('click', () => {
      const fsApi = window.cep && window.cep.fs;
      if (!fsApi || !fsApi.showOpenDialog) return;
      const res = fsApi.showOpenDialog(false, false, 'Choisir un preset Media Encoder', '', ['epr']);
      if (res && !res.err && res.data && res.data.length) {
        state.options.amePresetPath = res.data[0];
        $('opt-preset').value = res.data[0];
        saveOptions();
      }
    });
  }

  /* --------------------------------------------------------------- statut */

  function setStatus(text, kind) {
    $('status-text').textContent = text;
    $('status').dataset.kind = kind || 'info';
  }

  /* ------------------------------------------------------------ sélection */

  async function refreshSelection() {
    if (state.runner || !HostBridge.ready) return;
    try {
      const sel = await HostBridge.call('ul_getSelection');
      const key = JSON.stringify(sel);
      if (key !== state.selectionKey) {
        state.selection = sel;
        state.selectionKey = key;
        render();
      }
    } catch (e) {
      state.selection = { app: state.hostId, kind: 'NONE', label: 'Sélection illisible : ' + e.message };
      state.selectionKey = '';
      render();
    }
  }

  let soonTimer = null;
  function refreshSelectionSoon() {
    clearTimeout(soonTimer);
    soonTimer = setTimeout(refreshSelection, 300);
  }

  function registerPhotoshopEvents() {
    const env = CEP.hostEnv();
    CEP.on('com.adobe.PhotoshopJSONCallback' + CEP.extensionId(), refreshSelectionSoon);
    CEP.dispatch({
      type: 'com.adobe.PhotoshopRegisterEvent',
      appId: env ? env.appId : '',
      data: PS_EVENTS.join(','),
    });
  }

  /* ------------------------------------------------------ état des cibles */

  async function refreshAppStatus() {
    let running = new Set();
    try { running = await Launcher.runningApps(); } catch (e) { /* inconnu */ }
    const status = {};
    Rules.TARGETS.forEach((t) => {
      const alive = t === 'AME' ? null : Cache.readAlive(t);
      const fresh = alive && Date.now() - alive.time < 8000;
      if (t === state.hostId) status[t] = 'source';
      else if (fresh) status[t] = alive.projectOpen ? 'ready' : 'noproject';
      else if (running.has(t)) status[t] = t === 'AME' ? 'ready' : 'open';
      else status[t] = 'closed';
    });
    if (JSON.stringify(status) !== JSON.stringify(state.appStatus)) {
      state.appStatus = status;
      render();
    }
  }

  const STATUS_LABEL = {
    source: 'Source',
    ready: 'Prête',
    noproject: 'Sans projet',
    open: 'Ouverte',
    closed: 'Fermée',
  };
  const STATUS_HINT = {
    noproject: 'Aucun projet ouvert : Ultra Link attendra que tu en ouvres un.',
    open: 'Ouverte, mais le récepteur Ultra Link ne répond pas encore.',
    closed: 'Sera lancée automatiquement.',
  };

  /* ---------------------------------------------------------------- rendu */

  function formatDuration(sec) {
    if (!(sec > 0)) return '';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function renderSelection(sel) {
    const kind = KIND[(sel && sel.kind) || 'NONE'] || KIND.NONE;
    $('sel-icon').firstElementChild.setAttribute('href', '#' + kind.icon);
    $('sel-label').textContent = (sel && sel.label) || 'Rien de sélectionné';
    const meta = [];
    if (kind.label) meta.push(kind.label);
    if (sel && sel.width && sel.height) meta.push(sel.width + '×' + sel.height);
    if (sel && sel.fps) meta.push(sel.fps + ' i/s');
    if (sel && sel.kind !== 'IMAGE') {
      const d = sel && sel.outPointSec > sel.inPointSec ? sel.outPointSec - sel.inPointSec : sel && sel.durationSec;
      if (d) meta.push(formatDuration(d));
    }
    $('sel-meta').textContent = meta.join(' · ');
  }

  function renderTargets(avail) {
    const box = $('targets');
    box.textContent = '';
    Rules.TARGETS.forEach((t) => {
      const rule = avail[t];
      const status = state.appStatus[t] || '';
      const btn = document.createElement('button');
      btn.className = 'target';
      btn.dataset.status = status;
      btn.disabled = !rule.enabled || !!state.runner;
      const hint = [rule.reason, rule.enabled ? STATUS_HINT[status] : null].filter(Boolean).join('\n');
      btn.title = hint || 'Envoyer vers ' + Rules.NAMES[t];

      const logo = document.createElement('img');
      logo.className = 'target__logo';
      logo.src = APP_LOGO[t];
      logo.alt = '';
      const name = document.createElement('span');
      name.className = 'target__name';
      name.textContent = Rules.NAMES[t];
      const st = document.createElement('span');
      st.className = 'target__state';
      st.textContent = status === 'source' ? STATUS_LABEL.source : rule.enabled ? STATUS_LABEL[status] || '…' : 'Indisponible';

      btn.append(logo, name, st);
      btn.addEventListener('click', () => runJob(t));
      box.appendChild(btn);
    });
  }

  function render() {
    const sel = state.selection;
    renderSelection(sel);
    $('opt-frame-row').hidden = !Rules.canFrameCapture(sel);
    $('opt-psdoc-row').hidden = !(sel && sel.app === 'PHXS' && sel.kind === 'IMAGE');
    renderTargets(Rules.availability(sel, state.options));
  }

  /* ------------------------------------------------------------ transfert */

  async function runJob(target) {
    if (state.runner) return;
    await refreshSelection();
    const runner = new JobRunner({
      hostId: state.hostId,
      target,
      selection: state.selection,
      options: state.options,
      onUpdate: (text) => setStatus(text, 'busy'),
    });
    state.runner = runner;
    $('btn-cancel').hidden = false;
    render();
    try {
      const res = await runner.run();
      if (res.warning) setStatus(res.message + ' ' + res.warning, 'warn');
      else setStatus(res.message, 'ok');
    } catch (e) {
      Cache.log('Erreur ' + (e.code || '') + ' : ' + e.message);
      setStatus(e.code === 'E_CANCELLED' ? 'Transfert annulé.' : e.message, e.code === 'E_CANCELLED' ? 'info' : 'error');
    } finally {
      state.runner = null;
      $('btn-cancel').hidden = true;
      render();
      refreshAppStatus();
    }
  }

  /* ---------------------------------------------------------- démarrage */

  async function start() {
    $('brand-host').textContent = HOST_ROLE[state.hostId] || 'Passerelle Adobe';

    $('btn-refresh').addEventListener('click', () => { state.selectionKey = ''; refreshSelection(); });
    $('btn-cache').addEventListener('click', () => Cache.openRoot());
    $('btn-cancel').addEventListener('click', () => {
      if (state.runner) {
        state.runner.cancel();
        setStatus('Annulation…', 'busy');
      }
    });
    bindOptions();

    try {
      Cache.ensure();
      Cache.purge();
    } catch (e) {
      setStatus('Dossier cache inaccessible : ' + e.message, 'error');
      return;
    }

    try {
      await HostBridge.init(state.hostId);
    } catch (e) {
      Cache.log('Init : ' + e.message);
      setStatus(e.message, 'error');
      render();
      return;
    }

    // Le panneau sert aussi de récepteur si l'extension invisible n'a pas démarré.
    Receiver.start(state.hostId);

    if (state.hostId === 'PHXS') registerPhotoshopEvents();
    window.addEventListener('focus', refreshSelectionSoon);

    await refreshSelection();
    await refreshAppStatus();
    render();
    setStatus('Prêt.', 'info');

    setInterval(() => { if (!document.hidden) refreshSelection(); }, 2000);
    setInterval(refreshAppStatus, 4000);
  }

  start();
})(window.UL);
