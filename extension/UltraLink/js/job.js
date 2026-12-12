/*
 * Ultra Link — exécution d'un transfert.
 * VALIDATING → EXPORTING → ENSURING_TARGET → DELIVERING → AWAITING_ACK → DONE
 */
(function (UL) {
  'use strict';

  const ALIVE_MAX_AGE = 8000;
  const LAUNCH_TIMEOUT = 180000;
  const RUNNING_NO_RECEIVER_TIMEOUT = 15000;
  const PROJECT_WAIT_TIMEOUT = 60000;
  const ACK_TIMEOUT = 120000;

  const EXT = { PNG_EXPORT: 'png', FRAME_PNG: 'png', RENDER_MOV: 'mov', AME_QUEUE: 'mp4', PRPROJ: 'prproj' };
  const WAIT_FOR_FILE = { PNG_EXPORT: true, FRAME_PNG: true, PRPROJ: true };
  const EXPORT_LABEL = {
    PNG_EXPORT: 'Export PNG…',
    FRAME_PNG: 'Capture de l\'image courante…',
    SOURCE_FILE: 'Lecture du fichier source…',
    RENDER_MOV: 'Rendu de la composition (After Effects est bloqué pendant le rendu)…',
    AME_QUEUE: 'Envoi vers Media Encoder…',
    PRPROJ: 'Export de la séquence en projet Premiere Pro…',
  };

  function newJobId() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' +
      pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + '-' +
      Math.random().toString(16).slice(2, 6);
  }

  const isFresh = (alive) => !!alive && Date.now() - alive.time < ALIVE_MAX_AGE;

  class JobRunner {
    /**
     * @param {{hostId:string, target:string, selection:object, options:object, onUpdate:function}} ctx
     */
    constructor(ctx) {
      this.ctx = ctx;
      this.cancelled = false;
      this.job = null;
    }

    cancel() {
      this.cancelled = true;
    }

    check() {
      if (this.cancelled) throw new UL.ULError('E_CANCELLED', 'Transfert annulé.');
    }

    update(text) {
      if (this.ctx.onUpdate) this.ctx.onUpdate(text);
    }

    async run() {
      const { hostId, target, selection, options } = this.ctx;
      const name = UL.Rules.NAMES[target];

      // VALIDATING
      const rule = UL.Rules.availability(selection, options)[target];
      if (!rule.enabled) throw new UL.ULError('E_INCOMPATIBLE', rule.reason);

      const job = (this.job = {
        id: newJobId(),
        createdAt: new Date().toISOString(),
        source: hostId,
        target,
        mode: rule.mode,
        selection,
        options: Object.assign({}, options),
        payload: {},
      });
      if (EXT[job.mode]) job.payload.outPath = UL.Cache.mediaFile(job, EXT[job.mode]);
      UL.Cache.log('Job ' + job.id + ' ' + hostId + ' → ' + target + ' (' + job.mode + ')');

      // EXPORTING
      this.update(EXPORT_LABEL[job.mode] || 'Export…');
      const exported = await UL.HostBridge.call('ul_export', job);
      job.payload.files = exported.files || [];
      if (exported.trim) job.payload.trim = exported.trim;
      if (!job.payload.files.length) throw new UL.ULError('E_EXPORT_FAILED', 'Aucun fichier produit.');
      if (WAIT_FOR_FILE[job.mode]) {
        job.payload.files[0] = await UL.Cache.waitForFile(job.payload.files[0], 30000, () => this.check());
      }

      if (target === 'AME') {
        return { message: 'Ajouté à la file d\'attente de Media Encoder.' };
      }
      this.check();

      // ENSURING_TARGET
      await this.ensureTarget(target, name);
      this.check();

      // DELIVERING / AWAITING_ACK
      this.update('Import dans ' + name + '…');
      UL.Transport.send(job);
      const ack = await UL.Transport.waitAck(job.id, ACK_TIMEOUT, () => {
        if (this.cancelled && UL.Transport.retract(job)) this.check();
      });
      if (!ack.ok) throw new UL.ULError(ack.error.code, ack.error.message);

      const data = ack.data || {};
      return {
        message: 'Importé dans ' + name + (data.placed ? ' et placé.' : '.'),
        warning: data.warning || null,
      };
    }

    async ensureTarget(target, name) {
      let alive = UL.Cache.readAlive(target);
      if (isFresh(alive) && alive.projectOpen) return;

      let timeout;
      let launched = false;
      if (isFresh(alive)) {
        timeout = PROJECT_WAIT_TIMEOUT;
      } else if (await UL.Launcher.isRunning(target)) {
        timeout = RUNNING_NO_RECEIVER_TIMEOUT;
      } else {
        this.update('Lancement de ' + name + '…');
        try {
          UL.Launcher.launch(target);
        } catch (e) {
          // Plan B : laisser BridgeTalk trouver l'application.
          try {
            await UL.HostBridge.call('ul_btLaunch', UL.Launcher.APPS[target].bt);
          } catch (e2) {
            throw e;
          }
        }
        launched = true;
        timeout = LAUNCH_TIMEOUT;
      }

      const start = Date.now();
      for (;;) {
        this.check();
        alive = UL.Cache.readAlive(target);
        if (isFresh(alive) && alive.projectOpen) return;

        const elapsed = Date.now() - start;
        if (elapsed > timeout) {
          if (isFresh(alive)) {
            throw new UL.ULError('E_NO_PROJECT', 'Ouvre ou crée un projet dans ' + name + ', puis réessaie.');
          }
          if (launched) {
            throw new UL.ULError('E_LAUNCH_TIMEOUT', name + ' ne répond pas après ' + Math.round(timeout / 1000) + ' s.');
          }
          throw new UL.ULError('E_NO_RECEIVER', name + ' est ouvert mais Ultra Link n\'y répond pas. ' +
            'Ouvre le panneau dans ' + name + ' (Fenêtre > Extensions > Ultra Link), puis réessaie.');
        }

        const secs = Math.round(elapsed / 1000);
        if (isFresh(alive)) this.update('En attente d\'un projet ouvert dans ' + name + '… ' + secs + ' s');
        else if (launched) this.update('Lancement de ' + name + '… ' + secs + ' s');
        else this.update('Connexion à ' + name + '… ' + secs + ' s');
        await UL.sleep(1000);
      }
    }
  }

  UL.JobRunner = JobRunner;
})(window.UL);
