/* ===== Brouillons : interrompre un test et le reprendre plus tard =====
   « ⏸ Mettre en brouillon » garde le test en cours sur ce poste (liste locale, même sans internet) et, avec la GMAO,
   l'enregistre en brouillon dans la GMAO (repris depuis n'importe quel poste). L'endroit où l'on en était
   (machine / échantillon, onglet, bandelette) est mémorisé. « 📂 Brouillons » liste les brouillons du poste et ceux
   de la GMAO pour les reprendre. « Nouveau dossier » ne perd plus un test commencé : il part d'abord en brouillon. */
(function () {
  'use strict';
  const CLE = 'dyn.brouillons.v1';
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; } };
  const ecrire = o => { try { localStorage.setItem(CLE, JSON.stringify(o)); } catch (e) { alert('Mémoire du navigateur pleine : brouillon non gardé sur ce poste.'); } };
  const commence = () => D && D.status === 'brouillon' && (!!(D.client || '').trim() || (D.groups || []).some(g => (g.tests || []).some(Boolean) || g.serie || g.appareil));
  const quand = () => new Date().toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  const resume = d => (d.groups || []).map(g => [g.appareil, g.serie && 'SN ' + g.serie, g.echantillon && 'éch. ' + g.echantillon].filter(Boolean).join(' ')).filter(Boolean).join(' · ');
  const nbBandelettes = d => (d.groups || []).reduce((n, g) => n + (g.tests || []).filter(Boolean).length, 0);
  const nbTotal = d => (d.groups || []).reduce((n, g) => n + (g.tests || []).length, 0);

  function garderLocal() {
    D.reprise = { selId, tab: tab === 'help' || tab === 'all' ? 'param' : tab, slot: activeSlot, at: quand() };
    saveState();
    const l = lire();
    l[D.id] = { d: JSON.parse(JSON.stringify(D)), at: new Date().toISOString() };
    ecrire(l);
  }
  function retirerLocal(id) { const l = lire(); if (l[id]) { delete l[id]; ecrire(l); } }

  /* Un test commencé n'est jamais remplacé sans copie : avant d'ouvrir un autre test (GMAO, fichier, lien d'un test),
     il est mis dans les brouillons du poste, même si aucune bandelette n'est encore mesurée. */
  const quitterOrig = confirmLeave;
  confirmLeave = function () {
    if (commence()) { try { garderLocal(); } catch (e) { console.warn(e); } return true; }
    return quitterOrig.apply(this, arguments);
  };

  async function mettreEnBrouillon({ silencieux = false } = {}) {
    if (D.status !== 'brouillon') { if (!silencieux) alert('Seul un test pas encore mis en attente de signature peut être mis en brouillon.'); return false; }
    garderLocal();
    let gmao = '';
    const G = window.DYN_GMAO;
    if (G && G.connecte()) {
      const ok = await G.enregistrer();
      gmao = ok === true ? ` Il est aussi enregistré dans la GMAO (${D.gmao.numero}) : il peut être repris depuis un autre poste.` : ' (GMAO injoignable : il est gardé sur ce poste et partira dans la GMAO à la reprise.)';
      garderLocal();
    }
    if (!silencieux) {
      if (confirm('Test mis en brouillon.' + gmao + '\n\nPour le reprendre : bouton « 📂 Brouillons ».\n\nCommencer un nouveau test maintenant ?')) {
        D = newDossier(); selId = D.groups[0].id; tab = 'param'; activeSlot = 0; saveState();
      }
      render();
    }
    return true;
  }

  function appliquerReprise() {
    const r = D.reprise;
    if (r && D.groups.some(g => g.id === r.selId)) { selId = r.selId; tab = r.tab || 'param'; activeSlot = Number.isInteger(r.slot) ? r.slot : 0; }
    else if (typeof firstEmpty === 'function' && G()) activeSlot = firstEmpty(G());
    saveState(); render();
  }

  async function listeGmao() {
    const G = window.DYN_GMAO;
    if (!G || !G.connecte()) return [];
    try {
      return (await G.api('tests_dynamometriques?statut=eq.brouillon&select=id,numero,client,updated_at,prepare_par,machines&order=updated_at.desc&limit=50')) || [];
    } catch (e) { return []; }
  }

  const dlg = document.createElement('dialog');
  dlg.id = 'dlgBrouillons';
  dlg.innerHTML = '<div class="dh"><h2>Brouillons : reprendre un test</h2><button data-x>Fermer</button></div><div class="db" id="brBody"></div>';
  document.body.appendChild(dlg);
  dlg.querySelector('[data-x]').onclick = () => dlg.close();

  async function ouvrirListe() {
    const body = dlg.querySelector('#brBody');
    body.innerHTML = '<p class="muted">Lecture des brouillons…</p>';
    if (!dlg.open) dlg.showModal();
    const loc = Object.entries(lire()).map(([id, x]) => ({ id, x })).sort((a, b) => (b.x.at || '').localeCompare(a.x.at || ''));
    const gm = await listeGmao();
    const dejaLocaux = new Set(loc.map(o => o.x.d && o.x.d.gmao && o.x.d.gmao.id).filter(Boolean));
    const gmSeuls = gm.filter(r => !dejaLocaux.has(r.id));
    const ligne = (titre, sous, quandTxt, btn, sup) => `<tr><td><b>${esc(titre || 'Sans client')}</b><br><span class="small muted">${esc(sous || '')}</span></td><td class="small">${esc(quandTxt || '')}</td><td style="white-space:nowrap">${btn}${sup || ''}</td></tr>`;
    body.innerHTML = `${loc.length || gmSeuls.length ? `<table class="t"><tr><th>Test</th><th>Mis en brouillon</th><th></th></tr>
      ${loc.map((o, i) => { const d = o.x.d || {}; return ligne(d.client, `${resume(d)} — ${nbBandelettes(d)}/${nbTotal(d)} bandelettes${d.gmao && d.gmao.numero ? ' — ' + d.gmao.numero : ''}${d.reprise ? ' — arrêté sur l’onglet ' + ({ param: 'Paramètres', acq: 'Acquisition', res: 'Résultats', rep: 'Rapport' }[d.reprise.tab] || d.reprise.tab) : ''}`, d.reprise && d.reprise.at, `<button class="primary small" data-loc="${i}">Reprendre</button>`, ` <button class="small" data-del="${i}" title="Supprimer ce brouillon de ce poste">🗑</button>`); }).join('')}
      ${gmSeuls.map((r, i) => ligne(r.client, `${(r.machines || []).map(m => [m.modele, m.numero_serie && 'SN ' + m.numero_serie].filter(Boolean).join(' ')).join(' · ')} — ${r.numero} (GMAO${r.prepare_par ? ', ' + r.prepare_par : ''})`, r.updated_at ? new Date(r.updated_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '', `<button class="primary small" data-gm="${i}">Reprendre</button>`)).join('')}
      </table>` : '<p>Aucun brouillon. Pendant un test, « ⏸ Mettre en brouillon » le garde pour plus tard.</p>'}
      ${window.DYN_GMAO && !window.DYN_GMAO.connecte() ? '<p class="small muted" style="margin-top:10px">Connectez-vous à la GMAO pour voir aussi les brouillons enregistrés depuis les autres postes.</p>' : ''}`;
    const quitter = async () => { if (commence() && !loc.some(o => o.id === D.id && JSON.stringify(o.x.d.groups) === JSON.stringify(D.groups))) await mettreEnBrouillon({ silencieux: true }); };
    body.querySelectorAll('[data-loc]').forEach(b => b.onclick = async () => {
      const o = loc[+b.dataset.loc]; await quitter();
      D = JSON.parse(JSON.stringify(o.x.d)); dlg.close(); appliquerReprise();
      const G = window.DYN_GMAO; if (G && G.connecte() && D.gmao && D.gmao.id) G.enregistrer();
    });
    body.querySelectorAll('[data-gm]').forEach(b => b.onclick = async () => {
      const r = gmSeuls[+b.dataset.gm]; await quitter();
      try { const ok = await window.DYN_GMAO.ouvrirTest(r.id, { demander: false }); if (ok) { dlg.close(); appliquerReprise(); } } catch (e) { alert(e.message); }
    });
    body.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      const o = loc[+b.dataset.del];
      if (!confirm('Supprimer ce brouillon de ce poste ?' + (o.x.d && o.x.d.gmao ? ' (Sa copie dans la GMAO reste.)' : ' Il sera perdu.'))) return;
      retirerLocal(o.id); ouvrirListe();
    });
  }

  /* Bouton « 📂 Brouillons » dans la barre du haut, à côté de « Ouvrir… ». */
  const ouvrir = document.getElementById('btnOpen');
  if (ouvrir && !document.getElementById('btnBrouillons')) {
    const b = document.createElement('button'); b.id = 'btnBrouillons'; b.textContent = '📂 Brouillons';
    b.title = 'Reprendre un test mis en brouillon';
    b.onclick = ouvrirListe; ouvrir.after(b);
  }

  /* « Nouveau dossier » : un test commencé part d'abord en brouillon (rien n'est perdu). */
  const nouveau = document.getElementById('btnNew');
  if (nouveau) nouveau.onclick = async () => {
    if (commence()) {
      if (!confirm('Le test en cours sera mis en brouillon (repris avec « 📂 Brouillons »), puis un nouveau test commencera. Continuer ?')) return;
      await mettreEnBrouillon({ silencieux: true });
    } else if (!confirm('Commencer un nouveau dossier ?')) return;
    D = newDossier(); selId = D.groups[0].id; tab = 'param'; activeSlot = 0; saveState(); render();
  };

  /* Bouton « ⏸ Mettre en brouillon » dans l'encadré Validation ; brouillon local retiré une fois le test en attente / validé. */
  const sideAvant = renderSide;
  renderSide = function () {
    const r = sideAvant.apply(this, arguments);
    if (D.status !== 'brouillon') retirerLocal(D.id);
    const p = document.getElementById('wfPend');
    if (p && D.status === 'brouillon' && !document.getElementById('wfBrouillon')) {
      const b = document.createElement('button'); b.id = 'wfBrouillon'; b.type = 'button';
      b.textContent = '⏸ Mettre en brouillon'; b.title = 'Interrompre ce test et le reprendre plus tard, là où vous en étiez';
      b.onclick = () => mettreEnBrouillon();
      p.parentNode.insertBefore(b, p);
    }
    return r;
  };
  try { renderSide(); } catch (e) { /* rendu initial pas encore prêt */ }
})();
