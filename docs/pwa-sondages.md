# PWA Sondages — architecture

Document de référence. Mis à jour à chaque étape. Étape 1 validée le 9 décembre 2026, avec le hors-ligne et l’adresse `https://sondage.lecinematographe.ch`. Étape 2 validée le même jour. Étapes 3 à 7 réalisées le même jour.

## Décisions retenues

- Une seule PWA, dans le dossier `sondage/` de ce dépôt. Elle affiche tous les sondages actifs créés dans Kirby.
- Adresse prévue : `https://sondage.lecinematographe.ch`. Le dossier distant Infomaniak sera fixé au moment de créer le site, puis verrouillé dans un script de déploiement dédié.
- Le site public reste généré et déployé comme aujourd’hui, vers `/sites/lecinematographe.ch`.
- Les sondages se gèrent dans Kirby 4.8, onglet **Sondages** du site. Les réponses sont des fichiers JSON individuels dans `site/sondages-reponses/`, hors du web.
- Le manifeste, les icônes et le service worker n’existent que sur `sondage.lecinematographe.ch`.
- La première ouverture de la borne demande une connexion. Ensuite, l’application et le dernier contenu téléchargé restent utilisables sans réseau. Les participations validées pendant une coupure partent seules au retour de la connexion, tant que l’application reste ouverte.
- La newsletter passe par Mailchimp, déjà utilisé par le site. Kirby relaie l’adresse. Pas de clé API, sauf si le cinéma demande plus tard de forcer le double opt-in depuis le code.

## Existant

Deux dépôts.

| Dépôt | Rôle | Version |
|---|---|---|
| `lecinematographe.webapp` | Site public Nuxt, génération statique | Nuxt 3.10, Vue 3.4, Node 20.11 |
| `lecinematographe.admin` | CMS Kirby | Kirby 4.8.0, KQL 2.2.0, PHP 8.1–8.4 |

Le site public appelle `POST https://cms.lecinematographe.ch/api/query` sans authentification. Le CORS de `index.php` n’autorise que `http://localhost:3001` et `https://lecinematographe.ch`. `www.lecinematographe.ch` redirige vers l’apex. `sondage.lecinematographe.ch` n’a pas encore de DNS.

KQL reste réservé au site public. Les sondages ont leurs propres routes. Les participations ne sont pas des pages Kirby : KQL étant ouvert, il ne doit pas pouvoir les lire.

Neuf pages existent, toutes au modèle `default`. Le `JSON.parse` inutile de `app.vue` a été retiré : la navigation n’utilise que le titre, le lien et `show_in_nav`. La page `[slug].vue` n’est pas modifiée.

## Borne

`sondage/` est une application Nuxt statique, même principe que le site : `ssr: false`, `nuxt generate`. Pas de serveur Node chez Infomaniak.

Le service worker de cette origine :

- met en cache l’interface, les polices, le logo et les icônes après la première visite en ligne ;
- garde la dernière configuration et les derniers sondages reçus de Kirby ;
- ne répond jamais à un envoi de participation à la place du serveur.

Les réponses en cours de saisie restent en mémoire. À la validation :

1. s’il y a du réseau, envoi immédiat ; le message de confirmation Kirby ne s’affiche qu’une fois le fichier écrit ;
2. si le réseau manque ou que l’envoi échoue, la participation complète est mise dans une file IndexedDB, invisible à l’écran ;
3. un message distinct indique que les réponses sont conservées sur la borne et partiront au retour du réseau ;
4. l’écran revient à l’accueil et n’affiche plus rien de cette personne.

La file est renvoyée quand l’application est ouverte et que la connexion revient : événement `online`, retour au premier plan, et un contrôle régulier. Chaque entrée garde son identifiant. Un second envoi du même identifiant ne crée pas une seconde participation.

Safari sur iPad ne propose pas l’envoi en arrière-plan application fermée (Background Sync absent, décembre 2026). La borne en Accès guidé reste sur l’application : les envois en attente partent pendant qu’elle est affichée. Si l’application est quittée, la file reste sur l’iPad et part à la réouverture.

L’inactivité de 90 secondes efface le formulaire affiché. Elle ne supprime pas la file déjà validée, et n’interrompt pas un envoi en cours.

Le premier lancement, sans cache, affiche que la connexion est nécessaire.

## Kirby

Onglet **Site** : les sections actuelles, inchangées. Onglet **Sondages** : réglages de la borne, puis liste des sondages.

Les sondages sont les sous-pages d’une page conteneur absente de la navigation publique. L’onglet les affiche directement (`parent`). Chaque sondage a trois onglets : Configuration, Questions (1 à 6, identifiants Kirby stables), Réponses.

Routes du plugin `site/plugins/sondages/` :

| Route | Accès |
|---|---|
| `GET /api/sondages` | Public. Configuration et sondages actifs, sans réponses. |
| `POST /api/sondages/{id}/participations` | Public. Valide et écrit un JSON. Le même identifiant renvoie succès sans réécrire. |
| `POST /api/newsletter` | Public. Relaye vers Mailchimp. |
| Liste, suppression, export `.xlsx` | Panel, utilisateur connecté. |

Fichier de participation : `site/sondages-reponses/{id-sondage}/{id-participation}.json`. Il contient l’identifiant, la date, l’identifiant du sondage, la copie des questions au moment de l’envoi, et les réponses. Le dossier `site/` est déjà bloqué en HTTP.

L’export Excel couvre aussi les questions disparues depuis, une colonne par identifiant rencontré. Les cellules qui commencent par `=`, `+`, `-` ou `@` sont neutralisées.

Limite d’envoi volontairement large, car tous les visiteurs sortent de la même adresse IP de la borne. L’identifiant de participation couvre le double envoi.

## Newsletter

Le site poste déjà vers Mailchimp (`us22`, liste `7fe65e2807`) depuis `components/AppNewsletter.vue`. Aucune clé API n’est dans le dépôt.

La borne envoie l’adresse à Kirby. Kirby appelle le même point d’inscription Mailchimp. Le visiteur reste sur la borne. L’email de confirmation dépend du réglage déjà présent dans le compte Mailchimp. Une clé API ne sera ajoutée que si ce réglage ne suffit pas.

## Fichiers

Déjà en place :

- blueprints `site.yml`, `pages/sondage.yml`, `pages/sondages.yml` ;
- plugin `site/plugins/sondages/` (création du conteneur, copie publiée, stockage des participations) et templates qui renvoient au panel ;
- `app.vue` sans le `JSON.parse` inutile ;
- ce document.

Le dossier `site/sondages-reponses/` est ignoré par git, sauf son `index.html`. `index.php` autorise `https://sondage.lecinematographe.ch` et, en local, `http://localhost:3002`. L’application de la borne est dans `sondage/`. Son script de déploiement est `scripts/deploy-sondage-infomaniak.sh`. Il ne peut écrire que dans `/sites/sondage.lecinematographe.ch`.

## Déploiement

Le script du site public ne change pas de cible. Le script de la borne refuse tout chemin autre que celui du sous-domaine. Le dossier des réponses JSON n’est pas écrasé lors d’une mise à jour du CMS. Le DNS et le certificat Infomaniak de `sondage.lecinematographe.ch` sont un prérequis du déploiement, pas du développement local.

## Direction graphique

Relevé le 9 décembre 2026 sur le code du dépôt et sur https://lecinematographe.ch. À 1180 px de large, le site calcule une taille de texte de 34 px pour `html` et 23,8 px pour le corps.

### À reprendre

Le fond est noir, le texte blanc. Les titres, le menu et les boutons sont en **DIN Dong**, graisse 400, souvent en capitales. Les textes à lire sont prévus en **Inter**. Les fichiers utiles sont `assets/fonts/DINdong.woff2`, `assets/fonts/DINdong.woff`, `assets/fonts/InterVariable.ttf` et sa variante italique.

Le logo est le couple `assets/icons/leCinematographe-icon.svg` (l’œil) et `assets/icons/leCinematographe-logo_type--white.svg` (le nom). Sur la borne, l’œil et le nom restent dans l’en-tête, sans l’animation d’introduction de dix secondes.

Les séparations de titres sont le filet pointillé double de `.lc-typo-with-dot`. Les boutons du site sont en capitales, blanc sur noir, ou noir sur blanc avec la classe `lc-button--is-negative`, coins `--lc-radius` (0,25 rem). Les flèches prévues sont les guillemets « » de DIN Dong, fichiers `assets/icons/ui-left.svg` et `assets/icons/ui-right.svg`. Ils ne sont pas encore affichés sur le site. Sur la borne, le même signe sera du texte DIN, avec un nom accessible (« Question suivante », « Répondre au sondage : … »), parce qu’un SVG externe ne charge pas la police.

Les espacements viennent de `assets/style/_params.scss` : demi-gouttière 0,5 rem, gouttière 0,75 rem, grande gouttière 1 rem. La colonne de lecture du site tourne autour de 25 à 30 rem. On garde cette colonne centrée.

La borne garde la racine à 34 px en portrait comme en paysage. Le site la descend à 29 px sous 750 px. Sur un iPad en portrait, ce serait réduire le texte au moment où l’on a besoin du contraire.

### Couleurs

Jetons dans `assets/style/_params.scss`. Les contrastes ci-dessous sont calculés à partir du code hexadécimal, pour du texte courant (seuil 4,5:1).

| Jeton | Hex | Usage actuel | Texte blanc dessus | Texte de cette couleur sur noir |
|---|---|---|---|---|
| fond / texte | `#000` / `#FFF` | page, boutons | 21:1 | 21:1 |
| `--lc-color--blue` | `#0438D6` | identité | environ 8:1 | environ 2,6:1, insuffisant |
| `--lc-color--blue-light` | `#436AED` | calendrier, infos | environ 4,6:1 | environ 4,5:1 |
| `--lc-color--pink` | `#FF10ED` | bloc newsletter | environ 3,2:1, insuffisant | environ 6,5:1 |
| `--lc-color--orange` | `#FF6464` | date du jour | environ 2,9:1, insuffisant | environ 7,3:1 |
| `--lc-color--green` | `#A7FF00` | accent | environ 1,2:1, insuffisant | environ 17:1 |

Sur la borne, le texte et les boutons restent noir et blanc. Le rose, le bleu et l’orange servent de filet ou de repère, jamais de seul moyen de distinguer un choix. Un choix sélectionné reprend le bouton inversé : fond blanc, texte noir, plus un libellé ou une coche. Le bloc newsletter du site, rose avec texte blanc, n’est pas repris tel quel.

Inter ne s’affiche pas sur le site public : le CSS demande `/fonts/InterVariable.woff2`, qui n’existe pas. DIN Dong, elle, est bien empaquetée. La borne chargera les fichiers présents dans `assets/fonts/`, y compris Inter, pour que les textes d’explication soient lisibles.

### Ce qui ne va pas sur une borne

Le menu hamburger, le calendrier, les affiches, le lecteur vidéo, le pied de page et le sticker newsletter appartiennent au site. Les effets au survol ne servent pas au doigt. Les boutons du site font environ 17 px de haut de texte avec peu de marge : trop petits. Les zones d’appui de la borne visent au moins 44 px, plutôt 64 px pour les réponses et les flèches.

`public/iPad_ticketing_style.css` adapte la billetterie, pas l’identité du site. On ne s’en sert pas.

### Mise en page de la borne

En-tête fixe : œil, nom, retour à l’accueil. Une question occupe l’écran. Le titre du sondage reste en petites capitales DIN. L’intitulé de la question est grand, proche du titre de film (1,75 rem sur le site). L’explication est en Inter, plus petite. La progression est un texte « Question 2 sur 3 » et une barre blanche fine. Les choix sont de grands boutons empilés ou, pour l’échelle, une rangée de cinq. Le défilement, s’il est nécessaire, reste dans la question. L’en-tête et les flèches restent visibles.

L’accueil empile les sondages actifs dans la colonne centrale : titre, description, nombre de questions, bouton avec le nom du sondage et la flèche ». La newsletter est un bloc séparé, noir et blanc, pas une carte de sondage.

## Étape 3 — Onglet et blueprints

Fait dans le dépôt `lecinematographe.admin`, plus le retrait du parse dans ce dépôt.

L’écran Site du panel a deux onglets. **Site** reprend les textes de l’agenda et les pages actuelles, limitées au modèle `default`. **Sondages** contient la configuration de la borne et la liste des sondages.

Les sondages sont les sous-pages de `application-sondages`, créées automatiquement à la première visite de Kirby si la page manque. Cette page n’apparaît pas dans la liste des pages du site, ni dans la navigation publique. Son modèle renvoie au panel, comme le reste du CMS.

Chaque sondage a trois onglets :

- **Configuration** : titre, description courte, introduction, information, message de confirmation, affichage sur l’iPad.
- **Questions** : une à six questions, réordonnables. Le choix unique et le choix multiple ont chacun leur liste d’options. Le panel de Kirby 4.8 ne compare qu’une valeur exacte, donc une seule condition « choix unique ou choix multiple » n’affichait jamais le champ. Kirby enregistre un identifiant stable sur chaque question et chaque option. Il reste en place si on change l’ordre ou le libellé. Changer le type de réponse n’efface pas l’autre liste : elle reparaît si on revient à ce type.
- **Réponses** : texte d’attente. La liste, la suppression et l’export Excel viendront plus tard.

Un sondage vient d’être créé en brouillon. Il faut au moins une question, puis le passer en **Publié**, pour pouvoir le glisser et fixer son ordre. Le bouton **Afficher sur l’iPad** est indépendant : un sondage publié peut rester masqué. Une copie complète est publiée directement, pour garder un ordre.

Fichiers Kirby :

- `site/blueprints/site.yml`
- `site/blueprints/pages/sondage.yml`
- `site/blueprints/pages/sondages.yml`
- `site/plugins/sondages/index.php`
- `site/templates/sondage.php`
- `site/templates/sondages.php`

Fichier du site public : `app.vue`.

Rien n’est déployé.

## Étape 4 — Stockage des réponses

Les participations ne sont pas des pages Kirby. Chaque envoi validé devient un fichier `site/sondages-reponses/{id-sondage}/{id-participation}.json`. L’identifiant du sondage est celui de sa page Kirby. L’identifiant de participation est un UUID fourni par la borne. Un second envoi du même identifiant relit le fichier et ne l’écrase pas.

Le fichier contient la date locale (`Europe/Zurich`), la copie des questions au moment de l’envoi (intitulé, type, caractère obligatoire, options) et les réponses. Les choix sont enregistrés par identifiant d’option, pas par libellé : le libellé reste dans la copie. Un sondage abandonné n’est jamais écrit. Le stockage n’exige pas que le sondage soit affiché sur l’iPad. C’est l’API qui filtre la liste publique.

Les questions et les options doivent déjà avoir l’identifiant stable créé par le panel. Un choix doit avoir au moins deux options. Les réponses sont contrôlées avant l’écriture : option inconnue, question obligatoire vide, texte trop long, note hors de 1 à 5, oui/non autre que `oui` ou `non`, e-mail invalide. Le texte court est limité à 200 caractères, le texte long à 4 000, l’e-mail à 254.

Le dossier `site/` est déjà inaccessible en HTTP. Git ignore les JSON et les fichiers de verrou, et conserve `index.html`. L’écriture passe par un fichier temporaire puis un renommage, avec un verrou par sondage.

Fichiers : `site/plugins/sondages/src/Participations.php`, `site/plugins/sondages/src/ParticipationInvalide.php`, `site/sondages-reponses/index.html`, `.gitignore`.

Rien n’est déployé.

## Étape 5 — Routes API

Deux routes publiques, sans authentification, séparées de KQL :

- `GET /api/sondages` renvoie le titre et les textes d’accueil, le bloc newsletter (activé ou non, sans envoi), et les sondages publiés dont l’affichage iPad est activé. Chaque sondage contient ses questions et ses options, pas les participations. Un sondage publié mais mal configuré est omis. La réponse n’est pas mise en cache.
- `POST /api/sondages/{id}/participations` reçoit `{ "id": "uuid", "reponses": [...] }`. L’identifiant du chemin est celui de la page Kirby. Le corps est limité à 32 Ko. La réponse est `{ "status": "ok", "cree": true }` ou `cree: false` si cet identifiant existe déjà. Elle ne contient pas les réponses. Un sondage masqué sur l’iPad peut encore recevoir une participation déjà commencée. Un brouillon ou un identifiant inconnu répond 404.

Vingt nouvelles participations au plus par minute et par adresse IP. Un renvoi du même identifiant ne compte pas, pour laisser partir la file hors ligne. Au-delà, la route répond 429.

L’origine `https://sondage.lecinematographe.ch` est autorisée dans `index.php`, avec le site public déjà présent. En local, la borne tourne sur `http://localhost:3002` et appelle Kirby sur `http://localhost:8000`. `POST /api/newsletter` relaie l’adresse vers le formulaire Mailchimp déjà utilisé par le site. La consultation et l’export Excel ne sont pas encore des routes.

Rien n’est déployé.

## Étape 6 — Écran d’accueil

L’application est dans `sondage/`. En développement : `npm run dev` depuis ce dossier, sur le port 3002. Elle utilise le Nuxt déjà installé à la racine du dépôt. La génération statique reste `npm run generate` dans le même dossier.

L’accueil appelle `GET /api/sondages`. Le titre et l’introduction viennent de l’onglet Sondages. Un bouton Informations ouvre le texte d’information sans quitter la page. Les sondages publiés et affichés sur l’iPad s’empilent dans la colonne centrale : titre, description, nombre de questions, bouton Répondre. S’il n’y en a aucun, une phrase le dit, sans carte vide. La newsletter, si elle est activée, est un bloc séparé, noir et blanc, avec un filet rose. Son envoi n’est pas encore branché.

Le texte reste à 34 px en portrait comme en paysage. Les boutons font au moins 64 px de haut. Les titres et les boutons sont en DIN Dong, les textes à lire en Inter. L’œil et le nom sont dans l’en-tête, avec un lien de retour à l’accueil.

Les questions ne s’ouvrent pas encore : Répondre et S’inscrire restent sur l’accueil.

Rien n’est déployé.

## Étape 7 — Écrans de sondage

Répondre ouvre le sondage. S’il a un texte d’introduction, il s’affiche d’abord. Sinon, la première question. Une question occupe l’écran : nom du sondage, « Question 2 sur 6 », barre de progression, intitulé, explication, puis la réponse. Le texte d’information du sondage, s’il existe, ouvre une fenêtre sans effacer les réponses.

Les sept types sont là. Le choix unique, oui/non et l’échelle sont un seul choix : le bouton retenu passe en noir sur blanc, avec une case remplie. Le choix multiple en accepte plusieurs. Le texte court tient sur une ligne, 200 caractères, le texte long 4 000, l’e-mail 254. Une réponse obligatoire vide, ou un e-mail invalide, bloque la suite et le dit. Une réponse facultative peut rester vide. Précédent et Suivant restent visibles. Le dernier bouton est Terminer.

Les réponses restent en mémoire le temps du parcours. Revenir à l’accueil les efface. Terminer affiche qu’elles ne sont pas encore enregistrées : l’envoi, le message de confirmation et l’inactivité viendront à l’étape suivante. Rien n’est écrit dans `site/sondages-reponses/`.

La description d’un sondage accepte le gras et l’italique. Le texte d’information accepte aussi les liens. Ce sont les boutons natifs du champ texte de Kirby. L’API convertit ce Kirbytexte en HTML et ne conserve que les paragraphes, le gras, l’italique et les liens `http`, `https` ou `mailto`. Le texte d’introduction du sondage et le texte explicatif des questions ont été retirés du panel : ils étaient vides dans le contenu actuel. L’écran « Commencer » disparaîtra à l’étape suivante.

Le panel retire l’identifiant technique de chaque question et de chaque option. Le plugin en enregistre un autre, dans le contenu, à l’enregistrement et à la première lecture du catalogue s’il manque. Sans lui, un sondage affiché sur l’iPad n’apparaît pas : les réponses ne pourraient pas être reliées à la bonne question. Changer l’ordre, ou le libellé d’une seule ligne, conserve cet identifiant.

Rien n’est déployé.

## Design de la borne

L’accueil et les questions suivent les deux maquettes : fond noir, texte blanc, bandeau arrondi avec le logo et le bouton « i », filets pointillés qui s’estompent aux extrémités, boutons blancs compacts. L’accueil n’affiche plus de titre de bienvenue ni le nombre de questions. La newsletter est le champ e-mail et le bouton Envoyer du dessin. Chaque écran de question entre directement sur la question, avec « 1/3 », Précédent et Suivant côte à côte, Envoyer sur la dernière. « Retour à l’accueil » n’apparaît que dans un sondage, en bas.

Envoyer écrit la participation dans `site/sondages-reponses/`, affiche le message de confirmation de Kirby, puis revient à l’accueil au bout de cinq secondes. Un échec conserve les réponses. L’accueil relit le catalogue à l’ouverture, au retour sur l’onglet et toutes les vingt secondes. Une participation déjà commencée garde le sondage tel qu’il était au départ.

La file hors ligne et l’inactivité sont en place, décrites à l’étape 8. Le panel, l’Excel et l’installation iPad sont décrits aux étapes 9 et 11. Rien n’est déployé : le dessin se voit sur `http://localhost:3002`.

## Étape 8 — Envoi, file et inactivité

Envoyer tente d’abord le réseau. Le message de confirmation de Kirby ne s’affiche qu’après l’enregistrement du fichier. Si la connexion manque, ou si le serveur répond 429 ou 500, la participation est mise dans IndexedDB (`sondages-borne`, magasin `file`) avec son identifiant. L’écran dit que les réponses restent sur la borne, puis revient à l’accueil. Il n’affiche plus les réponses. Une erreur définitive (réponse illisible, sondage introuvable) laisse le formulaire ouvert pour réessayer, sans la mettre en file.

Tant que l’application est affichée, la file repart à l’événement `online`, au retour au premier plan, et toutes les vingt secondes. Le même identifiant n’écrit pas une seconde participation. Il n’y a pas d’envoi une fois l’application quittée : Safari sur iPad n’a pas Background Sync. Le cache de l’application elle-même viendra avec le service worker.

Après 75 secondes sans toucher, cliquer ou écrire, une fenêtre demande si la personne est toujours là. Continuer relance le délai. À 90 secondes, l’écran revient à l’accueil et les réponses non envoyées, ainsi que l’e-mail en cours de saisie, disparaissent. La file déjà validée reste. Un envoi en cours n’est pas coupé.

## Étape 9 — Consultation et Excel

L’onglet Réponses d’un sondage liste chaque participation : date de Lausanne, question, réponse en clair. Les choix affichent le libellé, pas l’identifiant. Supprimer retire le fichier JSON. Télécharger les réponses produit un `.xlsx` : une ligne par participation, la date, puis une colonne par question déjà rencontrée, y compris celles qui ont disparu du sondage. Une cellule qui commence par `=`, `+`, `-` ou `@` est précédée d’une apostrophe. Ces routes exigent une session du panel. Sans connexion, elles répondent 401.

## Étape 10 — Newsletter

Déjà en place : la borne envoie l’adresse à `POST /api/newsletter`, Kirby relaie vers le formulaire Mailchimp du site, et le message affiché est celui de Mailchimp.

## Étape 11 — Installation iPad

`sondage/public/manifest.webmanifest`, les icônes PNG et `sw.js` préparent l’ajout à l’écran d’accueil. Le service worker ne s’enregistre que sur le site généré, pas pendant `npm run dev`. Il garde l’interface, les polices, les icônes et le dernier catalogue Kirby. Il ne répond jamais à un envoi de participation. Au premier lancement, la connexion reste nécessaire.

Sur l’iPad, une fois le site en ligne : Safari, partager, « Sur l’écran d’accueil », puis Accès guidé.

## Étape 12 — Déploiement

Le script est prêt et n’a pas été lancé. Depuis la racine du dépôt, avec les variables `INFOMANIAK_HOST` et `INFOMANIAK_USER` :

```bash
npm run deploy:sondage:dry
npm run deploy:sondage
```

La génération pointe vers `https://cms.lecinematographe.ch`. La copie va uniquement vers `sites/sondage.lecinematographe.ch`, le dossier du compte Infomaniak. Le script s’arrête si ce dossier n’existe pas. Le site public et le dossier des réponses JSON ne sont pas touchés.

Le site Infomaniak est un site à part, au nom `sondage.lecinematographe.ch`. Le dossier du compte est `sites/sondage.lecinematographe.ch`.

## Étapes suivantes

1. Architecture — fait.
2. Analyse du design — fait.
3. Onglet Sondages et blueprints — fait.
4. Stockage des réponses — fait.
5. Routes API — fait.
6. Écran d’accueil — fait.
7. Écrans de sondage — fait.
8. Envoi, file hors ligne, inactivité — fait.
9. Consultation et export Excel — fait.
10. Newsletter — fait.
11. Manifeste, service worker, installation iPad — fait.
12. Script de déploiement — prêt, en attente du site Infomaniak.
