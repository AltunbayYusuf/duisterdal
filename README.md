# Duisterdal

Een first-person 3D action-RPG in pixelstijl voor de browser: een open eiland, vier kerkers met eindbazen, levels, stats en gear.

## Spelen

`npm install` en daarna `npm run dev`, of `npm run build` en open `dist/index.html` door erop te dubbelklikken.

| Toets | Actie |
| --- | --- |
| ZQSD / WASD | Lopen |
| Pijltjes links en rechts | Draaien (kan ook met de muis) |
| Muis, linkermuisknop | Rondkijken, aanvallen |
| Spatie | Wegduiken (even onraakbaar) |
| E | Praten, openen, binnengaan |
| F | Drankje |
| I, M, Esc | Tas, kaart, menu |

Je voortgang wordt in de browser bewaard.

## Code

- `src/data.js`: alle mobs, bazen, zones, wapens en zeldzaamheden. Hier voeg je inhoud toe.
- `src/rules.js`: formules voor schade, XP, gear en prijzen.
- `src/world.js`, `src/dungeonmap.js`, `src/dungeon.js`: het eiland en de kerkers.
- `src/game.js`: gevechten, vijanden en buit.
- `src/ui.js`, `src/main.js`: schermen, besturing en beeld.

`npm test` controleert onder meer of elke zone op het juiste level te doen is en of elke kerkerkamer bereikbaar is.
