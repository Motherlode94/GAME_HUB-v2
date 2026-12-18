# WarLike Gaming — GAME HUB v2

Le portail de jeux web de WarLike : un catalogue de 60 jeux jouables dans le navigateur, avec recherche, filtres par statut, classement et scores locaux. Version 2.1.0.

Site statique, sans étape de compilation. Les scores et commentaires restent dans le navigateur.

## Lancer

```sh
python3 -m http.server 8765    # puis ouvrir http://localhost:8765
```

## État des jeux

| Dossier | Jeux au catalogue | Sens |
| --- | ---: | --- |
| `DONE/` | 28 | Classement historique « terminé » ; pas une certification |
| `A Faire/` | 27 | Prototypes et jeux en développement |
| `A Revoir/` | 5 | Projets à reprendre |

Le détail et les règles de promotion sont dans [`GAME_STATUS.md`](GAME_STATUS.md). **Un jeu rangé dans `DONE` n'est pas garanti sans bug.**

## Vérifier une modification

```sh
npm run check         # classement, catalogue, scripts et ressources (sans navigateur)
npm test              # tests Node
npm run test:games    # ouvre les 60 jeux dans un navigateur (demande Playwright)
```

Les autres essais navigateur (`tests/*-browser.mjs`, `tests/browser-portal-smoke.mjs`) attendent le site sur le port 8765 ; la CI les lance tous (`.github/workflows/quality.yml`).

`npm run test:games` échoue si un jeu s'arrête sur une erreur JavaScript, demande un fichier introuvable, ou se met à dépendre d'un autre site. Il prouve qu'un jeu **se charge et survit à ses premières secondes**, pas qu'il se joue jusqu'au bout.

## Organisation

| Chemin | Contenu |
| --- | --- |
| `index.html`, `leaderboard.html`, `qa.html`, `space.html` | Le portail |
| `js/wgc-data.js` | Le catalogue : la source de ce que le portail affiche |
| `js/game-shell.js`, `css/game-shell.css` | L'habillage commun des jeux (retour au catalogue, envoi des scores) |
| `DONE/`, `A Faire/`, `A Revoir/` | Un dossier par jeu |
| `A Faire/_shared/`, `DONE/_SharedAssets/` | Ressources partagées entre jeux |
| `vendor/` | Bibliothèques tierces servies par le site (voir `THIRD_PARTY_NOTICES.md`) |
| `scripts/`, `tests/` | Contrôles et essais |

## Limites connues

- **17 jeux prennent encore quelque chose sur un autre site** (surtout des polices Google) ; la liste exacte est dans `tests/all-games-browser.mjs`. Sans connexion, ou si ce site change, ils se dégradent.
- **Hack n Slash** (`A Revoir`) affiche comme sprites des images prises directement sur des boutiques de ressources (craftpix, gamedevmarket) et un hébergeur tiers. Les droits d'usage sont à vérifier avant toute mise en avant ; le jeu plante si ces images ne répondent pas.
- **No Man's Dawn** charge un modèle 3D depuis `threejs.org`.
- **Empire Game** (`A Revoir`) nomme un de ses objets `Map`, ce qui masque le `Map` du langage pour les autres scripts de sa page.
- Dix-huit dossiers de jeux à la racine (`_2D …`, `_3D …`) et le dossier `P.A/` ne sont pas au catalogue : ils ne sont ouverts par aucun essai.
- Pas de politique de sécurité (CSP) : beaucoup de jeux écrivent leurs scripts dans leur page, il faudrait les traiter un par un.
- Le portail charge ses polices depuis Google Fonts.
