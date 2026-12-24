# Game economy and monetization

_Updated 24 December 2026. XP, Thinkle Plus, the four village resources and everything they buy exist today. **Gems, seasons and tournaments are proposals and are not built.**_

Labels: **[V]** page opened · **[S]** search results only · **[A]** assumption · **[R]** recommendation. Simulated numbers come from our own simulation.

## Village resources (built)

Four resources, earned only by playing. They cannot be bought, sold, sent or lost.

| Resource     | Earned in                | Skill           |
| ------------ | ------------------------ | --------------- |
| **Gold**     | Sum Sprint, Rainbow Math | Math            |
| **Wood**     | Digit Vault, Star Snap   | Memory          |
| **Stone**    | Pattern Path, Ink Trick  | Logic and Focus |
| **Crystals** | Hue Hunt                 | Colors          |

### What a round pays

```
right answers, minus one for every three wrong
  × how long an answer takes in that game
  × 1 (Easy), 1.5 (Medium) or 2 (Hard)
  = at most 60
```

| Rule                                                                               | Why                                                                               |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Slower games pay more for each answer: a color 0.8, a sum 1, a remembered number 3 | A minute is worth about the same everywhere, so there is no "best" game to repeat |
| Three wrong answers cancel one right one                                           | With four choices, tapping without looking earns nothing                          |
| 60 at most for one round                                                           | One endless round isn't better than a few good ones                               |
| Finishing today's workout: 15 of everything. Daily challenge: 20 crystals          | Rewards variety, not hours                                                        |
| Losing a duel or a battle still pays for right answers                             | Practice counts, whatever the result                                              |
| New village: 28 gold, 30 wood, 20 stone, 10 crystals                               | Twelve right answers in Sum Sprint make the castle grow for the first time        |
| Games played before the village existed add up to 100 of each, once                | Thanks for playing                                                                |

Every mode pays through one place, `rewardFor` in `src/world/rewards.ts`. No screen contains a price or a reward. A round is paid once, even if the results screen opens twice.

### What the village adds

| Source           | Adds                                          | Limit                                                        |
| ---------------- | --------------------------------------------- | ------------------------------------------------------------ |
| **Academy**      | 20%, 40% or 60% more of what the round earned | On top of the 60, so 96 at most                              |
| **Crystal Mine** | 2, 4 or 6 crystals                            | Never more than the round itself was worth                   |
| **Quests**       | 30 to 40 resources each                       | Three on the board; a collected one is replaced the next day |

Prices are in [VILLAGE_BUILDING_SYSTEM.md](VILLAGE_BUILDING_SYSTEM.md).

### Where it goes

| What                           | Gold      | Wood      | Stone     | Crystals  |
| ------------------------------ | --------- | --------- | --------- | --------- |
| Castle                         | 920       | 760       | 620       | 210       |
| Academy                        | 510       | 440       | 340       | 100       |
| Mine                           | 260       | 400       | 520       |           |
| Decorations (12)               | 1,070     | 405       | 630       | 445       |
| Research (9 steps)             | 360       |           | 1,320     | 1,500     |
| Creatures, 12 free ones        | 790       | 200       | 560       | 790       |
| **Everything without Plus**    | **3,910** | **2,205** | **3,990** | **3,045** |
| _Creatures in Plus lands (16)_ | _320_     | _860_     | _1,820_   | _320_     |

The Market gives a way out when one pile grows too high: two of anything for one of anything else. Swapping there and back loses three quarters, so it can't be used to make resources.

### How long it takes

| Player (simulated)     | Castle 5 | Everything built, made and researched | Every free creature grown too | All 28 creatures |
| ---------------------- | -------- | ------------------------------------- | ----------------------------- | ---------------- |
| Easy, 5 rounds a day   | Day 28   | Day 68                                | Day 81                        | Day 106          |
| Easy, 10 rounds a day  | Day 17   | Day 40                                | Day 55                        | Day 60           |
| Medium, 5 rounds a day | Day 22   | Day 54                                | Day 64                        | Day 83           |
| Hard, 10 rounds a day  | Day 10   | Day 25                                | Day 55                        | Day 55           |

The simulated player does the workout, collects quests, and builds the castle, Academy and Mine before decorations, research and creatures. Someone who saves only for the castle has it on day 20 on Easy. **Simulated, not measured with people.** Tests fail if a price change moves the easy path outside 12 to 30 days for the castle, or 35 to 90 for everything. To print these numbers, set `SHOW_PACE=1` and run `npx jest village`.

Creatures also need friendship, which only comes from playing their skill, so someone who plays a lot each day waits for hearts and not for resources. Prices for each creature are in [MONSTER_SYSTEM.md](MONSTER_SYSTEM.md).

**Known gap:** after everything is finished, resources pile up again. Seasonal decorations (Phase 5) are meant to fill this. Nothing is taken away to force spending.

**What cheating could do:** resources live on the phone and in the backup file, so someone could edit them. That only changes their own village. The match server never reads them. If villages ever become public (Phase 4), the server must keep its own record.

## The other layers

| Layer            | Job                                        | Can be bought?               | Can be sold or given? | State           |
| ---------------- | ------------------------------------------ | ---------------------------- | --------------------- | --------------- |
| **XP**           | Shows how much you have played and learned | Never                        | Never                 | **Exists**      |
| **Gems**         | Lets you choose a new look by playing      | **Not at first [R]**         | Never                 | Proposed, later |
| **Collectibles** | Remembers what you did                     | Some looks, at a clear price | Not at first          | Proposed, later |

A separate **rank** measures skill in online matches. It must never be mixed with XP: playing a lot is not the same as playing well.

## XP

Keep it as it is. Two additions when online play arrives:

- A match gives the same XP as an offline round of the same length, win or lose, plus a small bonus for the first match of the day.
- XP earned offline stays on the phone and never affects a public board, because backup files can be edited.

## Gems

### Earned, purchased, or both?

**Recommendation: earned only.** Selling Gems would bring:

- Store rules: Apple says bought currency may not expire **[V]** [1].
- EU guidance to show real-money prices and avoid currency that hides the cost **[V]** [2]. A proposed EU law would switch such purchases off for children by default **[V]** [3].
- Unused balances that players paid for and could ask to have refunded.
- A price tag that is harder to understand than "₱49".

If a look should be sold, **sell it directly for pesos.**

### Rules

| Control                   | Value to start with **[A]**                                                   |
| ------------------------- | ----------------------------------------------------------------------------- |
| Ways to earn              | Daily workout, daily challenge, first online matches of the day, season steps |
| Daily limit               | 60                                                                            |
| Prices                    | 300, 600 or 1,200, always visible                                             |
| New seasonal items        | About 5 a month, returning each year                                          |
| Transfer, trade, cash-out | None                                                                          |
| Used for prize entry      | **Never.** This could turn a contest into gambling                            |
| Where kept                | A server record of every gain and spend, never edited, only added to          |

### Does it balance?

2,000 simulated players of each type over a year, 72 items on offer by the end:

| Player  | Plays         | First item after | Items in a year | Spent | Left over |
| ------- | ------------- | ---------------- | --------------- | ----- | --------- |
| Light   | 2 days a week | 55 days          | 4               | 85%   | 314       |
| Regular | 4 days a week | 15 days          | 14              | 93%   | 551       |
| Keen    | Every day     | 7 days           | 34              | 98%   | 471       |

Balances stay small, so prices need not rise. **55 days is too long for a light player**, so give everyone 200 Gems at the start; the simulation then gives 20 days. A bot playing all day would earn 218,680 a year without the limit and 21,900 with it, and could not sell them.

### When

Not yet. All 24 premium looks belong to Plus and were promised to buyers, so **today there would be nothing to spend Gems on.** Build Gems with the first season, when new items exist.

## Making money

### What each idea in the brief is worth

| Idea                                          | Verdict                                                         | Why                                                                                                                                                           |
| --------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Thinkle Plus** (one payment, built)         | **Keep as the main income**                                     | Matches the app's promises; no yearly content burden                                                                                                          |
| **Direct sale of seasonal looks**, ₱49 to ₱99 | **Next**, once online play gives people someone to show them to | Clear price, low cost                                                                                                                                         |
| Premium themes                                | Fold into the line above                                        | One shop, not two                                                                                                                                             |
| **Sponsored tournament**, free entry          | **Try once** after 1,000 daily players                          | A named sponsor is not an ad during play. We found no reliable price for small tournaments                                                                    |
| Brand partnerships                            | Only through a tournament or a themed season                    | Must not reach children as advertising                                                                                                                        |
| Premium subscription                          | **Not now**                                                     | The app promises "no subscriptions". Games have the lowest conversion of all app types: 1.0% pay within 35 days **[V]** [4]. It also needs steady new content |
| Marketplace commission                        | **No**                                                          | See below                                                                                                                                                     |
| Creator marketplace                           | **No**                                                          | Needs review of every upload, licences and payouts. Too much for a tiny team                                                                                  |
| Collectible sales                             | Ordinary items yes, NFTs no for now                             | See [BLOCKCHAIN.md](BLOCKCHAIN.md)                                                                                                                            |

**Why not live on commission?** Large NFT marketplaces charge around 1 to 2.5% **[V/S]** [5]. If Thinkle players traded ₱100,000 of items, that is ₱1,000 to ₱2,500, before moderation, fraud and legal costs. Even the best-reported Web3 game example earned 94.8% from content and 5.2% from fees **[S]** [6].

### Store fees are changing

Google's new fee is 10% on the first $1 million a year, plus 5% when its billing is used. It reached the US, UK and Europe on 30 June 2026 and reaches the rest of the world, **including the Philippines, on 30 September 2027** **[V]** [7]. With Google billing that is still 15% in total, so our plans stay valid.

### Where the money goes

Pay for servers, stores, art and licences first. If a sponsor funds prizes, the prize equals the sponsor's money. **Thinkle never promises prizes from future players' payments.**

## Lines not to cross

- No advantage for money: no extra time, points, hints, rank or match choice, in any mode where people compete.
- No random paid items, countdown offers, fake discounts or "last chance" pressure.
- No paid or Gem entry to anything with a prize.
- No promise of earnings, ever.
- Nothing Plus buyers already own is sold again.

## Sources

Checked 23 December 2026.

1. [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
2. [Arthur Cox: EU principles on in-game currency](https://www.arthurcox.com/insights/eu-consumer-protection-new-principles-for-virtual-currencies-in-video-games/)
3. [Pinsent Masons: Digital Fairness Act proposal](https://www.pinsentmasons.com/out-law/analysis/digital-fairness-act-proposal-puts-video-game-monetisation-models-in-focus)
4. [RevenueCat, gaming 2026](https://www.revenuecat.com/state-of-subscription-apps-2026-gaming)
5. [Galaxy, 2022](https://www.galaxy.com/insights/research/nft-royalties) (2.5%, verified) and [OpenSea fee update](https://docs.opensea.io/changelog/opensea-fee-update) (1%, search result)
6. [eGamers on MapleStory Universe](https://egamers.io/?p=106818)
7. [Google Play service fees](https://support.google.com/googleplay/android-developer/answer/16954621)
