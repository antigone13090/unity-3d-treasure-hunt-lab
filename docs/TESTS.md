# Vérification du 4 décembre 2026

| Contrôle | Résultat |
| --- | --- |
| ESLint | Passé |
| Build TypeScript et Vite | Passé |
| Node | 7 tests passés : mouvement, collision, collecte, clés et portes, victoire, défaite, JSON |
| Playwright sur Chromium à 1366 × 768 | 4 tests passés : WebGL, déplacement, navigation et actualisation, progression, construction, sauvegarde, import/export et téléchargements |
| Contrôle d’archives | L’archive enseignant est séparée des sources et du site |
| Unity | Moteur indisponible ici. Compilation C#, génération de scène, Play Mode et import Unity à vérifier |
| GitHub Pages | HTTP 404 à l’adresse cible. Déploiement en attente de création du dépôt et de configuration Pages |

Vite signale un bundle principal d’environ 797 ko minifié, 216 ko gzip. Le débit d’images sur les postes du collège reste à mesurer.

## Rejouer

```bash
npm ci
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium
npm run e2e
```

Le test navigateur utilise le build servi sous le préfixe exact de Pages. La variable facultative `ISLAND_CHROMIUM` désigne un binaire Chromium existant.
