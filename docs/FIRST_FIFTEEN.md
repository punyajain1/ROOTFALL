# ROOTFALL · The first fifteen minutes

## Player promise

A dead king's machines are about to arrest you. The courier who hid you is owed wages. The village needs flour. Both wagons are waiting. Make an agent obey an order you invented, then live with who had to wait.

Target the first unprompted “what if?” before minute two. Build in Seize the Kingdom only. Preserve the optional mystery, the 18 reasoning agents, six specialists, shared campaign authority and offline mode. Timings below are playtest goals. Only the first bell and convoy use actual timers.

## Playable sequence and gates

| Time | Player experience | Evidence to look for |
| --- | --- | --- |
| 0–1 | The inspection finds a human. Give cover before the bell via a false duty, a name on the roll, a courier’s word or a stolen tag. | Can players explain what happens if they wait? Is at least one escape obvious without J? |
| 1–3 | Test a claim with Bram. Watch him step away or see the watch come after you. Inspect nearby agents in sight mode. | A failed demand must teach a rule. A second attempt can use a different route. |
| 3–5 | Order grain or silver. The convoy moves. Give one person relief and leave a visible cost elsewhere. | Ask who benefited. Check the ledger and Cedric’s next response. |
| 5–8 | Send the other wagon, return to Aldric and decide who owns the crossing. | Player can name one new power, use the toll or shadow option and see its effect on another shipment. |
| 8–12 | Follow the people hurt by the first order to the market. Offer a choice to repair the cost or use the debt as leverage. | Player starts a second exploit without a mandatory menu tour. |
| 12–15 | Isolde follows the inconsistent record. Escape through a hidden route, redirect a witness or let an ally take the blame. | At least two viable responses after a failed cover. A named witness remembers the choice at reload. |

## Implementation order

1. **Opening and pressure.** Change the landing page, guide, bridge dialogue and existing skippable shots together. Arm the bell after the montage. Reuse the wagon and custody system. Save the cover route, first cargo and outcome once. Let players recover after capture. Keep a single objective above the world. Test all four approaches, delayed delivery, silence, alarm, arrest, abandonment, repeat orders and restore.
2. **Readable hacking.** Start with nearby links, concrete permissions and suspicion in the existing sight control. Then show a pulse from the source to the recipient when a report arrives. Use different shapes for favors and hostile reports, with text equivalents and reduced motion. Reveal only witnessed rules. Add a movable seal and a physical notice with two possible placements. Engine checks distance, revision, item ownership and recipient on each use.
3. **Escalation and exploration.** Extend the warrant beyond the bridge using existing road nodes and line of sight. Give Ash a last-seen point, search interval and return route. Add cover beneath the west span and a crawlway to a cache with a one-use disguise. Teach it through displaced boards, footsteps and a draft. Test both perspectives, obstructed sightlines, locked exits, chunk release and save inside the route. Never require a key from behind its own door.
4. **Personal consequences.** Turn the first cargo result into a short market scene. Cedric or the baker's supplier asks for restitution. Let the player pay, trade information, or plant the debt against another institution. Send a physical messenger with a report that can be intercepted before Isolde hears it. Record a witnessed fact, provenance, expiry and a counterclaim. Reuse the existing reputation and investigation mechanics. Avoid an automatic global alarm.
5. **A kingdom that changes.** Tie the existing six ranks to observing rules, cover identities, editing trusted records, issuing orders, council control and lawmaking. Gate new privileges by actual evidence and permissions. Never remove early alternative routes. Change banners on captured offices, close a shop under lockdown, post a wanted likeness, gather existing locals at the market and reopen when the watch clears. Check that no closed business blocks recovery.
6. **Physical feel.** Add small carried objects, hand contact, a seal impression and directional audio. Reuse Web Audio for footfalls, search tension, near misses and a release chord. Extend the current combat timer to free movement with bounded pursuit, attack arcs, collision-checked dodges, wagon interception and disengagement. Test first person, overhead, reduced motion and keyboard focus. Keep all effects cosmetic.
7. **Balance before expansion.** Observe five new players without coaching. Target four reaching one unauthorized action in two minutes, three ordering a wagon within five, and three voluntarily pursuing a second institution by minute fifteen. Record confusion and idle time locally with permission. Tune routes, hints and patrol speed before adding content. These are proposed thresholds, not measured results.

## Lightweight delivery and verification

Use the existing Three.js rigs, shared TypeScript, IndexedDB and Node campaign store. Use the repository’s Playwright Core driver and the observation → action → replay approach documented in REPOSITORY_UTILIZATION.md for Awesome Gamedev Agent Skills. No new runtime library or background AI calls. Compare against 623,306 bytes gzip for Pages JavaScript. Check for steady GPU allocations when toggling sight. Reuse line buffers and meshes. Recheck offline reload, old saves, story isolation, mock chat, both views, an unassisted run and an intentionally failed run. Keep screenshots outside source control.

Delivery notes belong in DEVELOPMENT_LOG.md. Later phases are proposals until verified.
