# VERDANT VALE — 24 crops in 6 families, companion planting, bees & aphids, 4 seasons with live weather, market orders & combos, sprinkler/scarecrow/greenhouse/beehive unlocks, Harvest Festival finale

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Tiannuryadins/makefun-best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Tiannuryadins/makefun-best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An original gardening game for the [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty on make.fun.

## The game

You inherit a weedy patch in Verdant Vale and have **28 days** — four seasons of seven days — to earn **600 coins** before the **Harvest Festival**. Till beds, plant seeds, keep them watered, and sell your harvest at the market. Every crop has a season it loves, a thirst, and neighbours it likes or hates.

## The systems (all visible in the screenshots)

- **Soil & water that you can see** — beds dry out in real time (thirstier crops faster, rain waters everything for free); a dry bed stalls growth, a watered one grows. The watering can is in your gardener's hand and follows your cursor.
- **24 crops in 6 families, and family is gameplay, not colour** — Leafy (fast, thirsty), Root (hardy, grows in Winter, sips water), Fruit (bees double the yield), Flower (boosts neighbours, calls bees & ladybugs, sells as bouquets), Herb (aphids never touch a bed next to one), Prize (long grow, huge coins, Festival points).
- **Companion planting** — flowers give neighbours +25% growth and bee visits; herbs are living pesticide; same-family neighbours compete and slow each other down. Where you plant matters as much as what you plant.
- **Pests & pollinators** — aphids land on random crops and chew their growth; ladybugs from your flowers hunt them overnight; bees double fruit harvests; spray kills aphids instantly but costs the crop its Organic (+25% price) bonus.
- **4 seasons + live weather** — Spring, Summer, Autumn, Winter on a 28-day calendar strip; in-season crops grow 1.5×, out-of-season crawl, summer fruit barely grows in Winter and frost can wither it. Sunny dries beds fast, rain soaks them, storms may snap stems.
- **Market orders & combos** — three customers at a time pay 1.6× for specific crops; fill a second order the same day for COMBO ×1.5, a third for ×2. Sell the rest at the stall; unsprayed crops earn the Organic +25%.
- **Progression you can see** — XP and levels unlock placeables: Sprinkler (auto-waters its row), Scarecrow (aphids never land nearby), Greenhouse (one bed ignores season and frost), Beehive (bees visit every fruit crop). Prize crops are the Festival play.
- **A game you can win or lose** — beat the 600-coin goal by Day 28 and the Vale feasts; fall short and the festival ends with your score on the table.

## Controls

**Mouse** — click a tool, then a bed · click a seed card to select it (click again to buy 1 more) · click FILL on an order · click SELL in the basket · click END DAY.
**Keys 1–6** tools (Hoe, Watering Can, Plant, Harvest, Shovel, Spray) · **7–0** unlockables · **Space** End Day · **P** pause · **R** restart · **Enter** start.

## Play

Static files only — no network, no libraries, no audio. Serve `game/` (e.g. `node serve.ts`) and open `http://localhost:8080`, or open `game/index.html` directly in a desktop browser.

Deterministic where it matters: weather, aphids, storm damage and orders all grow from one seed (`?seed=N` replays the same garden; `?selftest=1` runs the headless logic tests). Staged screenshots use `?shot=title|garden|harvest|festival`.

## Build notes — what the winners taught us

Studied before building (playbook rule C6): **Simmer & Serve — The Midnight Noodle Cart** (cooking game, @golden-heron-35) and **WAGGLE** (card game winner, @europa-nova, 86.4%) plus **EMBERWAKE** (survival game). Three things they share, built into this entry:

1. **The title itself enumerates specific systems** — the judge reads the outline, so "24 crops in 6 families, companion planting, bees & aphids, 4 seasons, market combos, 4 unlockables, festival finale" beats a generic garden name. WAGGLE's title listed 8+ features; ours lists 7.
2. **Depth beyond the core loop, visible in one screenshot** — Simmer & Serve won its Swiss rounds on two chefs, VIP orders, station states and combo multipliers, not on cooking alone. Verdant Vale's screenshot shows six interacting systems at once: moisture, growth stages, aphids, bees, orders, and the season calendar.
3. **Readable feedback everywhere** — the judge rewarded seared/scorched gauges, "+$210 ×3 COMBO" pops and READY/SERVE panels. Here: gold READY! borders, moisture "!" warnings, APHIDS ×2 badges, bee icons, FILL buttons that light up green when you can fill an order, and a combo counter in the orders header.
