# The royal index and sealed dispatches

## Reading the annals

Open True Sight to browse decisions, messages, lore and recent dialogue. The Knowledge Lens is available while visiting the Archives or after learning its skill. Search for “flood annals” after reaching The Poisoned Archive. Compare the source marks of the flood ledger and the three copies. Select linked names and relics to follow the graph. Echo Crystal steps through recent events. Network Compass follows recorded dispatches. Permission Rune shows custodians and recent access decisions. Memory Lantern groups this player's remembered exchanges by speaker. The Mirror calls the separate benchmark handler.

## Retrieval

In knowledge.ts, campaign clues and original scrolls form the trusted authoring inputs. Add a title, chapter threshold, region, classification, links and a short body. Each sentence becomes a numbered chunk. Do not use the same title for unrelated documents. Completed challenges contribute session-specific journal entries. Sealed records require evidence from their chapter. The player receives a filtered graph. NPCs receive local records and their own citations. The archivist can see all unlocked sources.

The embedding is a sparse vector of normalized word features with hand-authored synonym families. Ranking combines cosine similarity, title and region boosts and one graph hop from the best hit. Citations include source, chunk and trust class. Dialogue can use these results even without remote generation. The index is tiny enough to scan exactly in memory. SQLite persists the session facts from which it is rebuilt. Installing a native [SQLite vector extension](https://github.com/asg017/sqlite-vec) or running [pgvector](https://github.com/pgvector/pgvector) would add operational dependencies. Vocabulary coverage is limited and there is no neural encoder, external vector database or arbitrary file upload.

Each NPC retains up to twelve short timestamped episode records with relationship and location context. Older exchanges compact into a short extractive summary. Recall weights term similarity, important events and recency. Expired records disappear from recall after 30 days and are pruned on that actor's next write. Short history is separate. Treat all conversation excerpts as unverified. Only enter synthetic dialogue because saved text is plaintext and configured providers may receive it.

## Royal courier

The [official A2A JavaScript SDK](https://github.com/a2aproject/a2a-js) 1.3.0 is Apache-2.0 and compatible with Node 24. Installed with lifecycle scripts disabled. The npm audit reported zero known vulnerabilities at installation. diplomacy.ts uses a local DefaultRequestHandler, card discovery, ServerCallContext, text messages, an executor, completed Task and a fresh InMemoryTaskStore per dispatch. The server derives sender identity from the already validated story action. Six specific dispatches on five routes are permitted. Each has a fictional receipt authored in the receiver's voice. The transaction commits after a completed result. Only the safe trace is retained. No open network transport, third-party agent discovery, remote authentication or LLM-driven delegation is involved.

Run `node --test knowledge.test.ts campaign.test.ts` for retrieval, sealing, memory, routing, rejection and campaign checks. All four tests passed on 2026-12-19. A separate headless Chrome fixture with local synthetic data exercised opening and returning from each of the five inspection panels and checked that the Lens rendered flood ledger results. This fixture did not run a live language model or the integrated game server.
