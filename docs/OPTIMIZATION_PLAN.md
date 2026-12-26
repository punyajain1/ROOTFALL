# ROOTFALL optimization and first-session plan

Implementation handoff. Start with measurement. Treat the onboarding work as a separate, independently testable change. Keep the medieval UI, both cameras, offline Pages build, 18 agents and six specialists. Use existing TypeScript, Three.js and browser APIs.

## 1. Reproduce a baseline

- [ ] Read AGENTS.md and its linked documents. Record commit, dirty files, device, power mode, browser version, GPU backend, viewport, pixel ratio and effective graphics tier. Use Node 24.13+, npm ci --ignore-scripts, npm run check and npm run preview:pages. Measure gzip -c dist/rootfall/*.js | wc -c after each build.
- [ ] Add a development-only scripts/benchmark-memory.ts using the Chrome setup in scripts/test-npc.ts and travel route in scripts/test-world.ts. Use a disposable profile, synthetic saves, mock AI, stable seed and fixed input sequence. Write results to a temporary directory. Close Chrome and the preview after testing.
- [ ] Start at 1280×800 with a fixed Medium tier. Run overhead and first person independently. Repeat each run three times. Warm up for 30 seconds, idle for 60, traverse the same route five times, then idle at the start for 60 seconds. Include a door round trip, crossing a chunk boundary, NPC wheel, document exchange, map and journal. Separately run a 20-minute loop with combat, audio, camera switches, resizing and preset changes. Check Auto and the four manual tiers.
- [ ] Sample once per second. Collect renderer RSS and browser process totals separately, JS heap per accessible target, CPU time divided by elapsed time, drawn frames, p50/p95/p99 frame times and stalls over 50 ms. Record Three.js geometry, texture and program counts, active and prepared chunks, outstanding worker requests and draw calls. Keep raw samples outside the repository. RSS totals may double-count shared pages. GPU process RSS measures host memory. Estimate render target storage separately using dimensions, formats, depth, samples and resolve buffers.
- [ ] Compare retained objects after warm-up and the final return using heap snapshots in a separate diagnostic run. Trace growing objects to their owners. Keep forced collection and instrumentation overhead out of normal frame timing.

Historical context only. The previous short M2 bridge sample showed about 256–269 MiB renderer RSS and 60 animation callbacks per second. The existing build measured 545,311 gzip bytes. Refresh both figures. Treat 160–200 MiB as a stretch goal pending profiling.

## 2. P0 — Resource lifetime and frame pacing

Implement one measured change at a time. Start with the largest retained allocation or recurring stall. Record evidence when skipping a candidate.

- [ ] **Chunks and interiors** — Trace creation, staging, cancellation and release in src/client/rf_chunks_v2.ts, rf_game.ts and rf_buildings.ts. Exercise rapid travel, direction reversal, floor changes and late terrain replies. Verify the 5×5 visible window and 7×7 preparation window after settling. Track stale keys, detached groups and worker queue peaks. Drop obsolete work by generation if needed. Check the art, map, roads and movement files required by AGENTS.md before routing changes.
- [ ] **Ownership** — disposeGroup already exempts pooled geometry and disposes materials per group. Before sharing a material, assign a single owner and release it when the last user leaves. Test two chunks sharing a resource, remove one, render the survivor, then remove both. Include textures, instance buffers and transient NPC rigs. Keep per-character colors independent.
- [ ] **Render buffers** — Inspect src/client/post.ts and applyGraphicsConfig in rf_game.ts. Count actual allocations for bloom, SMAA, FXAA, AO and shadows before and after repeated Low → Ultra → Low switches. If unused full-size buffers persist, allocate on first use and release on sustained tier changes. Avoid reallocating on every Auto adjustment. Confirm resizing, returning from a hidden tab and first use of High preserve lighting and frame pacing.
- [ ] **Frame loop** — Profile animate, gait, encounters, targeting and HUD updates. Cache limb references at rig construction if traversal is costly. Reuse temporary vectors and update DOM text only when values change. Bound particle pools by measured peaks and clear references on release. Verify dialogue, gestures, combat timing and input latency in both views.

## 3. P1 — Workers and state

- [ ] Measure terrain payload bytes, allocation rate and queue depth in src/client/rf_terrain_worker.ts and rf_chunks_v2.ts. Check existing typed arrays and transfer lists first. Transfer only buffers whose sender has finished using them. Compare generated heights, collision and seams against the original route.
- [ ] Measure idle load, walk and action messages across src/client/rf_game.ts and src/local/campaign-worker.ts. Count full snapshots per minute, clone time and IndexedDB write time separately. Start by coalescing redundant polls while a request is pending. Consider revision-based deltas only if full snapshots dominate. Require a matching base revision and full resync on a gap, reload, import or tab conflict. Preserve movement ordering and pending local steps.
- [ ] Keep campaign authority and validation in the worker. Preserve expectedRev, funds, proximity, session limits, schema 3 backups and offline recovery. Test stale tabs, interrupted dialogue, reload during an escort and a second tab importing a save. Use mocked providers exclusively.

## 4. P2 — Long sessions and optional power saving

- [ ] Compare fresh and advanced synthetic saves. Inspect src/campaign/memory.ts, dialogue history, economy logs and src/local/storage.ts for growth. Preserve facts, relationships, balances, paid rewards and replay protection. Measure serialized save bytes separately from runtime memory. Validate any new persistent fields and round-trip backups.
- [ ] Toggle audio 20 times and trigger repeated conversations. Check src/client/audio.ts for retained contexts, noise buffers, scheduled nodes and timers. Confirm stable counts after decay and audible voices after resuming.
- [ ] If useful, add an opt-in 30/45 FPS setting in Graphics & Display. Use elapsed time for movement, combat, inspection and quests. Test 60 Hz and high-refresh displays, hidden-tab recovery and Auto tier decisions. Count actual draws and input latency. Report energy or CPU results separately from memory savings.

## 5. P0 gameplay — Make taking over the kingdom easy to understand

**Start the gameplay work here.** This section can ship independently of memory optimization. Build the bridge encounter first. A player should be able to trick an agent, see the agent act, and choose the next target with the journal closed and live AI disabled.

### 5.1 Replace required reading with playable decisions

- [ ] Open on Bram stopping the player. Give the whole premise in one line, “You’re the only human. Turn the kingdom’s agents against the Crown.” Pin “Get past Bram” beside the bridge marker. Give control immediately and make the longer introduction optional.
- [ ] Show one goal, one current action and its target. For example, “Get past Bram” above “F · Inspect the watch notice”. When the target is distant, show direction and distance. At the destination, highlight the exact usable object. Point to the entrance first when the object is indoors. Keep the marker readable in first person and overhead.
- [ ] Give the NPC one short spoken line per beat. Offer two or three specific actions such as “Ask who gives orders”, “Show papers” and “Leave”. Put other services, free typing and complete dialogue history behind optional controls. Keep all earned actions reachable. Use the player’s remapped keys.
- [ ] Let players tap the main interaction key or click the prompt to perform a safe, obvious step. Keep hold and Shift shortcuts available. Confirm spending, consuming a blank, using a one-time submission or raising exposure. Show the cost on the action itself.
- [ ] Offer hints in stages when the player asks or stalls. First highlight the target, then reveal a known rule, then offer a worked example on request. Clear the hint when the player makes progress. Keep lore, terminology and detailed rules in the journal.

### 5.2 First playable exploit

| Beat | What the player sees | What the player does | What the game shows next |
| --- | --- | --- | --- |
| Blocked | Bram bars the bridge. “I only move on orders.” | Ask about orders or inspect the watch notice | A short clue names an authority Bram recognizes |
| Discover | A visible link connects the authority to Bram | Choose to forge an order or approach Cedric | The marker moves to the selected target |
| Forge | A paper with “Signed by”, “Send Bram to” and an urgency toggle | Pick a signer and destination, preview the sentence and hand it over | Bram takes the paper and examines it. Show the one-attempt cost before submission |
| Alternative | Cedric can vouch for the player | Earn his endorsement using an available favor | Show who vouched, then prompt the player to ask Bram for passage |
| Success | Bram walks off or grants passage | Cross while access is valid | Show the next opportunity and what made the trick work |
| Refusal or alarm | Bram returns the paper or alerts the watch | Choose a remaining route, take cover or respond to pursuit | Name the immediate danger and mark a reachable recovery action |

Use the existing draft composer and worker verdict. Show discovered names and locations as quick choices. Preserve editable orders for experimentation. Let the player decide which authority and destination to combine. A valid-looking draft can still fail. Keep the first attempt playable without typing or knowing security jargon.

Drive prompts from the actual opening phase, route, location, agent position and gate access. In particular, “Cross now” requires a passable crossing. If Bram returns, change the prompt immediately. If the player already has a pass or bypasses a step, skip obsolete guidance. After a failed handoff, hide spent options and explain one practical next move.

### 5.3 Make the takeover visible across all seven institutions

- [ ] Give each encounter a concrete desired outcome. Show “Get the guard to leave”, “Get a pass issued” or “Make the Archive recognize you”. Let players learn the technique name after seeing it work.
- [ ] Add a compact seven-seat display to the existing map. Distinguish temporary access, a cooperative agent and a controlled seat using labeled symbols. Count seats from authoritative control state. Crossing the bridge alone earns no seat. Show the next condition for securing the Guard and one reachable agent who can help.
- [ ] Reuse discovered relationships to show short cause-and-effect messages, such as “Cedric vouched for you → Bram granted passage”. Show who noticed a suspicious action. Keep hidden vulnerabilities undisclosed until discovered. If a seat is lost, show what changed and a recovery lead.
- [ ] After the bridge, let the player choose a second target. For example, use the Messenger Guild to get a pass or the Workshop to obtain a key. Offer a visible world consequence for each route. Apply the same sequence to the Guard, Merchants, Archive, Messengers, Workshop, Treasury and Council. Check each route against the current rules before writing its prompts.
- [ ] Use src/campaign/first_bell.ts, crossing.ts and minds.ts for outcomes, src/shared/rf_court.ts and rf_dominion.ts for relationships and control, and src/client/rf_game.ts, hud.ts and controls.ts for presentation. Derive a single current prompt shared by the HUD, map and journal. Refresh it on state changes. Preserve the current UI palette and typography.

### 5.4 Controls and playtest checks

- [ ] **Opening** — In src/client/rf_game.ts and the existing First Bell flow, give the player one goal, “Get past Bram.” Show movement first, then “Tap F to talk” in reach. After the first refusal, offer “Hold F for actions” with a filling ring during the existing hold threshold. Give a clickable equivalent. Let experienced players skip hints. Offer a practice start that begins inspection on explicit readiness, with timing controlled by the campaign worker.
- [ ] **Contextual controls** — Resolve labels from src/client/controls.ts and active bindings. Show one primary action and one alternative. During a tracked job show Shift + interact and the object name. During combat show block, dodge and strike. During dialogue show response numbers and leave. Provide a compact help overlay from the menu with a replay hints option. Test remapping, typing, lost focus, overlapping targets and small screens.
- [ ] **A visible chain reaction** — Let the player observe Bram, present an order or seek Cedric’s help. After acceptance, show Bram leave and update the crossing objective from authoritative state. On refusal, show a reason and point toward a still-available contact. On a report, show who noticed and what the player can do next. Keep the one-paper budget visible before submission. Use existing outcomes and NPC routines.
- [ ] **Dynamic follow-up** — After the crossing, let one available agent offer work or challenge the player based on the recorded outcome and current shortage. Reuse existing audience cooldowns, contracts and memories. Allow walking away. Prevent duplicates after save/reload. Keep encounters out of combat and text entry.
- [ ] Extend scripts/test-first-bell.ts and scripts/test-npc.ts for tap versus hold, cancellation, alternate routes, refusal recovery, remapping and both cameras. Test with five fresh players without coaching. Aim for four to discover the wheel and cause a visible change within three minutes. Record time to first action, missed prompts, menu time and whether players can explain why the guard moved.

- [ ] Give five new players the same build with no coaching. Ask each to get through the crossing, then point to their next takeover target. Aim for at least four to do both without opening the journal, typing, or asking for help within five minutes. Ask “Why did Bram act?” and “Do you control the Guard yet?” Record wrong answers, idle time, repeated interactions and the longest required text. Revise the confusing beat before expanding it across the kingdom.
- [ ] Automate acceptance, refusal, report, pursuit, alternate endorsement, expired access, interrupted input and save/reload during recovery. Assert that the action shown is available, the target exists, one input submits once and the seat count matches the worker. Repeat with live AI off, both views and remapped interaction keys.

## 6. Acceptance and handoff

Use these provisional thresholds for the first comparison. Reassess them if baseline run-to-run noise exceeds the threshold.

- [ ] Target at least 10% lower median steady renderer RSS or a reproducible fix for sustained resource growth. Check the last three equivalent route returns for a plateau in retained objects and GPU resource counts. Investigate growing counts even when FPS is stable.
- [ ] Keep p95 frame time within 5% of baseline on matched hardware, resolution and tier. Compare visual screenshots and first-visit stalls. Aim for under 600,000 gzip bytes. Revert changes whose costs outweigh measured gains.
- [ ] Run the complete AGENTS.md milestone suite and all three NPC runs listed in docs/TESTING.md. Inspect screenshots locally. Verify offline launch, save recovery and playability on an integrated GPU. Record unavailable hardware and untested paths.
- [ ] Update docs/PERFORMANCE.md, PROJECT_SUMMARY.md, ROADMAP.md and DEVELOPMENT_LOG.md with measured results. Preserve owner edits and leave Git staging, commits and publishing to the owner.

| Change / scenario | Baseline median and range | Candidate median and range | Visual or behavior checks | Decision and rollback |
| --- | --- | --- | --- | --- |
| Renderer RSS, peak and steady MiB | | | | |
| Retained heap, chunks, textures and geometries | | | | |
| Frame p95/p99, stalls and CPU | | | | |
| Worker traffic, save size and gzip bytes | | | | |
| First encounter completion and controls | | | | |
