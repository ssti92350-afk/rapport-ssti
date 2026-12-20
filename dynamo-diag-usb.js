/* Diagnostic USB du dynamomètre (Shimpo FGV-XY, « Appareil de Nidec Copal inconnu », USB 07CE:012C).
   Le protocole a été déduit de l'add-in Excel Toriemon : s'il ne reçoit rien, ce panneau montre ce que l'appareil
   annonce (interfaces, voies de données) et les octets reçus, et permet quelques essais sans risque (lectures),
   pour pouvoir corriger le pilote à partir d'une simple capture. */
(() => {
  const DG = window.DIAG_USB = { desc: null, paquets: [], nb: 0, octets: 0, vides: 0, erreurs: [], ctrl: [], essais: [], debut: 0, dernier: 0 };
  const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join(' ');
  const asc = b => [...b].map(x => x >= 32 && x < 127 ? String.fromCharCode(x) : '·').join('');
  const heure = () => new Date().toLocaleTimeString('fr-FR');
  const note = (l, t) => { l.push(heure() + ' ' + t); if (l.length > 60) l.shift(); };

  function decrire(dev) {
    const c = dev.configuration;
    return {
      nom: [dev.manufacturerName, dev.productName].filter(Boolean).join(' ') || '(sans nom)',
      id: dev.vendorId.toString(16).padStart(4, '0').toUpperCase() + ':' + dev.productId.toString(16).padStart(4, '0').toUpperCase(),
      classe: dev.deviceClass + '/' + dev.deviceSubclass + '/' + dev.deviceProtocol,
      configs: dev.configurations.length, config: c ? c.configurationValue : null,
      interfaces: c ? c.interfaces.map(i => ({
        n: i.interfaceNumber, claimed: i.claimed,
        alt: i.alternates.map(a => ({ alt: a.alternateSetting, classe: a.interfaceClass + '/' + a.interfaceSubclass + '/' + a.interfaceProtocol,
          ep: a.endpoints.map(e => `${e.direction} ${e.type} n°${e.endpointNumber} (${e.packetSize} o)`) }))
      })) : []
    };
  }

  /* Pilote instrumenté : même logique qu'avant, mais chaque paquet et chaque erreur sont notés. */
  const P = ToriemonUSB.prototype;
  const connectAvant = P.connect;
  P.connect = async function () {
    DG.paquets = []; DG.nb = 0; DG.octets = 0; DG.vides = 0; DG.erreurs = []; DG.ctrl = []; DG.debut = Date.now(); DG.dernier = 0;
    try { const r = await connectAvant.apply(this, arguments); DG.desc = decrire(this.dev); surveiller(this); return r; }
    catch (e) { if (this.dev) try { DG.desc = decrire(this.dev); } catch (x) { /* rien */ } note(DG.erreurs, 'connexion : ' + (e.message || e)); throw e; }
  };
  const ctrlAvant = P.ctrl;
  P.ctrl = async function (request, value) {
    try { const r = await ctrlAvant.call(this, request, value); note(DG.ctrl, `OUT vendor/device req 0x${request.toString(16)} val ${value} → ${r && r.status}`); return r; }
    catch (e) { note(DG.ctrl, `OUT req 0x${request.toString(16)} val ${value} → ERREUR ${e.message || e}`); throw e; }
  };
  P.loop = async function () {
    while (this.running) {
      try {
        const r = await this.dev.transferIn(this.ep.endpointNumber, Math.max(9, this.ep.packetSize || 9));
        if (r.status === 'stall') { note(DG.erreurs, 'stall sur la voie ' + this.ep.endpointNumber); await this.dev.clearHalt('in', this.ep.endpointNumber); continue; }
        const b = new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength);
        DG.nb++; DG.octets += b.length; DG.dernier = Date.now();
        if (!b.length) { DG.vides++; continue; }
        DG.paquets.push(heure() + '  ' + hex(b) + '   |' + asc(b) + '|'); if (DG.paquets.length > 40) DG.paquets.shift();
        for (let o = 0; o + 6 <= b.length; o += 9) {
          const s = String.fromCharCode(...b.slice(o, o + 6)).replace(/[^\d.+\-]/g, '');
          const v = parseFloat(s); if (Number.isFinite(v)) this.cb(v);
        }
      } catch (e) { if (this.running) { this.running = false; note(DG.erreurs, 'lecture : ' + (e.message || e)); alert('Liaison USB interrompue : ' + (e.message || e)); } }
    }
  };

  /* Rien reçu 3 s après la connexion : on le dit tout de suite, avec le bouton de diagnostic. */
  function surveiller(drv) {
    setTimeout(() => {
      if (ACQ.drv !== drv || !drv.running) return;
      if (!DG.nb || !Number.isFinite(ACQ.live)) {
        const b = document.getElementById('banner');
        const txt = DG.nb ? `Le dynamomètre envoie des données (${DG.nb} paquets) mais l'appli ne sait pas encore les lire.` : 'Connecté, mais le dynamomètre n\'envoie aucune donnée.';
        if (b) { b.className = 'banner warn'; b.innerHTML = `⚠️ ${txt} Cliquez <b>« 🔍 Diagnostic USB »</b> et envoyez une capture de la fenêtre.`; }
      }
    }, 3000);
  }

  /* Essais sans risque : lectures de commande (vendeur, entrée) et lecture des autres voies d'entrée. */
  async function essais(drv) {
    const dev = drv.dev; DG.essais = [];
    const lim = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error('délai dépassé')), ms))]);
    for (const recipient of ['device', 'interface']) {
      for (let req = 0x20; req <= 0x2f; req++) {
        try {
          const r = await lim(dev.controlTransferIn({ requestType: 'vendor', recipient, request: req, value: 0, index: recipient === 'interface' ? (drv.ifc ?? 0) : 0 }, 16), 800);
          const b = r.data ? new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength) : new Uint8Array();
          if (r.status !== 'stall' || b.length) note(DG.essais, `IN ${recipient} req 0x${req.toString(16)} → ${r.status} ${hex(b)} |${asc(b)}|`);
        } catch (e) { /* refus : normal pour la plupart des n° */ }
      }
    }
    const autres = [];
    for (const i of dev.configuration.interfaces) for (const a of i.alternates) for (const e of a.endpoints)
      if (e.direction === 'in' && e.endpointNumber !== drv.ep.endpointNumber) autres.push(e);
    for (const e of autres) {
      try { const r = await lim(dev.transferIn(e.endpointNumber, e.packetSize || 64), 1500); const b = new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength); note(DG.essais, `voie ${e.endpointNumber} (${e.type}) → ${hex(b)} |${asc(b)}|`); }
      catch (x) { note(DG.essais, `voie ${e.endpointNumber} (${e.type}) → ${x.message || x}`); }
    }
    if (!DG.essais.length) note(DG.essais, 'aucune réponse aux essais');
  }

  function rapport() {
    const d = DG.desc;
    const l = ['Diagnostic USB — ' + new Date().toLocaleString('fr-FR'), navigator.userAgent];
    if (d) {
      l.push(`Appareil : ${d.nom}  ID ${d.id}  classe ${d.classe}  configs ${d.configs} (active ${d.config})`);
      d.interfaces.forEach(i => i.alt.forEach(a => l.push(`  interface ${i.n}${i.claimed ? ' (réservée par l\'appli)' : ''} alt ${a.alt} classe ${a.classe} : ${a.ep.join(', ') || 'aucune voie'}`)));
    } else l.push('Appareil : pas encore connecté');
    const drv = ACQ.drv;
    if (drv && drv.ep) l.push(`Voie lue : n°${drv.ep.endpointNumber} ${drv.ep.type} (${drv.ep.packetSize} o)`);
    l.push(`Paquets reçus : ${DG.nb} (${DG.octets} octets, ${DG.vides} vides) ; dernier : ${DG.dernier ? Math.round((Date.now() - DG.dernier) / 1000) + ' s' : 'jamais'} ; valeur lue : ${Number.isFinite(ACQ.live) ? ACQ.live : 'aucune'}`);
    l.push('Commandes :', ...(DG.ctrl.length ? DG.ctrl : ['(aucune)']));
    l.push('Erreurs :', ...(DG.erreurs.length ? DG.erreurs : ['(aucune)']));
    l.push('Derniers paquets (hexadécimal | texte) :', ...(DG.paquets.length ? DG.paquets.slice(-20) : ['(aucun)']));
    if (DG.essais.length) l.push('Essais :', ...DG.essais);
    return l.join('\n');
  }

  function ouvrir() {
    let dlg = document.getElementById('dlgDiagUsb');
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'dlgDiagUsb';
      dlg.style.cssText = 'max-width:900px;width:94vw;border:1px solid #c7cfdb;border-radius:12px;padding:16px';
      dlg.innerHTML = `<h3 style="margin:0 0 6px">🔍 Diagnostic USB du dynamomètre</h3>
        <p class="small muted" style="margin:0 0 10px">Tirez légèrement sur la pince pendant que cette fenêtre est ouverte, puis faites une capture d'écran (ou « Copier ») et envoyez-la.</p>
        <pre id="dgTxt" style="background:#0f172a;color:#e2e8f0;padding:10px;border-radius:8px;max-height:55vh;overflow:auto;font-size:12px;white-space:pre-wrap"></pre>
        <div class="row" style="gap:8px;justify-content:flex-end;margin-top:10px">
          <button id="dgStart">Relancer le flux</button><button id="dgEssais">Lancer les essais</button><button id="dgCopy">Copier</button><button id="dgClose" class="primary">Fermer</button></div>`;
      document.body.appendChild(dlg);
      const peindre = () => { const t = dlg.querySelector('#dgTxt'); if (t) t.textContent = rapport(); };
      dlg.querySelector('#dgClose').onclick = () => dlg.close();
      dlg.querySelector('#dgCopy').onclick = async () => { try { await navigator.clipboard.writeText(rapport()); dlg.querySelector('#dgCopy').textContent = 'Copié ✓'; } catch (e) { alert('Copie impossible : faites une capture d\'écran.'); } };
      dlg.querySelector('#dgStart').onclick = async () => { const d = ACQ.drv; if (!d || !d.ctrl) return alert('Connectez d\'abord le dynamomètre (source « Dynamomètre USB »).'); try { await d.ctrl(0x21, 0); await d.ctrl(0x21, 1); } catch (e) { /* noté */ } peindre(); };
      dlg.querySelector('#dgEssais').onclick = async () => { const d = ACQ.drv; if (!d || !d.dev) return alert('Connectez d\'abord le dynamomètre (source « Dynamomètre USB »).'); const b = dlg.querySelector('#dgEssais'); b.disabled = true; b.textContent = 'Essais en cours…'; try { await essais(d); } finally { b.disabled = false; b.textContent = 'Lancer les essais'; peindre(); } };
      dlg.addEventListener('close', () => clearInterval(dlg._t));
      dlg._peindre = peindre;
    }
    dlg._peindre(); clearInterval(dlg._t); dlg._t = setInterval(dlg._peindre, 700);
    dlg.showModal();
  }
  DG.ouvrir = ouvrir;

  /* Bouton dans l'onglet Acquisition (source USB) */
  const va = viewAcq;
  viewAcq = function (g) {
    let h = va.apply(this, arguments);
    if (ACQ.src === 'usb') h = h.replace(/(<button id="tare"[^>]*>[^<]*<\/button>)/, '$1<button id="diagUsb" title="Voir ce que le dynamomètre envoie (pour le dépannage)">🔍 Diagnostic USB</button>');
    return h;
  };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#diagUsb')) ouvrir(); });

  /* L'interface choisie est retenue pour les essais « interface » */
  const claimAvant = USBDevice.prototype.claimInterface;
  USBDevice.prototype.claimInterface = function (n) { if (ACQ.drv && ACQ.drv.dev === this) ACQ.drv.ifc = n; return claimAvant.apply(this, arguments); };
})();
