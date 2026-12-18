# Règles du dépôt — GAME HUB v2

## Ce dépôt

Le portail de jeux web de WarLike et ses jeux, un dossier par jeu. Site statique. Les jeux sont indépendants les uns des autres ; seuls le catalogue (`js/wgc-data.js`) et l'habillage commun (`js/game-shell.js`) sont partagés.

## Avant de proposer un changement

```sh
npm run check
npm test
npm run test:games
```

## Interdit ici

- Dire d'un jeu qu'il est « terminé », « certifié » ou « sans bug » sans les vérifications de `GAME_STATUS.md` (WL-HONEST-001). `DONE` est un rangement, pas une certification.
- Déplacer un jeu d'un dossier de statut à un autre sans demande du propriétaire, ou créer une deuxième copie d'un jeu.
- Modifier un jeu pour en corriger un autre : un défaut d'un jeu se corrige dans son dossier. Un changement de `js/game-shell.js` ou de `js/wgc-data.js` touche tous les jeux et se vérifie sur tous (`npm run test:games`).
- Ajouter une dépendance à un autre site (script, police, image, son). La liste `OUTSIDE` de `tests/all-games-browser.mjs` ne doit que raccourcir (WL-WEB-004).
- Élargir `_headers` : aucune origine nouvelle, et jamais d'origine extérieure pour les scripts, les styles ou les polices. Les exceptions nommées ne font que disparaître. Un nouveau jeu n'écrit ni script en ligne ni `onclick="…"`, pour que `'unsafe-inline'` puisse être retiré un jour.
- Prendre une image, un son ou un modèle sur une boutique ou un site tiers sans licence écrite ; toute ressource tierce est copiée dans le dépôt et listée dans `THIRD_PARTY_NOTICES.md` (WL-REPO-004).
- Effacer les scores, commentaires ou sauvegardes des joueurs (WL-DATA-001). Clés : `wgc_scores_*`, `wgc_comments_*`, et celles propres à chaque jeu.
- Allonger `KNOWN_ERRORS` dans le test pour faire passer un jeu : une erreur se corrige.

## Autorisations

- Travail sur branche dédiée ; cinq pull requests ouvertes au plus (WL-PR-005).
- Ouvrir une PR, fusionner, modifier `main`, déployer : autorisation explicite du propriétaire (WL-PR-006).

## Règles communes

Ce dépôt suit la bible de production WarLike (dépôt `WarLike-Bible-`). Quand les capacités changent, le README et la version changent dans la même PR (WL-WORK-004).
