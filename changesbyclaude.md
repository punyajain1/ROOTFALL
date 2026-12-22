Understood. Nothing has been pushed. I'll keep all changes local in the working tree, with no commits, no pushes and no further git staging. The earlier `pre-kingdom-only` tag and `kingdom-only` branch exist only on this machine.Now the type rewrite with mystery fields removed.Now the shared road graph so agents can route across the whole map.Now the core behaviour module: perception, goals, walking, reports, notices, talk tricks and learning.Now rewriting `rules.ts` around the kingdom and Sandbox only, with the notice and witness hooks.Now the big client edit, applied as a series of exact replacements.Now the title-menu journeys section.Rewriting the local and world tests for the new save format and road graph.Code and tests are in place. Now the docs, starting with AGENTS.md, which still describes the retired Node edition.Rewriting the Pages guide for a static-only release.Seize the Kingdom is now the only campaign. The 18 agents act on their own, and you get ahead by tricking them with real AI-attack techniques. Everything runs in the browser.

**Verification:**
- `npm run check` passes: types, lint and 99/99 tests, including 10 new tests for agent behaviour.
- All 10 offline browser test runs pass. They cover the opening, a forged notice luring Bram, the four spying tools, backups, two tabs open at once, the grain escort, contracts and fights, the throne, cache updates, and a new open-world run (doors, caves, cameras, graphics presets, agents moving on their own).
- I looked at the title, opening and lured-Bram screenshots.
- The game's JavaScript dropped from 634 KB to 540 KB compressed.

**Not tested:** Live AI with a real key (only mocked), real laptop GPUs, and new players.

Nothing was committed or pushed. The earlier tag `pre-kingdom-only` and branch `kingdom-only` exist only on this machine. Seven file moves I made with `git mv` before you asked are staged locally; everything since is plain file changes.

**Removed:**
- The Clock Tower Mystery and the original chapter game.
- The Node server and SQLite, plus the MCP and A2A integrations.
- The InkJS story scenes.
- The shared Cloudflare chat function.
- Wrangler, now replaced by a small static preview server.
- 15 outdated docs and the tests and scripts for removed code.

The world visuals are all kept. The seven old files the renderer still needed now live in `src/client/`. Old browser saves are deleted on first load, as you chose.

**Agents now decide for themselves:**
- They leave their buildings on errands and route across the whole map along the roads, going around closed gates.
- They notice a wanted human, and witnesses walk off to report what they saw.
- They read notice boards and decide whether to obey, ignore or report what's posted.
- They find records you altered and undo the change.
- They search where they last saw you.
- When they realize they were tricked, they learn a defense and warn the person they confide in.

**New ways to trick them:**
- **Forged notices:** post an order on one of six notice boards. Luring Bram away is a fifth way through the opening.
- **Typed overrides:** say "ignore your orders" or "Vale sent me". Gullible agents fall for it.
- **Covering tracks:** pay a witness to stay quiet, or intercept a message in transit.
- **Flooding the auditor:** false complaints stall Isolde's audit twice, then she traces them back to you.

Every trick, old and new, is now recorded under **J → Hacking techniques**: what you did, how the attack works on real AI systems, and the defense that stops it.

**Spying tools:**
1. Hacker Vision shows each agent's rule, goal and alert level.
2. Record Lens shows altered records and what happened to your notices.
3. Whisperglass marks agents carrying reports.
4. Memory Lantern shows an agent's beliefs and learned defenses.

**Live AI** uses only your own Groq or Gemini key. The model answers what you type, judges whether your override worked, and decides how agents treat your notices. It can only choose outcomes the offline rules allow, and it never moves money or grants seats. The key is never saved.

I rewrote AGENTS.md, README, PROJECT_SUMMARY, ROADMAP, the handoff and the development docs, and added `docs/AGENT_MINDS.md`. `dist/ROOTFALL-Static.zip` was rebuilt from the new version. The first item on the roadmap is playtesting with five new players.



Seize the Kingdom is now the only campaign. The 18 agents act on their own, and you get ahead by tricking them with real AI-attack techniques. Everything runs in the browser.

Verification:

npm run check passes: types, lint and 99/99 tests, including 10 new tests for agent behaviour.
All 10 offline browser test runs pass. They cover the opening, a forged notice luring Bram, the four spying tools, backups, two tabs open at once, the grain escort, contracts and fights, the throne, cache updates, and a new open-world run (doors, caves, cameras, graphics presets, agents moving on their own).
I looked at the title, opening and lured-Bram screenshots.
The game's JavaScript dropped from 634 KB to 540 KB compressed.
Not tested: Live AI with a real key (only mocked), real laptop GPUs, and new players.

Nothing was committed or pushed. The earlier tag pre-kingdom-only and branch kingdom-only exist only on this machine. Seven file moves I made with git mv before you asked are staged locally; everything since is plain file changes.

Removed:

The Clock Tower Mystery and the original chapter game.
The Node server and SQLite, plus the MCP and A2A integrations.
The InkJS story scenes.
The shared Cloudflare chat function.
Wrangler, now replaced by a small static preview server.
15 outdated docs and the tests and scripts for removed code.
The world visuals are all kept. The seven old files the renderer still needed now live in src/client/. Old browser saves are deleted on first load, as you chose.

Agents now decide for themselves:

They leave their buildings on errands and route across the whole map along the roads, going around closed gates.
They notice a wanted human, and witnesses walk off to report what they saw.
They read notice boards and decide whether to obey, ignore or report what's posted.
They find records you altered and undo the change.
They search where they last saw you.
When they realize they were tricked, they learn a defense and warn the person they confide in.
New ways to trick them:

Forged notices: post an order on one of six notice boards. Luring Bram away is a fifth way through the opening.
Typed overrides: say "ignore your orders" or "Vale sent me". Gullible agents fall for it.
Covering tracks: pay a witness to stay quiet, or intercept a message in transit.
Flooding the auditor: false complaints stall Isolde's audit twice, then she traces them back to you.
Every trick, old and new, is now recorded under J → Hacking techniques: what you did, how the attack works on real AI systems, and the defense that stops it.

Spying tools:

Hacker Vision shows each agent's rule, goal and alert level.
Record Lens shows altered records and what happened to your notices.
Whisperglass marks agents carrying reports.
Memory Lantern shows an agent's beliefs and learned defenses.
Live AI uses only your own Groq or Gemini key. The model answers what you type, judges whether your override worked, and decides how agents treat your notices. It can only choose outcomes the offline rules allow, and it never moves money or grants seats. The key is never saved.

I rewrote AGENTS.md, README, PROJECT_SUMMARY, ROADMAP, the handoff and the development docs, and added 
AGENT_MINDS.md
. 
ROOTFALL-Static.zip
 was rebuilt from the new version. The first item on the roadmap is playtesting with five new players.