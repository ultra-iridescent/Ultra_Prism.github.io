/*
 * Ultra Link — extension invisible : charge les scripts hôte et démarre le récepteur.
 */
(function (UL) {
  'use strict';

  async function start() {
    const hostId = UL.CEP.hostId();
    try {
      UL.Cache.ensure();
      await UL.HostBridge.init(hostId);
      UL.Receiver.start(hostId);
    } catch (e) {
      UL.Cache.log('Récepteur ' + hostId + ' : échec du démarrage — ' + e.message);
    }
  }

  start();
})(window.UL);
