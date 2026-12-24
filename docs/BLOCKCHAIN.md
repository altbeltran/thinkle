# Blockchain and digital collectibles

_Proposal, 23 December 2026. **Nothing here is built, and there is no blockchain code in Thinkle.**_

Labels: **[V]** we opened the page · **[S]** seen in search results only · **[R]** our recommendation · **[?]** not verified.

## The short answer

1. **Do not add a blockchain now.** None of the features players would enjoy (matches, ranks, profiles, trophies, outfits) needs one. **[R]**
2. **Build collectibles as ordinary items first.** A trophy with an owner, a number and a date works from a normal database. If players come to value them, those same records can later be put on a chain.
3. **If the gate below is ever passed, start with Polygon**, standard contracts and a wallet provider that is not tied to one chain. Check again then: all three candidates changed their architecture or shut down a network in 2026.

## Would an NFT add real value to Thinkle?

| Idea                         | What the player wants          | Works without a chain?      | What a chain adds        | Verdict                              |
| ---------------------------- | ------------------------------ | --------------------------- | ------------------------ | ------------------------------------ |
| Achievement badges           | Show what I did                | Yes; 16 badges exist today  | Proof outside the app    | Ordinary item                        |
| Tournament trophies          | Show I won, with date and rank | Yes                         | Permanent public record  | **Best candidate**, non-transferable |
| Profile frames, effects      | Look special                   | Yes                         | Resale                   | Ordinary item                        |
| Seasonal and community items | I was there                    | Yes                         | Resale, use elsewhere    | Ordinary item first                  |
| Limited avatars              | Rarity                         | Yes, numbered by the server | Verifiable count, resale | Only if owners ask to trade          |

The honest case for a chain is narrow: **a record that outlives Thinkle and that Thinkle cannot change.** That suits trophies. Resale is the other benefit, and it brings nearly all of the legal, fraud and child-safety risk (see [SECURITY.md](SECURITY.md)).

**Rules for any collectible, on a chain or not [R]**

- Looks only: no extra time, points, XP, matchmaking or entry rights.
- What you buy is shown before you pay. Never random.
- No talk of price, profit, floor or investment.
- Losing a wallet never affects a Thinkle account or its progress.

## Polygon, Immutable and Ronin

|                                     | Polygon                                                                       | Immutable                                                                                                                                           | Ronin                                                |
| ----------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **State in 2026**                   | zkEVM network was shut down in July; the main PoS chain continues **[S]** [1] | Old Immutable X merged into Immutable Chain early in 2026 **[V]** [2]                                                                               | Became an Ethereum layer 2 in May 2026 **[S]** [3]   |
| **Still changing?**                 | **[?]**                                                                       | **Yes.** Moves to a new architecture by mid-2027; today's test network retires at the end of 2026 and its replacement is due in Q1 2027 **[V]** [4] | Move just completed                                  |
| **Fee for a simple transfer**       | About $0.0003 at one moment on 23 Dec 2026 (our calculation) **[V]** [5]      | **[?]** Expected to rise slightly after the move **[V]** [4]                                                                                        | **[?]**                                              |
| **Who can pay the fee**             | Tools for sponsoring are listed in the docs **[V]** [6]                       | Passport users are sponsored; who is billed is unclear **[V]** [7]                                                                                  | Studio must apply and be approved **[V]** [8]        |
| **ERC-721 / ERC-1155**              | Contract guides through Sequence **[V]** [9]                                  | Ready-made contracts for both **[V]** [10]                                                                                                          | Tooling not checked **[?]**                          |
| **Marketplace fee**                 | **[?]**                                                                       | 2%, plus the marketplace's own **[V]** [11]                                                                                                         | 0.5% + 2% **[S]** [12]                               |
| **Its own wallet on React Native**  | Sequence lists a React Native SDK **[V]** [9]                                 | **Not listed**; web, Unity and Unreal only **[V]** [13]                                                                                             | Yes; Expo not mentioned **[V]** [14]                 |
| **Trust and security**              | **[?]** Incidents not checked                                                 | One validator today; one sequencer after the move **[V]** [4]                                                                                       | $625M bridge theft in March 2022 **[S]** [3]         |
| **Activity**                        | **[?]**                                                                       | **[?]**                                                                                                                                             | Active addresses fell about 70% in 2025 **[S]** [15] |
| **Permission to launch a contract** | **[?]**                                                                       | **[?]**                                                                                                                                             | Sources conflict **[V/S]** [16]                      |

### Why Polygon would be first, if ever **[R]**

- **Immutable** has the best game tooling but no React Native wallet, and building during a migration means doing work twice.
- **Ronin** has the clearest React Native support. It also has falling activity, approval for sponsored fees, and a name tied to the exact story Thinkle wants to avoid.
- **Polygon** is general-purpose, measured fees are tiny, and it does not tie Thinkle to one games company. Shutting down zkEVM is a reminder that even large networks end.

This is a **weak preference, not a firm finding.** We have a measured fee only for Polygon, and no comparable user figures for all three. A paid decision needs those gaps filled.

## Wallets without seed phrases

_Account abstraction_ lets a wallet behave like an ordinary login. With ERC-4337 a "paymaster" can pay the player's fee, and EIP-7702 gives ordinary accounts the same abilities **[S]** [17].

| Provider                             | Free                        | Then                                                | Expo                                                                  |
| ------------------------------------ | --------------------------- | --------------------------------------------------- | --------------------------------------------------------------------- |
| **Privy** (owned by Stripe **[S]**)  | up to 499 monthly users     | $299 a month from 500, $499 from 2,500 **[V]** [18] | **Official Expo SDK**; needs a development build, no web **[V]** [19] |
| MetaMask Embedded Wallets (Web3Auth) | 1,000 active wallets        | $0.05 each; $69 plan **[V]** [20]                   | **[?]**                                                               |
| thirdweb                             | 1,000 wallets inside a plan | $0.015 each; lowest plan seen $99 **[V]** [21]      | **[?]**                                                               |
| Openfort                             | 2,000 operations a month    | $99 for 25,000 **[V]** [22]                         | **[?]**                                                               |

- Of the pages we opened, only Privy's was built around Expo. None confirmed Expo SDK 58.
- **Open blocker: age.** We could not find the minimum age for Immutable Passport or Ronin Waypoint, and Privy's developer terms do not state one. OpenSea requires 18 **[S]** [23]. Until a provider answers in writing, wallets are for verified adults only.
- Prices matter: at 500 monthly wallet users, Privy alone would cost more than all of Thinkle's game servers (see [MULTIPLAYER.md](MULTIPLAYER.md)).

## Which token standard

| Standard               | Good for                                  | Note                                                             |
| ---------------------- | ----------------------------------------- | ---------------------------------------------------------------- |
| **ERC-1155**           | Frames, effects, numbered editions        | Many item types in one contract, batch transfers **[V]** [24]    |
| **ERC-721 + ERC-5192** | Tournament trophies                       | Each is unique; "locked" ones cannot be transferred **[V]** [25] |
| ERC-2981               | Telling a marketplace the creator's share | **Payment is voluntary** and not enforced **[V]** [26]           |

**Recommendation:** ERC-721 with ERC-5192 for trophies first. Add ERC-1155 only if tradable editions are ever approved. Never plan a budget around royalties.

## How it would fit, without touching the game

```mermaid
flowchart LR
  App["Thinkle app<br/>(no blockchain code)"] --> API["Thinkle API"]
  API --> DB[("Database<br/>owns every item")]
  DB -- "queue: trophy approved for export" --> Bridge["Collectibles service<br/>(separate, optional)"]
  Bridge --> Chain["Standard contract"]
  Chain -- "ownership events" --> Bridge
  Site["Separate adults-only website<br/>connect wallet, claim trophy"] --> Bridge
```

- The app and game server never import a wallet or chain library. If the collectibles service is off, every match still works.
- Wallets live on a **separate website for adults**, which keeps the app suitable for children and simpler to approve.
- The database is the truth for non-transferable items. For transferable ones the chain is the truth, and the service copies ownership back after enough confirmations.
- The server never holds a player's key. The key that mints sits in a managed key service with a daily limit, and contract admin needs more than one person.

## Gate: when to look at this again

All of these, not most of them **[R]**:

1. At least 3,000 daily players for three months.
2. At least 20% of tournament winners look at or share their trophy.
3. At least 100 adult players ask, unprompted or in a neutral survey, to own or trade items outside Thinkle.
4. A Philippine lawyer has answered the questions in [SECURITY.md](SECURITY.md).
5. The wallet provider has confirmed its minimum age and Expo support in writing.
6. An independent contract review is paid for. Published ranges for a small contract run from $2,000 to $25,000, mostly from firms selling reviews **[S]** [27].

If the gate is not met, Thinkle has lost nothing: players still have their items.

## Not verified

Fees on Immutable and Ronin; minting cost on any chain; current user numbers for Polygon and Immutable; Polygon launch rules; incidents other than Ronin's; Coinbase's and Dynamic's own prices; whether any wallet SDK supports Expo SDK 58.

## Sources

Checked 23 December 2026.

1. [Polygon support: zkEVM](https://support.polygon.technology/support/solutions/articles/82000927750-recovering-funds-from-polygon-zkevm-the-claims-interface)
2. [Immutable X deprecation](https://docs.immutable.com/docs/products/immutable-chain/immutable-x-deprecation.md)
3. [The Block: Ronin moves to layer 2](https://www.theblock.co/post/400732/from-hack-to-op-stack-ronin-to-migrate-from-gaming-sidechain-to-ethereum-layer-2-four-years-after-lazarus-attack)
4. [Immutable OP Stack migration](https://docs.immutable.com/docs/products/immutable-chain/op-stack-migration.md)
5. [Polygon gas station](https://gasstation.polygon.technology/v2) and [CoinGecko prices](https://api.coingecko.com/api/v3/simple/price?ids=polygon-ecosystem-token,ronin,immutable-x&vs_currencies=usd&include_last_updated_at=true). The feed gives no units; we read them as gwei, for a 21,000-gas transfer.
6. [Polygon docs index](https://docs.polygon.technology/_llms/developer-docs/polygon-chain.txt)
7. [Immutable gas sponsorship](https://docs.immutable.com/docs/products/passport/gas-sponsorship.md)
8. [Ronin Waypoint: sponsor gas](https://docs.skymavis.com/mavis/ronin-waypoint/guides/sponsor-gas)
9. [Sequence docs index](https://docs.sequence.xyz/llms.txt)
10. [Immutable: deploy contracts](https://docs.immutable.com/docs/products/asset-contracts/deploy-contracts.md)
11. [Immutable orderbook fees](https://docs.immutable.com/docs/products/orderbook/fees.md)
12. [Ronin Market fees](https://docs.skymavis.com/mavis/ronin-market/explanation/fees)
13. [Immutable Passport overview](https://docs.immutable.com/docs/products/passport/overview.md)
14. [Ronin Waypoint React Native SDK](https://docs.skymavis.com/mavis/ronin-waypoint/reference/react-native-sdk)
15. [Cointelegraph, citing Nansen](https://cointelegraph.com/news/ronin-zksync-onchain-metrics-fell-most-2025)
16. [Ronin deploy guide](https://docs.roninchain.com/developers/smart-contracts/deploy) (no approval mentioned) and [guidelines](https://docs.roninchain.com/developers/smart-contracts/guidelines) (mentions an allowlist)
17. [Ethereum.org: building in 2026](https://ethereum.org/latest/building-on-ethereum-in-2026)
18. [Privy pricing](https://privy.io/pricing)
19. [Privy Expo installation](https://docs.privy.io/basics/react-native/installation)
20. [Web3Auth pricing](https://web3auth.io/pricing.html)
21. [thirdweb pricing](https://thirdweb.com/pricing)
22. [Openfort pricing](https://www.openfort.io/pricing)
23. [OpenSea terms](https://opensea.io/tosw)
24. [EIP-1155](https://eips.ethereum.org/EIPS/eip-1155)
25. [EIP-5192](https://eips.ethereum.org/EIPS/eip-5192)
26. [EIP-2981](https://eips.ethereum.org/EIPS/eip-2981)
27. [QuillAudits cost guide](https://www.quillaudits.com/blog/smart-contract/smart-contract-audit-cost-2026) and other sellers' guides
