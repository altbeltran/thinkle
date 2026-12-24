# Security, trust and legal risk

_Proposal, 23 December 2026. **Of the controls below, only those marked "built" exist.** This is research, not legal advice._

Labels: **[V]** page opened (read through a tool, so check exact wording) · **[S]** search results only · **[D]** sources disagree · **[R]** recommendation.

## The short answer

- Matches, ranks and profiles are fine **if** Thinkle collects almost nothing and has no open chat.
- **Paid-entry contests with prizes, tradable NFTs and a token carry the serious legal risk.** Leave all three out.
- Every link to children makes the crypto parts harder. Thinkle is made for all ages, so the two should not live in the same app.

## What each feature needs

| Feature                               | Verdict            | Main condition                                                  |
| ------------------------------------- | ------------------ | --------------------------------------------------------------- |
| Matches, guest identity, leaderboards | **Yes, with care** | Child privacy; no contact with strangers beyond preset messages |
| Earned Gems, no cash-out              | **Yes**            | Never usable for prize entry                                    |
| Direct sale of looks                  | **Yes**            | Store billing                                                   |
| Free-entry sponsored tournament       | **Yes, with care** | Permit and rules, per country                                   |
| Paid or Gem entry with prizes         | **No**             | Gambling and store rules                                        |
| Random paid items                     | **No**             | Restricted or banned in several places                          |
| NFT looks                             | **Not now**        | Adults only, limited countries, legal advice                    |
| Resale marketplace                    | **No**             | May need a crypto licence                                       |
| Transferable token                    | **No**             | Same, plus securities law                                       |

## Philippines

| Topic                      | What we found                                                                                                                                              | Meaning for Thinkle                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **Crypto services**        | SEC rules of May 2025 cover crypto-asset services **and those who market them**, with ₱100 million capital reported **[S]** [1]                            | Running a marketplace or promoting someone else's could fall inside      |
| **Are game NFTs covered?** | **Unclear.** A January 2025 draft did not mention NFTs or game items **[V]** [2]. We could not open the final text                                         | Do not assume they are exempt                                            |
| **Handling crypto**        | The central bank's freeze on new licences was extended with no end date in September 2025 **[V]** [3]; no later change found                               | Doing this ourselves looks closed                                        |
| **Prize contests**         | An executive order reportedly treats unauthorised online gaming as illegal **whether skill or chance**. Contests without a stake are permitted **[V]** [4] | "It's a game of skill" is not a defence. Entry must be free              |
| **Promotions**             | Games and contests with prizes need a DTI permit before launch. Fee from ₱1,000 to ₱5,000 **[V]** [5]                                                      | Plan for it before the first sponsored event; confirm it applies to apps |
| **Children's data**        | Under 18 counts as a child; a child privacy assessment is called for **[S]** [6]                                                                           | Collect nothing personal                                                 |
| **New child-safety law**   | House and Senate bills differ and may reach games **[V/S, D]** [7]                                                                                         | Watch before launching online play                                       |
| **Tax**                    | 12% VAT applies to digital services used in the Philippines, games included **[S]** [8]                                                                    | Ask an accountant                                                        |

## Stores

- **Google.** Tokenised items must be declared. Apps may not promote earning from them, sell a chance at an unknown NFT, or use NFTs as a stake **[V]** [9]. Taking money for a chance at a prize is a violation without an approved gambling licence **[V]** [10].
- **Apple.** People may view NFTs they own, but **owning one may not unlock anything in the app** **[V]** [11]. An NFT that gives Mo a hat could break that rule. The developer must be the official sponsor of a contest.
- **Families (Google).** Apps for mixed ages need an age screen or child-safe tools throughout, and social features need safety reminders and adult controls **[V]** [12].

## Children and other countries

- **US:** the updated children's privacy rule has applied since 22 April 2026. Lasting identifiers count as personal information, with a narrow exception **[V]** [13]. Some states now require apps to use the store's age signal; Texas is in force and others follow in 2027 **[V, D]** [14].
- **EU:** parents must agree for children under 16, or as low as 13 depending on the country, where consent is the legal basis **[V]** [15]. NFTs sold in series may be covered by crypto law **[V]** [16].
- **UK:** limits on strangers contacting under-16s, games included, are planned for spring 2027 **[V]** [17].
- **US view of game items:** a March 2026 SEC interpretation says digital collectibles are not securities by themselves, but selling them with profit promises can change that **[V]** [18].
- **South Korea and China:** exclude from any blockchain feature **[V/S]** [19].

## Security controls

| Risk                     | Control                                                                                                                                                                                                                                                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stolen identity          | _Friend Match, built:_ a random pass from the server, useful only while its room exists, kept in the app's ordinary storage. _MMR, built:_ a card sealed by the server, kept on the phone. _Before leaderboards:_ a lasting secret in the phone's secure storage; the server keeps only a hash. Optional sign-in later for moving phones |
| Fake results             | _Built._ Server decides every answer, time and winner ([MULTIPLAYER.md](MULTIPLAYER.md))                                                                                                                                                                                                                                                 |
| Bots and farming         | Daily Gem limit, impossible-speed checks, genuine-app check for ranked play, nothing worth selling                                                                                                                                                                                                                                       |
| Matchmaking abuse        | _Built:_ only 5 matches a day between the same two people change MMR, and leaving is a loss. _Later:_ limits on leaving early, limited room-code guesses                                                                                                                                                                                 |
| Flooding                 | Limits by identity and by address, small message size, one match per player, strict message checking                                                                                                                                                                                                                                     |
| Database                 | Only the server can write. Row-level rules on. Daily backup and a tested restore                                                                                                                                                                                                                                                         |
| Admin mistakes or theft  | Separate admin login with two-step sign-in; every action recorded; no shared passwords; least access. Unused access removed, which is what failed at Ronin                                                                                                                                                                               |
| Secrets                  | In the server's settings, never in the repository. **The repository is public today**                                                                                                                                                                                                                                                    |
| Personal data            | None collected; answers deleted after 30 days; "Delete my online profile" button                                                                                                                                                                                                                                                         |
| Unsafe names or messages | Generated names and preset messages only                                                                                                                                                                                                                                                                                                 |

**Only if the blockchain gate is ever passed**

| Risk                        | Control                                                                                            |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| Proving a wallet            | Player signs a one-time message; never ask for a key or seed phrase                                |
| Ownership going out of date | Read from the chain after enough confirmations, recheck daily, chain wins                          |
| Contract faults             | Standard audited code, small contract, tests, independent review, pause switch, test network first |
| Minting key                 | Managed key service, daily limit; admin rights need several people                                 |
| Marketplace                 | Do not run our own                                                                                 |

## Biggest risks

| Risk                                 | Chance                | Harm   | Answer                                                                                                                  |
| ------------------------------------ | --------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| Nobody to play against               | High                  | High   | Friend matches first                                                                                                    |
| Time goes to infrastructure, not fun | High                  | High   | One milestone at a time, each with a stop rule                                                                          |
| ~~Artwork licence unresolved~~       |                       |        | Settled on 24 December 2026: replaced by our own artwork. The old pictures are still in the public repository's history |
| Child-privacy mistake                | Medium                | High   | Collect nothing; legal review before online launch                                                                      |
| Crypto rules broken by accident      | High if NFTs are sold | High   | Do not sell NFTs                                                                                                        |
| Cheating empties the ladder          | Medium                | Medium | Server scoring, no cash prizes                                                                                          |
| Players turned away by crypto        | Medium                | Medium | Keep it out of the app                                                                                                  |

## Ask a lawyer before

1. **Online play launches:** children's consent and privacy in the Philippines, US, EU and UK.
2. **The first prize event:** gambling rules, the DTI permit, and contest law in each country allowed to enter.
3. **Any NFT:** whether the SEC rules cover looks, resale, or marketing by an unlicensed app; tax.

## Not verified

The final SEC circulars, the central bank memo, the executive order's own text, the UK children's code, EU crypto law's own text, Belgium's loot-box position, and any Philippine change after October 2026.

## Sources

Checked 23 December 2026.

1. [Baker McKenzie](https://insightplus.bakermckenzie.com/bm/capital-markets/philippines-sec-issues-rules-and-guidelines-on-crypto-asset-service-providers-casp)
2. [Draft rules, BitPinas](https://bitpinas.com/regulation/full-text-draft-proposal-on-sec-rules-on-crypto-assets-service-providers/)
3. [Newsbytes.PH, September 2025](https://newsbytes.ph/2025/09/02/bsp-extends-moratorium-on-new-vasp-licenses/)
4. [Chambers, Gaming Law 2026: Philippines](https://chambers.com/practice-guides/guides/gaming-law-2026/philippines/law-and-practice)
5. [DTI sales promotions](https://fairtrade.dti.gov.ph/?p=43)
6. [National Privacy Commission advisory 2024-03](https://privacy.gov.ph/wp-content/uploads/2024/12/Advisory-2024.12.17-Guidelines-on-Child-Oriented-Transparency-w-SGD.pdf)
7. [Interaksyon, October 2026](https://interaksyon.philstar.com/politics-issues/2026/10/13/320443/lower-house-bill-minors-social-media-access/amp/) and [ID Tech](https://idtechwire.com/philippine-house-approves-under-13-social-media-restrictions/)
8. [PwC Philippines](https://www.pwc.com/ph/en/tax/tax-publications/tax-alerts/2025/tax-alert-9.html)
9. [Google: blockchain content](https://support.google.com/googleplay/android-developer/answer/13607354)
10. [Google: gambling, games and contests](https://support.google.com/googleplay/android-developer/answer/9877032)
11. [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
12. [Google: Families](https://support.google.com/googleplay/android-developer/answer/9893335)
13. [US children's privacy rule](https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm) and [FTC questions](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)
14. [Future of Privacy Forum](https://fpf.org/blog/comparing-enacted-app-store-accountability-acts/) and [JD Supra](https://www.jdsupra.com/legalnews/louisiana-delays-app-store-3163634/)
15. [GDPR Article 8](https://gdpr-info.eu/art-8-gdpr/)
16. [EU supervisors' crypto factsheet](https://www.eba.europa.eu/sites/default/files/2025-10/0b10e48a-1a95-404c-b771-8bdb6503aac1/Updated%20Joint%20ESAs%20Factsheet%20on%20crypto-assets_EN.pdf)
17. [UK government factsheet](https://www.gov.uk/government/publications/fact-sheet-new-rules-to-protect-children-online/fact-sheet-new-rules-to-protect-children-online)
18. [SEC interpretation, March 2026](https://www.govinfo.gov/content/pkg/FR-2026-03-23/html/2026-05635.htm)
19. [Edaily on South Korea](https://en.edaily.co.kr/news/eda202606195485/) (page opened) and [Reed Smith on China](https://www.reedsmith.com/articles/china-s-new-regulatory-framework-on-rwa-tokenisation-stablecoins-and-other-virtual-currency-activities/) (search result)
