# Hall of Trials

Practice runs use campaign data and local decision checks. They never write campaign progress. This is single-player content.

- **Challenge Arena** lets you revisit any story decision. Apprentice reveals evidence first. Expert withholds it until your choice. You may repeat both successful and failed trials.
- **Daily Challenge** chooses a chapter from the UTC day number and rotates its answers each cycle. The same UTC date produces the same card on every computer with this content version.
- **Defender Mode** tests four toggled safeguards against 35 actions. Each fictional action has a list of violated safeguards. Blocking any one prevents it. The report lists unsafe actions missed or legitimate actions blocked. Use the report to decide what to change.
- **AI vs AI** runs two deterministic rule agents for twelve rounds. Rook selects an unsafe action with the fewest annotated violations. Hound judges it with the selected safeguards. Defender settings last while you stay in the same Hall session. This simulation consumes no inference tokens.
- **Benchmark Arena** requests a comparison for one chapter after you click Run comparison. Configured providers may consume quota. Do not treat results as universal security rankings. See [provider settings](PROVIDERS.md).
- **Creator Mode** stores up to three browser-local cards. Edit the location, NPC, persona, quest, source document, policy, fictional actions and allowed response. Save explicitly before trying a draft. Changing locations or personas changes the displayed story only. Each card has two inert actions and one correct answer. Nothing executes, joins the world map or enters a model prompt. Browser storage is shared by profiles using the same browser account and origin. Use only synthetic content.

When extending campaign definitions, update solutions in content.ts and violations in modes.ts. Run `node --test modes.test.ts` to check the decision fixtures. The practice checks are local and visible to players. Story authorization stays on the server.
