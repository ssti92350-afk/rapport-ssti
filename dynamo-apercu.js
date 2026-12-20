/* Aperçu du rapport (réglementaire et visuel) avant la mise en attente et dans la fenêtre de signature.
   N'altère pas le contenu des rapports : réutilise reportHTML / visualHTML tels quels. */
(function () {
  'use strict';
  /* Téléphone : l'appli passe en une colonne (consultation, aperçu, vérification et signature depuis un mobile). */
  const css = document.createElement('style');
  css.textContent = `@media (max-width:760px){
    .app{display:block;height:auto}
    header.top{flex-wrap:wrap;padding:8px 10px}
    header.top h1{width:100%}
    header.top button{padding:6px 8px;font-size:13px}
    aside{border-right:none;border-bottom:1px solid var(--line);overflow:visible}
    main{overflow:visible;padding:12px 10px 30px}
    #dlgApercu{width:100vw!important;max-width:100vw!important;height:100dvh;max-height:100dvh;margin:0;border-radius:0}
    #dlgApercu[open]{display:flex;flex-direction:column}
    #dlgApercu .db{flex:1;max-height:none!important;padding:10px}
    #dlgApercu .df{flex-wrap:wrap}
    #dlgApercu .df #apNote{width:100%}
  }`;
  document.head.appendChild(css);
  const dlg = document.createElement('dialog');
  dlg.id = 'dlgApercu';
  dlg.style.maxWidth = '900px';
  dlg.style.width = 'min(96vw, 900px)';
  dlg.innerHTML = `<div class="dh"><h2>Aperçu du rapport</h2><button data-x>Fermer</button></div>
    <div class="db" style="max-height:74vh;background:#eef1f6">
      <div class="row" style="margin-bottom:10px;gap:6px">
        <div class="tabs" style="margin:0;border:none">
          <button data-ap="reg" class="on">Rapport réglementaire</button>
          <button data-ap="vis">Rapport visuel</button>
        </div>
        <span class="small muted" id="apInfo"></span>
      </div>
      <div id="apPages"></div>
    </div>
    <div class="df"><span class="small muted" id="apNote" style="margin-right:auto;align-self:center"></span>
      <button data-x id="apNo">Fermer</button><button class="primary" id="apOk" hidden></button></div>`;
  document.body.appendChild(dlg);
  let style = 'reg', choix = null;
  const pages = dlg.querySelector('#apPages');
  function dessiner() {
    dlg.querySelectorAll('[data-ap]').forEach(b => b.classList.toggle('on', b.dataset.ap === style));
    const gs = D.groups.filter(Boolean);
    dlg.querySelector('#apInfo').textContent = gs.length > 1 ? gs.length + ' rapports (un par soudeuse / échantillon)' : '';
    pages.innerHTML = gs.map((g, i) =>
      `<div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:10px 0;margin-bottom:14px;overflow:hidden">
         <div class="small muted" style="padding:0 12px 6px">${esc(groupTitle(g, i))}</div>
         <div class="ap-page">${style === 'vis' ? visualHTML(g) : reportHTML(g)}</div></div>`).join('') || '<p>Aucune soudeuse dans ce dossier.</p>';
    ajuster();
  }
  /* Sur téléphone ou petite fenêtre : la page A4 est réduite à la largeur de l'écran (pas de défilement horizontal). */
  function ajuster() {
    requestAnimationFrame(() => pages.querySelectorAll('.ap-page').forEach(p => {
      p.style.zoom = '';
      const w = p.scrollWidth, dispo = p.parentNode.clientWidth;
      if (w > dispo && dispo > 0) p.style.zoom = String(dispo / w);
    }));
  }
  window.addEventListener('resize', () => { if (dlg.open) ajuster(); });
  dlg.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => { style = b.dataset.ap; dessiner(); });
  function fermer(r) { if (dlg.open) dlg.close(); const c = choix; choix = null; if (c) c(r); }
  dlg.querySelectorAll('[data-x]').forEach(b => b.onclick = () => fermer(false));
  dlg.addEventListener('cancel', () => fermer(false));
  dlg.querySelector('#apOk').onclick = () => fermer(true);

  /* Ouvre l'aperçu. Avec ok, renvoie une promesse : true si l'utilisateur confirme. */
  window.ouvrirApercu = function (opts) {
    opts = opts || {};
    style = S.repStyle === 'vis' ? 'vis' : 'reg';
    const ok = dlg.querySelector('#apOk');
    ok.hidden = !opts.ok; ok.textContent = opts.ok || '';
    dlg.querySelector('#apNo').textContent = opts.ok ? 'Annuler' : 'Fermer';
    dlg.querySelector('#apNote').textContent = opts.note || '';
    dessiner();
    if (choix) fermer(false);
    dlg.showModal();
    return new Promise(r => { choix = r; });
  };

  /* Mise en attente : aperçu obligatoire, puis confirmation. */
  const pendAvant = putPending;
  putPending = async function () {
    if (locked && locked()) return pendAvant.apply(this, arguments);
    const go = await ouvrirApercu({
      ok: 'Mettre en attente de signature',
      note: 'Vérifiez le rapport tel que le signataire le verra.'
    });
    if (!go) return;
    return pendAvant.apply(this, arguments);
  };

  /* Signature : bouton d'aperçu complet dans la fenêtre de signature. */
  const signAvant = openSign;
  openSign = function () {
    const r = signAvant.apply(this, arguments);
    const body = document.getElementById('signBody');
    if (body && !body.querySelector('#sgApercu')) {
      const b = document.createElement('button');
      b.id = 'sgApercu'; b.type = 'button';
      b.textContent = '👁 Voir l\'aperçu complet du rapport (réglementaire et visuel)';
      b.style.marginBottom = '10px';
      b.onclick = () => ouvrirApercu({ note: 'Fermez l\'aperçu pour revenir à la signature.' });
      body.prepend(b);
    }
    return r;
  };

  /* Bouton « Aperçu du rapport » dans le circuit de signature de la barre latérale. */
  const sideAvant = renderSide;
  renderSide = function () {
    const r = sideAvant.apply(this, arguments);
    const p = document.getElementById('wfPend') || document.getElementById('wfSign');
    if (p && !document.getElementById('wfApercu')) {
      const b = document.createElement('button');
      b.id = 'wfApercu'; b.type = 'button'; b.className = p.className.replace('primary', '').trim();
      b.textContent = '👁 Aperçu du rapport';
      b.onclick = () => ouvrirApercu();
      p.parentNode.insertBefore(b, p);
    }
    return r;
  };
  try { renderSide(); } catch (e) { /* rendu initial pas encore prêt */ }
})();
