/* Tests dynamométriques : flèches Annuler / Rétablir, bouton Actualiser, reprise là où on en était.
   - Annuler (↶, Ctrl+Z) / Rétablir (↷, Ctrl+Y) : reviennent sur les modifications du dossier en cours.
   - Actualiser (⟳) : enregistre le test, récupère la dernière version de l'appli puis recharge la page.
   - Fermeture de l'écran ou de l'appli : le test est enregistré sur le poste (comme à chaque saisie) avec l'endroit
     où l'on était (soudeuse, onglet, courbe, défilement) ; à la réouverture, on retrouve le test à cet endroit. */
(() => {
  const POS = 'dyn.position.v1', MAX = 40;
  const $ = s => document.querySelector(s);
  const enCours = () => typeof ACQ !== 'undefined' && !!ACQ.rec;

  /* ---------- Boutons de l'en-tête ---------- */
  const st = document.createElement('style');
  st.textContent = `header.top .nav-ar{min-width:40px;font-size:17px;line-height:1;padding-inline:10px}
header.top .nav-ar:disabled{opacity:.4;cursor:default}
#dynToast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#1f2937;color:#fff;padding:10px 16px;border-radius:8px;font-size:14px;z-index:9999;box-shadow:0 4px 14px rgba(0,0,0,.25);max-width:90vw;text-align:center}
@media (max-width:760px){header.top .nav-t{display:none}}`;
  document.head.appendChild(st);
  const h1 = $('header.top h1');
  const bouton = (id, txt, titre, lib) => {
    const b = document.createElement('button');
    b.id = id; b.type = 'button'; b.className = 'nav-ar'; b.title = titre; b.setAttribute('aria-label', lib); b.innerHTML = txt;
    return b;
  };
  // Les boutons sont écrits dans dynamo.html (toujours visibles) ; on les crée seulement s'ils manquent.
  let bA = $('#btnAnnuler'), bR = $('#btnRetablir'), bU = $('#btnActualiser');
  if (!bA || !bR || !bU) {
    bA = bouton('btnAnnuler', '↶', 'Annuler la dernière modification (Ctrl+Z)', 'Annuler la dernière modification');
    bR = bouton('btnRetablir', '↷', 'Rétablir la modification annulée (Ctrl+Y)', 'Rétablir la modification annulée');
    bU = bouton('btnActualiser', '⟳<span class="nav-t"> Actualiser</span>', 'Enregistrer, prendre la dernière version de l\'application et recharger', 'Actualiser');
    bU.className = '';
    if (h1) h1.after(bA, bR, bU);
  }
  bU.onclick = null; bU.removeAttribute('onclick');

  function toast(t) {
    let n = $('#dynToast'); if (!n) { n = document.createElement('div'); n.id = 'dynToast'; n.setAttribute('role', 'status'); document.body.appendChild(n); }
    n.textContent = t; n.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { n.hidden = true; }, 4500);
  }

  /* ---------- Endroit où l'on en est ---------- */
  const scrollMain = () => { const m = $('#main'); return m ? m.scrollTop : 0; };
  function noterPosition() {
    if (tab === 'help') return;
    try { localStorage.setItem(POS, JSON.stringify({ did: D.id, selId, tab, slot: activeSlot, y: scrollMain(), at: Date.now() })); } catch (e) { /* mémoire pleine : sans gravité */ }
  }
  function toutEnregistrer() { try { saveNow(); } catch (e) { /* rien */ } noterPosition(); }

  /* ---------- Annuler / Rétablir ---------- */
  let passe = [], futur = [], cur = null, applique = false;
  /* Le dossier n'est mis en texte qu'une fois par enregistrement (regroupé toutes les 3 s), et ce texte sert aussi au retour arrière. */
  const lire = j => ({ json: j || JSON.stringify(D), did: D.id, status: D.status, selId, tab, slot: activeSlot });
  function peindre() {
    const off = enCours();
    bA.disabled = off || !passe.length; bR.disabled = off || !futur.length;
  }
  function noter(j) {
    if (applique || enCours()) return;
    const s = lire(j);
    /* Autre dossier, ou dossier qui change de statut (mise en attente, signature, réouverture) : on repart de zéro,
       pour ne jamais défaire une signature ou un envoi par une simple flèche. */
    if (!cur || s.did !== cur.did || s.status !== cur.status) { passe = []; futur = []; cur = s; return peindre(); }
    /* Seule la copie GMAO a changé (n° et date d'envoi) : ce n'est pas une modification à annuler. */
    const sansGmao = j => j.replace(/"gmao":\{[^{}]*\}/, '');
    if (s.json === cur.json || sansGmao(s.json) === sansGmao(cur.json)) { cur = { ...cur, json: s.json, selId: s.selId, tab: s.tab, slot: s.slot }; return; }
    passe.push(cur); if (passe.length > MAX) passe.shift(); futur = []; cur = s; peindre();
  }
  function remettre(s) {
    applique = true;
    try {
      /* Le lien avec la GMAO reste celui d'aujourd'hui : revenir en arrière ne doit pas créer un second test dans la GMAO. */
      const gm = D.gmao; D = JSON.parse(s.json); if (gm) D.gmao = gm;
      if (D.groups.some(g => g.id === s.selId)) selId = s.selId; else if (!D.groups.some(g => g.id === selId)) selId = D.groups[0]?.id || null;
      if (s.tab && s.tab !== 'help') tab = s.tab;
      if (Number.isInteger(s.slot)) activeSlot = s.slot;
      saveNow(); render();
    } finally { applique = false; }
  }
  function aller(de, vers, quoi) {
    if (enCours()) return;
    if (saveT) saveNow();
    if (!de.length) return;
    vers.push(cur); cur = de.pop(); remettre(cur); peindre(); noterPosition();
    toast(quoi);
  }
  const annuler = () => aller(passe, futur, 'Modification annulée');
  const retablir = () => aller(futur, passe, 'Modification rétablie');
  bA.onclick = annuler; bR.onclick = retablir;
  document.addEventListener('keydown', ev => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
    const k = ev.key.toLowerCase(), z = k === 'z' && !ev.shiftKey, y = k === 'y' || (k === 'z' && ev.shiftKey);
    if (!z && !y) return;
    const t = ev.target;
    /* Dans une zone de texte, Ctrl+Z garde son effet habituel (annuler la frappe). */
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.querySelector('dialog[open]')) return;
    ev.preventDefault(); z ? annuler() : retablir();
  });

  /* Chaque enregistrement du dossier (regroupé 3 s après la dernière modification) devient un point de retour. */
  addEventListener('dyn-saved', e => { if (!applique) noter(e.detail); });
  const rd = render;
  render = function () { const r = rd.apply(this, arguments); peindre(); noterPosition(); return r; };
  const rm = renderMain;
  renderMain = function () { const r = rm.apply(this, arguments); peindre(); noterPosition(); return r; };

  /* ---------- Fermeture : tout est enregistré ---------- */
  addEventListener('pagehide', toutEnregistrer);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') toutEnregistrer(); });
  { let t = null; const m = $('#main'); if (m) m.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(noterPosition, 300); }, { passive: true }); }

  /* ---------- Réouverture : retour à l'endroit où l'on était ---------- */
  function avecContenu() {
    return !!(D.client || (D.groups || []).some(g => g.serie || g.appareil || (g.tests || []).some(Boolean)));
  }
  (function reprendre() {
    let p = null; try { p = JSON.parse(localStorage.getItem(POS)); } catch (e) { /* rien */ }
    if (p && p.did === D.id && D.groups.some(g => g.id === p.selId)) {
      selId = p.selId; tab = p.tab || 'param'; activeSlot = Number.isInteger(p.slot) ? p.slot : 0;
      render();
      const m = $('#main'); if (m && p.y) setTimeout(() => { m.scrollTop = p.y; }, 60);
    }
    if (avecContenu()) {
      const g = G(), q = g ? [g.appareil, g.serie && 'SN ' + g.serie].filter(Boolean).join(' ') : '';
      toast('Test en cours retrouvé' + (D.client ? ' : ' + D.client : '') + (q ? ' — ' + q : ''));
    }
    noter(); peindre();
  })();

  /* ---------- Actualiser ---------- */
  bU.onclick = async () => {
    if (enCours() && !confirm('Une acquisition est en cours. Actualiser l\'arrête. Continuer ?')) return;
    if (enCours()) { try { ACQ.series = false; stopRec(false); } catch (e) { /* rien */ } }
    toutEnregistrer();
    bU.disabled = true; bU.innerHTML = '⟳<span class="nav-t"> Mise à jour…</span>';
    try {
      const G = window.DYN_GMAO;
      if (G && G.connecte() && D.gmao && D.gmao.id && D.status === 'brouillon' && G.enAttente()) await Promise.race([G.envoyerCopie(), new Promise(ok => setTimeout(ok, 4000))]);
    } catch (e) { /* le test reste sur le poste */ }
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) await Promise.race([reg.update(), new Promise(ok => setTimeout(ok, 4000))]);
    } catch (e) { /* hors connexion : on recharge la version du poste */ }
    location.reload();
  };
})();
