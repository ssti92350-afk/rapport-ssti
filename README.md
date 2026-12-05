# Rapport d'intervention SSTI

Formulaire de rapport d'intervention – requalification opérationnelle des thermosoudeuses (selon NF EN 11607).
Fonctionne sur téléphone, tablette et ordinateur, **même sans connexion internet**.

**Lien de l'application :** https://ssti92350-afk.github.io/rapport-ssti/

## Installation

- **Téléphone / tablette :** ouvrir le lien une première fois avec internet, puis
  - Android (Chrome) : menu ⋮ → « Ajouter à l'écran d'accueil » / « Installer l'application » ;
  - iPhone / iPad (Safari) : bouton Partager → « Sur l'écran d'accueil ».
  L'appli fonctionne ensuite hors connexion. Les mises à jour arrivent à la prochaine ouverture avec internet.
- **Ordinateur :** ouvrir le lien, ou télécharger `index.html` et l'ouvrir d'un double-clic (fonctionne hors connexion).

## Fonctions

- **Type de rapport choisi en premier** : *Rapport d'intervention* ou *Soudeuse de prêt*, puis le type de machine.
- Trois types de machine : **thermosoudeuse à défilement** (ex. HM3010DCV), **thermosoudeuse impulsion** (ex. HM660ASV) et **thermosoudeuse de fabrication sachets** (HM8000ASV : contrôles d'intégrité, rouleaux d'avancement et pièces de 2e / 3e niveau, contrôles température / pression > 350 N / longueur de coupe / essais de coupe, relevés T°, ts, tc, pression et longueur de coupe) ; les cases s'adaptent au type choisi. Le rapport HM8000ASV porte sa propre version, « Hm8000-ver1.0 », en pied de page.
- **Bac à ultrasons MEDISAFE SI PCF** (laveur à ultrasons, rapport de maintenance préventive et qualification) : contrôles de la carte PCF, test en eau, cartes XP droite (sonics 2) et gauche (sonics 1), cavitation et efficacité de nettoyage (Tosi, Tosi Lumcheck), test opérationnel, couvercle, contrôle visuel (cuve, transducteurs, tuyau d'irrigation) et conclusion de la qualification. Réponses Conforme / Non conforme / N/A ; les lignes mesurées ont une case de valeur avec l'attendu et l'unité (bar, s, A, nF, kHz, %, °C), en rouge si hors tolérance. Relevés par **cycle** (programme / n° de cycle, dosage détergent, T° lavage et désinfection sondes T1 / T2, résultat Tosi) et lots Tosi / Tosi Lumcheck. N° d'inventaire, fabricant MEDISAFE, titre « Maintenance préventive et qualification », norme ISO 15883-1 §6.10, version propre « SI PCF Edition 1.2 ». **N° de rapport automatique** AAAA-CCCCMMJJ/NN : année, 4 premières lettres du client, mois et jour de l'intervention, rang du rapport du jour pour ce client (ex. 2026-CHRO1205/01, puis /02), calculé d'après les rapports de l'appareil et de la GMAO ; un n° tapé à la main n'est jamais remplacé. Remarques / divers pré-remplies avec le texte du rapport type.
- **Autre type de soudeuse** : rubriques, points de contrôle (Contrôlé / Remplacé / N/A ou Oui / Non) et mesures modifiables selon la machine, avec le nom du type de soudeuse ; enregistrables comme **modèles** sur l'appareil pour les réutiliser.
- **Envoi automatique à la GMAO** (encadré « ☁ Envoi à la GMAO » dans « Rapports enregistrés ») : chaque rapport validé part dans la table `rapports_intervention` de la GMAO dès qu'il y a internet. Dans la GMAO (/ssti), la session de l'utilisateur connecté est fournie par la GMAO ; ouvert seul, connexion une fois avec ses identifiants GMAO. Identifiant fixe par rapport (pas de doublon) ; un rapport provisoire reçoit le numéro suivant de l'année (AAAA-Snnn, ou AAAA-SPnnn pour un prêt). Liste dans la GMAO : /rapports.
- **Déconnexion** (bouton marche/arrêt de la barre du haut, mobile, tablette et PC) : après confirmation, ferme la session GMAO de l'appareil et affiche « Déconnecté de la GMAO » avec « Fermer l'application » et « Se reconnecter ». Le rapport en cours et les rapports pas encore envoyés restent sur l'appareil et partent après la prochaine connexion. Ouvert dans la GMAO, le bouton renvoie à la déconnexion de la GMAO.
- **Nouveau rapport** en un appui : le formulaire repart vide ; le rapport en cours est mis de côté sur l'appareil et le bandeau « Reprendre ce rapport » permet de le récupérer. Depuis la GMAO, le bouton « Nouveau rapport » de la liste des rapports ouvre le formulaire vide (`?nouveau=1`).
- **Plusieurs machines identiques chez le même client** (rubrique « Information machine ») : liste des autres n° de série (saisis, ou proposés depuis la GMAO pour le même modèle chez ce client). Après le PDF de la première machine, « Machine suivante » reprend tout le rapport (points de contrôle, pièces remplacées, autres pièces, consignes et emballages, appareils de mesure, remarques, signatures) et ne vide que le n° de série, la date de fabrication, le compteur, les valeurs mesurées, les photos, les documents et les observations ; le n° de rapport passe au suivant (2026-S323 → 2026-S324), un provisoire reste provisoire. Un rapport non généré est mis de côté, récupérable.
- **Aide intégrée** (bouton « ? » de la barre du haut, aussi sans réseau) : panneau d'aide du rapport, limité aux rubriques qui s'appliquent au rapport en cours (intervention ou prêt, type de machine), avec recherche ; « Voir aussi les autres types de rapport » montre tout.
- **Barre de progression et menu « Aller à »** sous la barre du haut : nombre de rubriques remplies, état de chaque rubrique (complète / à compléter / vide / facultative), accès direct à une rubrique.
- **Photo sur une ligne** de contrôle (bouton 📷) : la photo va dans « Photos » avec la légende « Rubrique – ligne ».
- **Clients de la GMAO dans « Client »** : liste déroulante (bouton ▾) avec recherche par nom, ville, code postal ou contact ; le choix remplit Contact, Adresse et Code postal / Ville. Un nom tapé en entier, même sans accents ni majuscules, est reconnu et complète les coordonnées vides. La liste est lue avec la session GMAO (rapport ouvert dans la GMAO, ou connexion dans « Envoi à la GMAO »), gardée sur l'appareil pour marcher sans réseau et mise à jour toutes les 10 minutes. Un client absent de la GMAO peut toujours être saisi à la main. Traits d'union et abréviations ignorés pour reconnaître un client et ses machines : SAINT = ST, SAINTE = STE, CENTRE HOSPITALIER = CH, CENTRE HOSPITALIER UNIVERSITAIRE = CHU.
- **Machines du client dès le choix du client** : sous le champ Client, les machines de ce client dans la GMAO. Une seule machine connue : fabricant, modèle, n° de série et type de machine (défilement, impulsion, fabrication sachets, bac) remplis d'office. Plusieurs : un appui sur la machine de l'intervention remplit tout. Rien n'est remplacé si un n° de série est déjà saisi (confirmation demandée), ni sur un rapport rappelé ou un rapport de prêt. Une machine saisie pour la première fois est ajoutée aux machines du client dès la validation du rapport (sur l'appareil, même sans réseau), puis dans la GMAO quand le rapport y arrive (`machines_connues()`, migration 0057 de la GMAO).
- **Machines connues de la GMAO** (avec réseau, rapport relié à la GMAO) : dans « Information machine », les machines du client saisi (modèle et n° de série tirés des bons DMA / RMA et de l'historique des interventions) ; en rapport de prêt, les soudeuses du parc de prêt. Un appui remplit fabricant, modèle, n° de série et type de machine (défilement / impulsion). Dans « N° de série », les n° connus sont proposés dès 3 caractères et le client suit ; un n° tapé en entier complète client et modèle vides. Liste gardée sur l'appareil (fonction `machines_connues` de la GMAO, migration 0025).
- **Dictée vocale dans tous les champs de saisie** (intervention, prêt, autre type) : bouton « 🎤 Dicter » en bas à droite dès qu'un champ texte, numérique ou une zone de texte est sélectionné ; le texte s'insère au curseur ; mots « virgule », « point final », « à la ligne ». Pas sur les mots de passe, e-mails et dates.
- **QR codes machines** : `qr.html` crée et imprime des étiquettes (62 × 32 mm ou pastille ronde 44 mm) ; le lien du QR code (`?client=…&modele=…&sn=…&type=…`) ouvre le rapport pré-rempli et affiche les anciens rapports de la machine enregistrés sur l'appareil. Bibliothèque QR : `qrlib.js` (Kazuhiko Arase, licence MIT).
- **Intervention sous garantie** (rubrique « Demande formulée ») : case à cocher qui ouvre un encadré pour rappeler la machine en tapant le nom du client ou le n° de série. La recherche porte sur les rapports enregistrés sur l'appareil et, avec internet et une session GMAO, sur les rapports de la GMAO. Le rapport choisi remplit le n° et la date de l'intervention d'origine, ce qui avait été fait (type d'intervention, compteur, pièces remplacées, lignes ajoutées, remarques, conclusion) et les infos client / machine encore vides. À côté, le technicien saisit ce qui est modifié sous garantie. Dans le PDF, la rubrique « Intervention sous garantie » montre les deux encadrés côte à côte. Les relevés de mesures du rapport d'origine sont repris tels quels, et le rapport passe au même type de machine que l'original. La garantie vaut pour tous les rapports d'intervention : défilement, impulsion, autre type, tout type ajouté plus tard (ex. HM8000ASV) et toute nouvelle machine dès qu'elle a un premier rapport. Seuls les rapports de prêt ne sont pas concernés. En cochant la case, « Préventif » passe en « Curatif ». L'intervention sous garantie a **son propre n° de rapport**, le n° d'origine restant en référence : n° suivant de l'année donné par la GMAO (thermosoudeuses), ou n° provisoire que la GMAO remplace par le suivant à l'envoi, ou n° automatique client / jour (bac à ultrasons). Le PDF indique « RI n° … – sous garantie » et le rapport d'origine, le nom du fichier contient « GARANTIE », et la liste des rapports enregistrés le signale. Un n° de série différent du rapport d'origine est signalé, et la validation avertit si un encadré est vide.
- **Relevés de mesures non applicables** : case « N/A » en tête de la rubrique, pour tous les rapports d'intervention. Cochée, toutes les cases sont grisées et affichent N/A, à l'écran comme dans le PDF (titre « Relevés de mesures – non applicable »). Les valeurs déjà saisies sont gardées et reviennent si on décoche.
- **Notes manuscrites** (rapports de soudeuse : défilement, impulsion, fabrication sachets, autre type) : photo des notes (échantillon d'emballage, feuille), lecture par la GMAO (service Mistral, session GMAO du technicien) ou par Claude dans la version Claude. Le client est choisi par le technicien et n'est jamais modifié ; machine, points de contrôle, relevés et remarques sont pré-remplis et surlignés en orange. « Lire et remplir ce rapport » pour une machine ; « + Mettre en file » pour plusieurs machines chez le même client (une série de photos par machine) : sans internet, la file est gardée sur l'appareil et lue au retour de la connexion, puis « Ouvrir et vérifier » ouvre chaque rapport pré-rempli, qui quitte la file une fois validé.
- **Notes manuscrites et n° de rapport** : la lecture ne remplit jamais le n° de rapport (il vient de la GMAO) ; une date lue qui n'est pas récente (plus d'un an avant ou plus d'un mois après aujourd'hui) est ignorée et signalée. L'année du n° de rapport est celle de la date d'intervention seulement si c'est l'année en cours ou la précédente, sinon l'année en cours (la GMAO refuse aussi toute autre année, migration 0062).
- **Champs en orange** (lus dans les notes manuscrites) : un appui dans le champ ou sur la ligne vaut contrôle et retire l'orange, même sans changer la valeur.
- **N° de lot d'emballage** pour chaque emballage : imprimé dans le PDF s'il est rempli, absent sinon ; la validation propose de l'ajouter.
- **Compteur de pièces** (rapport de prêt, rubrique Équipement) : valeur relevée, ou case « N/A – pas de compteur de pièces » pour les machines sans compteur ; repris dans le PDF.
- **Logo commun** : le logo SSTI est intégré à la version en ligne et apparaît sur tous les rapports (intervention et prêt), à l'écran et dans le PDF, sur tous les appareils (il remplace un logo enregistré sur un appareil).
- **+ Ajouter une ligne** dans chaque rubrique de points de contrôle (tous types de machine) : intitulé, réponse (Contrôlé / Remplacé / N/A ou Oui / Non), commentaire facultatif, bouton Retirer. Case « Garder pour les prochains rapports de cette machine » : la ligne revient automatiquement dans les rapports suivants pour ce type de machine (enregistré sur l'appareil). Les lignes figurent dans le PDF et dans les rapports enregistrés.
- **Rapport soudeuse de prêt** (modèle « SSTI RSP v1.0 », selon NF EN 11607-2) : n° RSP (ex. 2026-SP047, ou « AAAA-SP provisoire »), date de départ, client avec pays, équipement, appareils de mesure, accessoires fournis (guide sachet, cordon, pédale, ruban encreur), preuves de contrôle (échantillons sachets, Seal check), type d'emballage (BOP, ULTRA, autre), critères de soudure (T°, pression, vitesse en défilement ou ts / tc en impulsion, intégrité de la soudure), SAV / remarques, conformité machine et signature du technicien. Titre, ligne norme et référence qualité réglables dans l'administration.
- Points de contrôle en boutons : Contrôlé / Remplacé / N/A, ou Oui / Non. SEALCHECK peut être barré quand l'emballage ne permet pas le test.
- **N° de rapport réservé par la GMAO** (thermosoudeuses et rapports de prêt) : bouton « Demander le n° à la GMAO » sous le champ « N° de rapport ». La GMAO réserve le n° suivant de l'année (AAAA-Snnn, ou AAAA-SPnnn en prêt) avec sa fonction `reserver_numero_rapport` (migration 0055) : jamais donné deux fois, même à deux techniciens en même temps ; un n° réservé puis abandonné n'est pas redonné, d'où l'absence de demande automatique. Même réservation pour une série de machines et pour un rapport provisoire à l'envoi. Si la GMAO n'a pas encore la fonction, calcul d'après les rapports (sans réservation). Sans réseau ou sans session GMAO, un message l'indique et le rapport peut rester provisoire.
- **Appareils de mesure** enregistrés sur l'appareil : les appareils cochés sont affichés, les autres se choisissent dans un menu déroulant ; en thermosoudeuse impulsion, thermomètre et dynamomètre sont cochés d'office, en thermosoudeuse à défilement thermomètre, dynamomètre et tachymètre (décochables ; en changeant de type, un appareil coché d'office qui ne sert plus est décoché), avec **alerte d'échéance de certificat** dès 1 mois avant et alerte rouge une fois expiré.
- **Plusieurs emballages** par rapport, chacun avec sa consigne et ses mesures. Unités affichées dans le PDF.
- **Numéro provisoire** (« AAAA-S provisoire ») quand le numéro définitif n'est pas encore attribué : le PDF porte la mention et le filigrane « PROVISOIRE ».
- **Photos** (avec légendes) et **documents** joints : images en annexe du PDF, PDF / fichiers Office intégrés en pièce jointe.
- Signatures au doigt (technicien et client).
- **Validation obligatoire** avant la génération du PDF : liste des informations manquantes et des points à vérifier, case de confirmation et nom du validateur, mention « Rapport relu et validé par … » dans le PDF.
- Nom du fichier PDF : `2026-S323 HM3010DCV sn°438780 CH VIERZON.pdf` (n° RI, modèle, n° de série, client).

## Administration (réservé au responsable)

Lien en bas du formulaire : « Modifier l'en-tête et le pied de page (administrateur) », protégé par un code.

- Titre, ligne norme, société, adresse, téléphone, e-mail, **logo** (position et largeur réglables), changement du code.
- « Télécharger la version techniciens » : produit un `index.html` avec ces réglages intégrés. Le renommer `index.html` et le déposer dans ce dépôt pour mettre à jour l'appli de tous les techniciens.

> Le code administrateur empêche les modifications depuis le formulaire, mais le fichier reste modifiable par quelqu'un qui l'ouvre dans un éditeur de texte. Une protection complète (comptes par technicien) viendra avec la GMAO.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | L'application complète (formulaire, générateur PDF intégré, réglages) |
| `sw.js` | Fonctionnement hors connexion (mise en cache) |
| `manifest.webmanifest` | Installation sur l'écran d'accueil |
| `icon-192.png`, `icon-512.png` | Icônes de l'appli |

## Suite prévue

- Intégration dans la GMAO (Lovable) : classement automatique des rapports par client et par numéro (2026-S320, S321, S322…), liste d'appareils de mesure commune à l'équipe, comptes techniciens.
- Ajout des pages des documents PDF à la suite du rapport.


## Étalonnage chronomètre de paillasse

Appli d'étalonnage interne (procédure PRO-MET-001) : https://ssti92350-afk.github.io/rapport-ssti/etalonnage/

## Versions du formulaire

La version est imprimée en bas à droite de chaque page du PDF (« Form. V1 » ; « Hm8000-ver1.0 » pour le rapport HM8000ASV et « SI PCF Edition 1.2 » pour le bac à ultrasons, qui ont leur propre version, `VERSION_TYPE` dans `index.html`) et affichée en bas du formulaire (`VERSION_FORMULAIRE` dans `index.html`).
Chaque modification significative, validée comme nouvelle version, ajoute une ligne ici et dans `src/lib/versions.ts` de la GMAO ; la page Aide de la GMAO archive chaque version (notes en PDF + copie exacte du formulaire) dans Drive, dossier « Versions GMAO SSTI / Rapport d'intervention », recopié sur le Synology.
La référence documentaire par type de rapport (réf., version, date d'application, ex. ENR-SAV-07) se règle dans l'administration du formulaire.

| Version | Date | Changements |
| --- | --- | --- |
| V1 | 22/11/2026 | Première version référencée : rapports défilement, impulsion, autre type et soudeuse de prêt (SSTI RSP v1.0) ; clients et machines de la GMAO, série de machines identiques, plusieurs machines avec PDF séparés, validation avant PDF, numéro provisoire, envoi à la GMAO et à Drive, hors connexion. |
| V2 | 04/12/2026 | Intervention sous garantie (rappel de la machine par client ou n° de série, nouveau n° de rapport avec le n° d'origine en référence, travaux d'origine et modifications côte à côte, relevés repris), case N/A des relevés de mesures, n° de lot par emballage (imprimé s'il est rempli, proposé à la validation), types thermosoudeuse de fabrication sachets HM8000ASV (version propre Hm8000-ver1.0) et bac à ultrasons MEDISAFE SI PCF (version propre SI PCF Edition 1.2, n° automatique client / jour), lecture des notes manuscrites pour tous les rapports de soudeuse avec file de plusieurs machines lue au retour d'internet. |

