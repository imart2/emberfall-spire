# emberfall-spire

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/imart2/emberfall-spire/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/imart2/emberfall-spire/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall Spire** — a roguelike deckbuilder about playing with fire, literally. You are the Ashwarden, climbing a burning twelve-floor tower to rebind the Heartflame. Ember cards stoke your **Heat** meter: Heat adds damage to every attack, but ending a turn at 8+ burns you, so Frost cards vent it and Stone cards hold the line. Chain one school for **Resonance**, read enemy **intents**, draft from 30 cards across three schools, claim relics from elites, rest, trade, gamble on strange rooms, and face the Heartflame at the top. Seeded runs, potions, upgrades, card removal, synthesized sound — plain static files, no library, no network.

## Run it

```sh
# any static server works, e.g.
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

Mouse plays cards (click a card, then a target if asked); keys 1–9 play a card, E ends the turn. Add `?seed=anything` for a reproducible spire.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
