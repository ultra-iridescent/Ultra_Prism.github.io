/*
 * Ultra Link — règles de compatibilité.
 * Fonction pure, sans dépendance Adobe : testable avec `node tests/rules.test.js`.
 */
(function () {
  'use strict';

  const TARGETS = ['PHXS', 'PPRO', 'AEFT', 'AME'];
  const NAMES = { PHXS: 'Photoshop', PPRO: 'Premiere Pro', AEFT: 'After Effects', AME: 'Media Encoder' };
  const SHORT = { PHXS: 'Ps', PPRO: 'Pr', AEFT: 'Ae', AME: 'Me' };

  const on = (mode, note) => ({ enabled: true, mode, reason: note || null });
  const off = (reason) => ({ enabled: false, mode: null, reason });

  const FRAME_HINT = 'Photoshop n\'accepte que des images : coche « Capturer l\'image courante ».';
  const UNCHECK_FRAME = 'Décoche « Capturer l\'image courante » pour envoyer la vidéo.';

  /** L'option « image courante » a-t-elle un sens pour cette sélection ? */
  function canFrameCapture(sel) {
    if (!sel) return false;
    if (sel.app === 'PPRO') return ['VIDEO', 'SEQUENCE', 'MULTI'].includes(sel.kind) && !!sel.sequenceName;
    if (sel.app === 'AEFT') return ['VIDEO', 'COMP'].includes(sel.kind) && !!sel.compName;
    return false;
  }

  function fromPhotoshop(target) {
    if (target === 'AEFT' || target === 'PPRO') return on('PNG_EXPORT');
    return off('Media Encoder n\'encode pas les images fixes de Photoshop.');
  }

  function fromPremiere(sel, target, frame) {
    if (target === 'PHXS') return frame ? on('FRAME_PNG') : off(FRAME_HINT);
    if (target === 'AME') {
      return sel.sequenceName
        ? on('AME_QUEUE', 'Envoie la séquence active « ' + sel.sequenceName + ' ».')
        : off('Aucune séquence active.');
    }
    if (target === 'AEFT') {
      if (frame) return off(UNCHECK_FRAME);
      if (sel.kind === 'VIDEO') {
        return sel.hasSourceFile
          ? on('SOURCE_FILE')
          : on('PRPROJ', 'Ce clip n\'a pas de fichier source : la séquence active entière sera envoyée.');
      }
      // Séquence ou sélection multiple : la séquence active entière passe par un projet .prproj.
      return on('PRPROJ', sel.kind === 'MULTI'
        ? 'Plusieurs clips : c\'est la séquence active entière « ' + sel.sequenceName + ' » qui sera envoyée.'
        : 'La séquence est importée dans After Effects comme projet Premiere Pro.');
    }
    return off('Cible non prise en charge.');
  }

  function fromAfterEffects(sel, target, frame) {
    if (target === 'PHXS') {
      if (sel.kind === 'IMAGE') return on('SOURCE_FILE');
      return frame ? on('FRAME_PNG') : off(FRAME_HINT);
    }
    if (target === 'AME') {
      return sel.compName
        ? on('AME_QUEUE', 'Envoie la composition « ' + sel.compName + ' ».')
        : off('Aucune composition active.');
    }
    if (target === 'PPRO') {
      if (frame) return off(UNCHECK_FRAME);
      if (sel.hasSourceFile) return on('SOURCE_FILE');
      if (sel.compName) return on('RENDER_MOV', 'La composition sera rendue : After Effects sera bloqué pendant le rendu.');
      return off('Rien à envoyer.');
    }
    return off('Cible non prise en charge.');
  }

  function ruleFor(sel, target, opts) {
    if (!sel || !sel.kind || sel.kind === 'NONE') return off('Rien de sélectionné.');
    if (sel.app === target) return off('Application source.');
    const frame = !!(opts && opts.frameCapture) && canFrameCapture(sel);
    switch (sel.app) {
      case 'PHXS': return fromPhotoshop(target);
      case 'PPRO': return fromPremiere(sel, target, frame);
      case 'AEFT': return fromAfterEffects(sel, target, frame);
      default: return off('Application source non prise en charge.');
    }
  }

  /** @returns {Object<string, {enabled:boolean, mode:string|null, reason:string|null}>} */
  function availability(sel, opts) {
    const result = {};
    TARGETS.forEach((t) => { result[t] = ruleFor(sel, t, opts); });
    return result;
  }

  const api = { TARGETS, NAMES, SHORT, availability, canFrameCapture };

  if (typeof window !== 'undefined') {
    window.UL = window.UL || {};
    window.UL.Rules = api;
  } else if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
