/* Ultra Bleu : familles de sons et recettes. Mesures reprises d'un vrai montage (decoupe, instant du pic, volume, fondus). */
window.SFX = {
  // famille : re = chemin (dossier / fichier, minuscules sans accents), no = exclus, first = sons du montage de reference, essayes en premier
  pools: {
    texte: { l: "Texte", re: /sfx\/07 [^\/]*\/.*(pop|appari|ting|sous_titres)|sfx\/08 [^\/]*\/.*(paper \d|paper woosh|paper whoosh|page turn|pencil|marker)|sfx\/01 [^\/]*\/.*(little|minimal|airy|smooth)|click\/.*(solid|ui click)|apparition/, no: /mario|chokbar|alert/, first: ["airy_whoosh", "pencil line", "solid click 3", "slow woosh down", "camera shutter (1)", "paper 5", "little woosh best", "/page turn.mp3", "minimal woosh"] },
    page: { l: "Papier", re: /sfx\/08 [^\/]*\/.*(paper|page)/, no: /crumble/, first: ["/page turn.mp3", "paper page turn 2", "paper sweep woosh", "paper 5"] },
    whoosh: { l: "Whoosh", re: /sfx\/01 [^\/]*\/.*(whoosh|woosh|swoosh)/, no: /fire|reverse|suction|magic|healing|flicker|slow|long|deep|to hit|space|sword|blade/, first: ["smooth woosh 2", "smooth woosh (1).wav", "fast whoosh (1).wav", "speed whoosh"] },
    rapide: { l: "Whoosh rapide", re: /sfx\/01 [^\/]*\/.*(fast|whip|speed|little)/, no: /flicker/, first: ["fast whoosh (1).wav", "fast woosh (1).wav"] },
    doux: { l: "Whoosh doux", re: /sfx\/01 [^\/]*\/.*(slow|deep|depth|cinematic|long|airy|smooth)/, no: /flicker/, first: ["whoosh cinematic speed", "deep sweep slow", "slow woosh down"] },
    riser: { l: "Riser", re: /sfx\/03 [^\/]*\/.*riser|riser_|riser click|tvr_reverse_cres/, no: /hit|transition|click/, first: ["tvr_reverse_cres", "riser court (1).wav", "riser_court_4", "riser court (3).wav"] },
    impact: { l: "Impact", re: /sfx\/02 [^\/]*\/.*(impact|impack|hits|metalic)|deep_hit/, no: /revers|wobbly|punch|scintill|incoming|slap|bone/, first: ["cinematic impact (1)", "impact film (1)", "impact eco (1)"] },
    boom: { l: "Boom", re: /sfx\/04 |deep_hit/, first: ["bass 04", "boom_discret"] },
    photo: { l: "Photo", re: /sfx\/09 [^\/]*\/.*(shutter|flash|camera 1|camera_sfx)|camera_(flash|shutter)/, first: ["camera shutter (1)", "camera_flash.wav"] },
    clic: { l: "Clic", re: /click\/.*(click|clic)/, no: /clicks|spin|magic/, first: ["solid click 5", "solid click 3"] },
    brille: { l: "Brillance", re: /sfx\/07 [^\/]*\/.*(shin|twinkle|paill|light)|anime_shing/, first: ["shine_boost", "shine1"] },
    tictac: { l: "Tic-tac", re: /clock tick/ }, souffle: { l: "Souffle", re: /ghost breath/ }, coeur: { l: "Coeur", re: /heartbeat/ }, metal: { l: "Tension", re: /metal scrape/ },
    electrique: { l: "Electricite", re: /sfx\/15 [^\/]*\/.*electri/, first: ["electrique"] }, regard: { l: "Regard", re: /dark gleam/ }, sifflement: { l: "Acouphene", re: /acouphene/ }, course: { l: "Course", re: /sfx\/15 [^\/]*\/.*running/ },
    coffre: { l: "Coffre", re: /minecraft\/chest/ }, discord: { l: "Discord", re: /discord_ping/ }
  },
  // sons deja regles a la main dans le montage : [debut lu, duree]
  coupe: { "boom_discret": [0, 1.5], "bass 04": [0.4, 1.2], "solid click 5": [0.1, 0.5], "electricity": [0.85, 0.62], "electrique": [0.25, 0.62], "ghost breath": [0.05, 1.9], "heartbeat": [0.12, 1], "metal scrape": [0.6, 2.6], "cinematic impact (1)": [0, 2],
    "smooth woosh 2 (1).wav": [0, 0.73], "minecraft/chest": [0.22, 0.8], "shine_boost": [0.1, 1.6], "dark gleam": [0, 1.2], "fast whoosh (1).wav": [0.05, 0.6], "paper page turn 2": [0.2, 0.6], "clock tick": [0.1, 2.6], "/page turn.mp3": [0.1, 0.7], "paper sweep woosh": [0.35, 1],
    "impact film (1)": [0.55, 2.2], "shine1": [0.2, 1.1], "deep sweep slow": [0.3, 2], "smooth woosh (1).wav": [0.45, 0.75], "acouphene": [0.3, 0.85], "running": [0.25, 1.42], "whoosh cinematic speed": [0.35, 1], "discord_ping": [0.2, 0.47],
    "airy_whoosh": [0, 0.7], "camera shutter (1)": [0, 0.5], "impact eco (1)": [0, 1.5], "pencil line": [0, 0.6], "solid click 3": [0, 0.5], "slow woosh down": [0, 0.72], "paper 5.mp3": [0, 0.6] },
  // couche : p famille, v volume (LUFS), d duree, pre temps avant le pic, fi / fo fondus, dt decalage du pic, deb = le son demarre sur l'instant, fin = cale sur la fin du clip, clip = dure tout le clip
  moments: [
    { id: "texte", n: "Texte", i: "un son différent à chaque fois", c: [{ p: "texte", v: -29, d: 0.65, pre: 0.4, fi: 0.02, fo: 0.18, dt: 0.02 }] },
    { id: "texte2", n: "Texte + détail", i: "deux sons superposés", c: [{ p: "texte", v: -29, d: 0.6, pre: 0.3, fi: 0.01, fo: 0.15, dt: 0.05 }, { p: "page", v: -29, d: 0.65, pre: 0.4, fi: 0.02, fo: 0.2 }] },
    { id: "fort", n: "Texte fort", i: "riser + impact pile dessus", c: [{ p: "riser", v: -25, d: 1.17, pre: 1.15, fi: 0.1, fo: 0.02, dt: -0.02, riser: 1 }, { p: "impact", v: -23, d: 2, pre: 0.1, fo: 1.1, dt: 0.01 }] },
    { id: "instant", n: "Instant photo", i: "déclencheur + impact + basse", c: [{ p: "photo", v: -29, d: 0.5, pre: 0.15, fo: 0.15 }, { p: "impact", v: -28, d: 1.5, pre: 0.1, fo: 0.8 }, { p: "boom", v: -27, d: 1.2, pre: 0.3, fi: 0.02, fo: 0.6 }] },
    { id: "surtout", n: "Texte puis révélation", i: "boom, puis impact à la fin du clip", c: [{ p: "boom", v: -24, d: 1, pre: 0.3, fi: 0.02, fo: 0.45, dt: 0.03 }, { p: "riser", v: -30, d: 0.62, pre: 0.6, fi: 0.05, fo: 0.02, dt: -0.02, fin: 1 }, { p: "impact", v: -22, d: 2.2, pre: 0.4, fi: 0.02, fo: 1.2, dt: 0.04, fin: 1 }] },
    { id: "coupe", n: "Coupe", i: "whoosh pile sur la coupe", c: [{ p: "whoosh", v: -26, d: 0.75, pre: 0.4, fi: 0.02, fo: 0.2, dt: -0.01 }] },
    { id: "coupevite", n: "Coupe rapide", i: "whoosh sec", c: [{ p: "rapide", v: -28, d: 0.55, pre: 0.25, fi: 0.02, fo: 0.2 }] },
    { id: "coupedouce", n: "Coupe douce", i: "whoosh long", c: [{ p: "doux", v: -30, d: 1.3, pre: 0.6, fi: 0.12, fo: 0.4 }] },
    { id: "riser", n: "Riser jusqu'ici", i: "la montée finit pile là", c: [{ p: "riser", v: -25, d: 1.17, pre: 1.15, fi: 0.1, fo: 0.02, dt: -0.02, riser: 1 }] },
    { id: "impact", n: "Impact", i: "gros choc", c: [{ p: "impact", v: -22, d: 2.2, pre: 0.4, fo: 1.2, dt: 0.02 }] },
    { id: "boom", n: "Boom grave", i: "basse", c: [{ p: "boom", v: -24, d: 1.4, pre: 0.3, fi: 0.02, fo: 0.8 }] },
    { id: "page", n: "Page qui tourne", i: "papier", c: [{ p: "page", v: -28, d: 0.7, pre: 0.4, fi: 0.02, fo: 0.2 }] },
    { id: "photo", n: "Photo", i: "déclencheur", c: [{ p: "photo", v: -28, d: 0.6, pre: 0.15, fo: 0.2 }] },
    { id: "suspense", n: "Suspense", i: "le « ? » : souffle + cœur", c: [{ p: "souffle", v: -32, d: 1.9, pre: 0.6, fi: 0.08, fo: 0.7, lp: 5000 }, { p: "coeur", v: -29, d: 1, fi: 0.02, fo: 0.25, deb: 1, lp: 1200 }] },
    { id: "tension", n: "Tension + riser", i: "métal qui grince, puis montée", c: [{ p: "metal", v: -33, d: 2.6, pre: 2.1, fi: 1.2, fo: 0.25, dt: -0.45, hp: 120 }, { p: "riser", v: -25, d: 1.17, pre: 1.15, fi: 0.1, fo: 0.02, dt: -0.02, riser: 1 }] },
    { id: "lampe", n: "Lampe", i: "clic + grésillement", c: [{ p: "clic", v: -31, d: 0.5, pre: 0.1, fo: 0.1 }, { p: "electrique", v: -31, d: 0.62, pre: 0.2, fi: 0.03, fo: 0.15, dt: 0.05, hp: 250 }] },
    { id: "tictac", n: "Tic-tac", i: "sous tout le clip", c: [{ p: "tictac", v: -35, d: 2.6, fi: 0.05, fo: 0.1, deb: 1, clip: 1 }] },
    { id: "brille", n: "Brillance", i: "objet qui brille", c: [{ p: "brille", v: -32, d: 1.2, pre: 0.4, fi: 0.02, fo: 0.6 }] },
    { id: "regard", n: "Regard", i: "éclat sombre", c: [{ p: "regard", v: -28, d: 1.2, pre: 0.4, fo: 0.6 }] },
    { id: "gris", n: "Passage en gris", i: "acouphène", c: [{ p: "sifflement", v: -31, d: 0.85, fi: 0.05, fo: 0.3, deb: 1, hp: 60 }] },
    { id: "course", n: "Course", i: "pas rapides", c: [{ p: "course", v: -34, d: 1.42, fi: 0.08, fo: 0.2, deb: 1, clip: 1 }] },
    { id: "coffre", n: "Coffre", i: "Minecraft + lumière", c: [{ p: "coffre", v: -26, d: 0.8, pre: 0.2, fi: 0.01, fo: 0.2 }, { p: "brille", v: -31, d: 1.6, pre: 0.4, fi: 0.03, fo: 0.8, dt: 1 }] },
    { id: "outro", n: "Outro", i: "whoosh, boom, Discord", c: [{ p: "whoosh", v: -27, d: 0.73, pre: 0.3, fi: 0.02, fo: 0.15 }, { p: "boom", v: -22, d: 2.4, pre: 0.3, fi: 0.02, fo: 1.4, dt: 0.04 }, { p: "discord", v: -24, d: 0.47, pre: 0.2, fi: 0.01, fo: 0.12, dt: 0.7 }] }
  ],
  // ce que dit la marque -> recette
  mots: [[/riser|montee/, "riser"], [/surtout|revel/, "surtout"], [/fort|gros|titre|drop/, "fort"], [/semi|detail/, "texte2"], [/text|mot|txt/, "texte"], [/photo|flash|clich/, "photo"], [/doux|douce|lent/, "coupedouce"], [/vite|rapide|whip/, "coupevite"], [/coupe|cut|whoosh|woosh|trans/, "coupe"], [/boom|basse|grave/, "boom"], [/impact|choc|hit/, "impact"], [/page|papier/, "page"], [/suspens|\?/, "suspense"], [/tension/, "tension"], [/lampe|lumiere|clic/, "lampe"], [/tic|temps|horloge/, "tictac"], [/brill|shine|eclat/, "brille"], [/regard|yeux/, "regard"], [/gris|n&b/, "gris"], [/cours|pas\b/, "course"], [/coffre/, "coffre"], [/outro|fin\b/, "outro"], [/instant/, "instant"]]
};
