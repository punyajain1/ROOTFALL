# Crowns and corruption

In **Seize the Kingdom**, approach an agent, press **F** and choose **Private business · crowns and favors**. Press **J** and expand **Royal ledger** to check your balance, outstanding letter, favors, offers, suspicious payments, grain and payroll. All clocks use simulation seconds. A standard purse starts at 12 crowns. The kingdom has a fixed starting purse.

## Seven systems

1. **Earning and spending**. Carry a letter to the named contact for four crowns and a favor from the sender. Each sender offers one paid job. Return the letter to abandon it. Visit the market board for a shortage contract after accepting one from the person named in J. Bring Iris and Vale’s private leads to Vex for a manifest reward. Buy up to three units of grain from Vex and sell when the price rises. Prices and available cash can change. For a riskier route, steal under cover, threaten a debtor, divert a shipment with sworn Sable, or exchange a forged decree with sworn Maren. Taking these routes can raise exposure or trigger scrutiny.
2. **Negotiation**. Try “Offer 5 crowns” or “Bribe 4”. Each speaker offers a specific service. Review the service and confirm the displayed price within 45 seconds. Withdraw or counter before paying. A low offer may offend the agent. Some agents always report a bribe. Debt, cash, missed pay, integrity, greed, suspicion and trust shape the asking price. One successful arrangement per agent. A signature waiver still leaves special requirements intact.
3. **Wallets and favors**. Listen for a private lead to see financial details. Pay an outstanding debt to the creditor or ask sworn Vex to relieve Ash. Collect a favor for a service, spend one on a witness or settle a demand. Favors belong to individual agents. No cash is needed to start delivering letters or to pursue the original routes to the throne.
4. **Private trade**. Rowan sells disguises, forged decrees, key impressions and blanks. Distractions appear on alternate payroll cycles. Sell intercepted letters or intelligence at the risk of betraying a contact. Tomas offers supper, debt information, an informant and a hideout. Vale sells travel access. Cedric can forward a letter for a fee, earning a favor instead of the delivery reward.
5. **Payroll and income**. Every 180 seconds, Treasury wages flow to personal wallets. Agents buy supplies and service debts. The market returns tax to the vault up to its 60-crown capacity. A fully held institution earns a commission from the remaining market reserve, normally one crown or two for Merchants. The no-fee law suspends Guard and Merchant commissions. Bridge tolls draw on the same reserve. Long absences settle at most one payroll on return.
6. **Economic events and investigations**. Harvest, shortage and festival cycles alter trade. Sworn Vex can withhold grain and sworn Maren can delay one payroll. A suspicious payment opens a 75-second financial review. Additional dealings can shorten it. Declare the payment to Isolde for four crowns or spend a favor with the witness. An unsworn recipient may demand three more crowns within 90 seconds. Ignoring the demand risks exposure. This financial review is separate from the existing institutional audit.
7. **ROOT policy**. Secure the throne, six outside seats and the charter. The Architect’s Private business menu sets tax, salary scale and food relief. The next payroll applies these choices. High tax strains relations with independent Vex. Relief spends four available vault crowns to replenish grain. The separate charter votes and repeal controls remain accessible in ordinary conversation.

## Implementation and limits

- src/campaign/ledger.ts owns balances, the last 20 transaction entries, wages and reviews. src/campaign/business.ts builds available choices and checks them again on selection. The engine validates the speaker’s proximity and revision. Monetary offers use a small local grammar. Optional AI dialogue can refer to economic flags but cannot authorize a payment. No background model calls or new dependencies.
- A kingdom has one current letter, one active quote, one financial review and at most one outstanding hush-money demand. One review groups overlapping transactions under the original witness. The economy is a compact simulation with a common market reserve. NPC purchases and wage payments are simulated without individual trips to shops.
- The current book uses schema 3 in IndexedDB. The retired rootfall-v2 database is discarded on first load. Resetting the kingdom resets its economy. Campaign backup validation covers numeric balances, agent references, timers and history limits. The Node edition uses its existing SQLite campaign store. The Pages release uses IndexedDB.
- See tests/rf_economy.test.ts, scripts/test-pages.ts and scripts/test-kingdom.ts. Balance tuning still needs first-time player feedback.

## Paid contracts

At a marked target, **Shift + F** (or Shift plus your rebound interaction key) performs the tracked job step directly. **F** still opens choices. Branches, clues and battles require explicit decisions. Held parcels, documents and wagon cargo reflect the active stage.

The HUD follows one job and shows its next action, fee and remaining time. When two are active, choose **Track** in the journal. Combat takes priority. The waypoint leads to the entrance or exit, then to the object. It can point to an open bridge on the way. It does not route around every obstacle. The atlas marks destinations with gold squares and lets you hide place names.

In **Seize the Kingdom**, stand beside the wooden notice board east of the Village Market stalls. Press **F → Bounty board · paid contracts**. Patrons with open postings also offer **Ask about paid work**. Review a route before committing. Standard terms give more time. When the market can afford it, a faster deadline earns three extra crowns for completing the same route in 65% of the time.

| Job | Patron | When it appears | Standard pay | Seconds |
| --- | --- | --- | ---: | ---: |
| The last dispatch | Vale | Wages are current | 5 | 100 |
| Unpaid watch | Nyra | At least one agent has late wages | 7 | 150 |
| The false courier | Bram | Alternates with the hunt when there are at least four sacks | 8 | 180 |
| The tusked thief | Rowan | Alternates with the courier bounty | 8 | 240 |
| Bread before dawn | Sable | Fewer than four sacks | 10 | 140 or untimed |
| The payroll robbery | Vex | Every payroll cycle | 13 | 165 |
| The missing levy | Maren | Fewer than 30 crowns in the vault | 9 | 180 |

Press **J → Active contracts** for the next stop, clues and remaining simulation time. Press **F** at each named object or contact and choose the job action. Follow the fresh prints or match the seal to the correct die. A wrong answer costs 40 seconds. The hunt uses tracking and a snare through existing locations. Defeat the wild boar before setting the snare.

Two contracts can run alongside the existing letter and shortage errand. Each posting allows one attempt per payroll day. The board reacts to current conditions, and payroll refreshes attempts every 180 simulation seconds. Accepted terms carry across payroll. Jobs reserve their fee from the market when accepted. Abandon at the board or miss the deadline and that fee goes back to market. See **J → Royal ledger** for recent settlements.

Recovering grain or protecting the harvest increases stock. Wage recovery pays one crown toward the worst arrears if funds remain. Filing receipts at Town Hall moves up to 12 available market crowns to the vault. Vex can buy the receipts instead for double the agreed fee from his own wallet. That releases the market reservation and leaves a witness. Stealing the payroll chest raises exposure even if you later abandon the job. Fencing it triggers scrutiny.

The shared catalogue in `src/shared/rf_court.ts` and local rules in `src/campaign/contracts.ts` generate offers without inference. The local save includes job terms and progress, the escort repair and seal decisions, the last harvest outcome and bounded agent memories. Run `node --test tests/rf_contracts.test.ts` for rules and `node scripts/test-contracts.ts` against the running Pages preview for the offline acceptance and reload check.

## Six specialists

In **Seize the Kingdom**, open **J → Find paid work · Six specialists** for locations, directions, current activities and personal ranks. Find the cream dots on the minimap, approach on the surface and press **F**. Accept directly from the specialist. The public board still offers its own jobs and lets you abandon any paid contract. When your next step is a specialist, the full map marks that person.

| Specialist | Find near | Normal job and base fee | Alternative job and base fee | Trigger |
| --- | --- | --- | --- | --- |
| Garrick, bounty hunter | Guard Station | The bell thief · 8 | A tax collector vanished · 12 | Vault below 30 |
| Finn, hunter | Hermit’s Cottage | Winter pelts · 7 | Wolves in the grain · 12 | Stock below 4 |
| Silas, thieves’ guild | Broken Lantern Tavern | The brass till · 12 | Under the flour · 15 | High tax or stock below 4 |
| Mira, merchant | Village Market | A bolt of silk · 6 | Flour for the poor · 10 | Stock below 4 or grain price at least 6 |
| Alden, farmer | Alder Farmstead | Last sheaf · 6 | Broken pen · 10 | Stock below 5 |
| Dorian, mercenary | Caravan Camp | The mill road · 10 | No watch tonight · 14 | Any wages overdue |

Complete work for one specialist to go from **Newcomer** to **Reliable** (+2 crowns), then **Trusted** (+4 and a choice of either assignment). Ranks are independent. Expiry or abandonment loses one rank with that contact. A rush agreement adds another three crowns. The two-contract limit includes public work. Each specialist accepts one commission per payroll cycle and waits for outstanding work to finish.

Finn tests tracking through a choice of traps or blinds. Silas's thefts raise exposure and leave a payment witness. Smuggling removes a sack when available. Dorian's wagon follows you outdoors between checkpoints and fast travel is blocked during the escort. Defend the wagon from a road brigand or deserter before delivery. Grain deliveries replenish supply, the collector bounty can restore treasury funds and the emergency escort can settle arrears.

## Hunting and ambushes

Accept **The tusked thief** at the market, a hunt from Finn, or an escort from Dorian. Complete the first objective and walk five metres outdoors. A real-time encounter begins. The camera faces the opponent and movement is limited to lunges and sidesteps. A hunt puts the hunter at risk. An escort puts the wagon at risk. Both start with five protection points.

| Enemy move | Action | Effect |
| --- | --- | --- |
| Exposed | 1 · Strike | Deal three damage |
| Bite or axe swing | 2 · Block | Parry for one damage |
| Charge or heavy cleave | 3 · Dodge | Evade and counter for one damage |

Click the matching button or use the number keys. These keys temporarily replace abilities during combat. Watch the bar below the enemy’s name. The pale flash marks the defensive window. Block a bite or axe swing. Dodge a heavy attack. The green bar shows how long the opponent remains exposed. Strike early in this opening because the blade takes 0.24 seconds to land. Dimmed controls mean your character is recovering.

The first attack lands after 2.4 seconds. Follow-up attacks land every 2.25 or 2.65 seconds depending on the job. Light hits cost one protection point and heavy hits cost two. Combat and contract clocks keep running while you are away. A successful block or dodge counters for one damage. A dodge also works against a light attack but has a longer recovery. Defeat returns the reserved fee to the market and applies the usual reputation penalty. Victory clears the road. Complete the remaining clues and delivery to earn the posted fee.

For offline Chrome checks with prepared saves, run `node scripts/test-contracts.ts --wolf` and `node scripts/test-contracts.ts --escort` against the Pages preview. Append `--swap` to reverse the camera choices.

## The grain escort

When grain drops below four sacks, find **Bread before dawn** at Sable or the market board. Sending silver first at the crossing can create this shortage. Pick **Escort the grain** for an untimed trip. Quick sign-out and the speed bargain use the two original timed stops.

1. Inside Alder Farmstead, inspect the harvest tally beneath the rear window. Press F beside the cart on the left.
2. Repair the axle for free and carry grain from the right stack to the cart. Alternatively, hire a loaded cart for two crowns or spend a favor from Cedric.
3. Leave by the south exit. Walk the cart to the road seal. Pay one crown, turn the seal and risk exposure, or claim a waiver if Bram is sworn or you have reached Manipulator. With fewer than two sacks in stock, leave one for Lina instead of paying. If Ash has overdue wages, pay one directly to him instead. Riding is unavailable while carrying or escorting.
4. Return to Village Market and unload at the board. The market pays ten crowns and gains up to five sacks, capped at twelve. The oven lights at four sacks. An honest escort earns a favor from Cedric. A diverted delivery increases Isolde’s suspicion.
5. Ask Alden, Lina, Sable or Cedric about the shortage. Abandoning the job releases the reserved payout. New offers depend on stock and the payroll cycle.

The wagon trails the walking route and checks its center against traversable ground. Its short path buffer resets after a large position correction, interior transition or long obstruction. Wheel clearance and damage are outside the grain simulation. Delivery uses the player’s validated position at the board. A sack moves to the reserves on delivery unless reduced motion is enabled.

Alden sorts rails during the axle stage. Mira moves near the oven after a successful delivery when at least four sacks remain. A diverted shipment brings Garrick to the records post. Interactions and markers use the same positions as the rendered characters.

With the Pages preview running, run `node scripts/test-harvest.ts`. This imports an isolated shortage at the board without an accepted contract. Chrome goes offline before entering play. The script accepts the escort, walks to the farm, signs the tally, reloads, repairs and loads, pays the levy, walks to the board, verifies ten crowns earned and reloads to check the final purse and cleared HUD. The rental, favor, diversion, relief, arrears and denial branches use rules tests.
