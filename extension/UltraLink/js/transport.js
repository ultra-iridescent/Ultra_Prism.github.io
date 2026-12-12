/*
 * Ultra Link — transport par fichiers.
 * Côté émetteur : dépôt d'un job dans inbox/<cible>/ puis attente de l'accusé.
 * Côté récepteur : traitement de la boîte de réception de l'application courante.
 */
(function (UL) {
  'use strict';

  const fs = UL.node('fs');
  const path = UL.node('path');

  const jobFile = (job) => path.join(UL.Cache.inboxDir(job.target), job.id + '.json');

  const Transport = {
    send(job) {
      UL.Cache.writeJsonAtomic(jobFile(job), job);
    },

    /** Retire un job pas encore pris en charge. @returns {boolean} true si retiré à temps. */
    retract(job) {
      try {
        fs.unlinkSync(jobFile(job));
        return true;
      } catch (e) {
        return false;
      }
    },

    async waitAck(id, timeoutMs, check) {
      const file = UL.Cache.ackFile(id);
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        if (check) check();
        const ack = UL.Cache.readJson(file);
        if (ack) {
          try { fs.unlinkSync(file); } catch (e) { /* purgé plus tard */ }
          return ack;
        }
        await UL.sleep(400);
      }
      throw new UL.ULError('E_ACK_TIMEOUT', 'L\'application cible n\'a pas confirmé l\'import.');
    },
  };

  /* ---------------------------------------------------------------------- */

  const Receiver = {
    started: false,
    busy: false,

    start(hostId) {
      if (this.started) return;
      this.started = true;
      this.hostId = hostId;
      this.heartbeat();
      setInterval(() => this.heartbeat(), 3000);
      setInterval(() => this.poll(), 1000);
      UL.Cache.log('Récepteur actif dans ' + hostId + ' (' + UL.CEP.extensionId() + ')');
    },

    async heartbeat() {
      let info;
      try {
        info = await UL.HostBridge.call('ul_ping');
      } catch (e) {
        info = { projectOpen: false, error: e.message };
      }
      try {
        UL.Cache.writeAlive(this.hostId, Object.assign({ time: Date.now(), pid: process.pid }, info));
      } catch (e) { /* réessai au prochain battement */ }
    },

    async poll() {
      if (this.busy) return;
      const dir = UL.Cache.inboxDir(this.hostId);
      let names;
      try {
        names = fs.readdirSync(dir).filter((n) => n.endsWith('.json')).sort();
      } catch (e) {
        return;
      }
      if (!names.length) return;
      this.busy = true;
      try {
        for (const n of names) await this.handle(path.join(dir, n));
      } finally {
        this.busy = false;
      }
    },

    async handle(file) {
      // Le renommage est atomique : si le panneau et le récepteur tournent tous les deux,
      // un seul des deux prend le job.
      const claimed = file + '.processing';
      try {
        fs.renameSync(file, claimed);
      } catch (e) {
        return;
      }
      let job = null;
      let ack;
      try {
        job = JSON.parse(fs.readFileSync(claimed, 'utf8'));
        UL.Cache.log('Import ' + job.id + ' (' + job.source + ' → ' + job.target + ', ' + job.mode + ')');
        const data = await UL.HostBridge.call('ul_import', job);
        ack = { id: job.id, ok: true, data };
        UL.HostBridge.call('ul_focus').catch(() => {});
      } catch (e) {
        ack = {
          id: job ? job.id : path.basename(file, '.json'),
          ok: false,
          error: { code: e.code || 'E_IMPORT_FAILED', message: e.message },
        };
        UL.Cache.log('Échec import : ' + e.message);
      }
      try { UL.Cache.writeJsonAtomic(UL.Cache.ackFile(ack.id), ack); } catch (e) { /* l'émetteur expirera */ }
      try { fs.unlinkSync(claimed); } catch (e) { /* déjà supprimé */ }
    },
  };

  UL.Transport = Transport;
  UL.Receiver = Receiver;
})(window.UL);
