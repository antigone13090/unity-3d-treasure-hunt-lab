# Architecture

`src/world.ts` porte la simulation et le schéma de niveau. `Island.tsx` synchronise les objets Three.js et le jeu à chaque image. `main.tsx` contient le tableau de bord d’élève et ses contrôles. `missions.ts` décrit les exercices, les motifs contrôlés et les QCM. Le score de progression représente la validation web.

Le moteur simplifié traite les collisions sur des volumes au sol orientés par la rotation Y. Le saut utilise une accélération verticale constante et un plan de sol. Les visuels des colliders servent à lire les interactions. Le moteur Unity construit ses propres colliders et applique la physique de Unity.

## Format JSON v1

Objet de tête : `version: 1`, `coins` (0 à 200), `seconds` (10 à 3600), `items` (jusqu’à 200). Chaque objet possède un `id` unique, un `kind` figurant dans `kinds`, trois listes XYZ `position`, `rotation` (degrés), `scale` et une chaîne `link` pour faire correspondre clés et portes. Chaque scène contient un seul `spawn` et un seul `chest`. Les positions jouables sont comprises entre -11 et 11 sur X et Z.

La hiérarchie suit la liste d’objets et la sélection est partagée avec la scène. LocalStorage conserve les brouillons, la progression et le dernier niveau sauvegardé. Le hash identifie la mission et reste compatible avec un hébergeur statique après actualisation.

Toutes les géométries, couleurs et illustrations 3D sont générées avec des primitives. Aucun asset externe. Les dépendances embarquées conservent leurs licences distribuées via npm.
