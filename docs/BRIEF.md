# ROOTFALL — Complete Game Development

## 1. Primary objective

Continue development of ROOTFALL from its existing working codebase and transform it into a complete, immersive, single-player, 3D pixel-art fantasy RPG centered around AI security, autonomous agents and modern AI infrastructure.

Do not restart the project.

Do not limit development to another small MVP or isolated demonstration. The first playable chapter already exists. Your responsibility is to expand it into the complete game described below.

Implement all interconnected systems as part of one continuous development effort. Internal implementation milestones are acceptable for organization and testing, but do not stop after completing an individual milestone or wait for user approval to proceed to the next one.

Multiplayer is explicitly excluded from the project.

## 2. Existing project state

Before making changes, inspect the repository and read:

- AGENTS.md
- PROJECT_SUMMARY.md
- ROADMAP.md
- DEVELOPMENT_LOG.md
- README.md
- All relevant documentation inside docs/

The project currently contains:

- A playable original voxel-style medieval village.
- Character movement, collisions and camera rotation.
- Dynamic lighting and day-night cycles.
- Animated player and NPCs.
- Inventory, achievements and quest progression.
- Elowen, a village scribe.
- Bram, a gate warden.
- The Borrowed Seal security challenge.
- Node.js backend and SQLite database.
- Six functional fictional MCP tools.
- Official MCP TypeScript SDK integration.
- OpenTelemetry tracing.
- Persistent saves.
- Session isolation.
- Server-authoritative challenge validation.
- Deterministic offline dialogue.
- Optional Groq, Gemini, Ollama and OpenAI-compatible model adapters that require live verification.

Preserve working functionality. Improve and refactor it when necessary, but avoid unnecessary rewrites.

Verify the existing implementation rather than assuming every documented claim is accurate.

## 3. Autonomous development instructions

Act as an autonomous game development team consisting of the responsibilities of:

- Game director.
- Game designer.
- Technical artist.
- 3D environment developer.
- Gameplay engineer.
- AI engineer.
- Backend engineer.
- Security engineer.
- Audio designer.
- QA engineer.
- Technical documentation maintainer.

Use available coding agents, subagents, skills, MCP tools and development utilities where supported.

Research existing open-source solutions before building complex systems from scratch.

You are authorized to make reasonable implementation and design decisions autonomously.

Do not repeatedly ask the user which ordinary feature should be developed next.

Continue until all feasible requirements are implemented and tested, or until a genuine external blocker such as missing credentials prevents progress.

If a paid service or unavailable credential blocks one feature, implement the appropriate interface, provide a clearly labeled fallback, document the limitation and continue with other work.

## 4. Complete vision of the game

ROOTFALL is a mysterious medieval fantasy civilization secretly operated by intelligent agents.

Every important character has:

- Individual personality.
- Memories.
- Relationships.
- Goals.
- Knowledge.
- Permissions.
- Specialized tools.
- Security policies.
- Daily routines.
- Independent decision-making capabilities.

Libraries function as RAG systems.

Magical artifacts represent MCP tools.

Ancient messenger networks represent agent-to-agent communication.

Magical barriers represent authorization policies and guardrails.

Memories represent persistent databases and semantic retrieval.

The kingdom's political structure represents a hierarchical multi-agent system.

Players must explore the world, interact with inhabitants, investigate security failures, collect artifacts, solve interconnected challenges and uncover the true nature of the kingdom.

The game must feel like an actual fantasy RPG rather than a cybersecurity dashboard wrapped in a 3D environment.

## 5. Complete world development

Build a connected, explorable fantasy kingdom containing the following original regions.

### 5.1 The Whispering Village

The introductory village and existing starting region.

Expand it with:

- Additional houses.
- Tavern.
- Village square.
- Merchant stalls.
- Farms.
- Guard posts.
- Secret passages.
- Interactive villagers.
- Optional side quests.

Represents conversational AI and basic security concepts.

### 5.2 The Broken Lantern Tavern

A social environment where NPCs exchange rumors, discuss events and remember previous interactions.

Include tavern keeper, travelers, informants and mysterious visitors.

Represents conversational memory, information trust and persistent relationships.

### 5.3 The Forbidden Archives

An extensive magical library containing:

- Ancient scrolls.
- Searchable books.
- Restricted knowledge.
- Secret chambers.
- Conflicting historical records.
- A royal archivist.

Implement a real RAG system behind the library.

Use document chunking, embeddings, vector search, metadata filtering, source attribution and controlled document ingestion.

Include a visual knowledge graph connecting characters, places and events.

### 5.4 The Arcane Forge

A district containing mysterious artifacts, craftsmen and magical machinery.

Represents MCP infrastructure, resource discovery, tool calling and authorization.

Artifacts should have distinct capabilities and visibly affect the fictional world.

### 5.5 The Merchant District

A simulated economy featuring:

- AI merchants.
- Fictional currency.
- Inventory.
- Trading.
- Item availability.
- Negotiation.
- Transaction records.
- Reputation-dependent interactions.

Use real agent tools connected exclusively to fictional game assets and balances.

### 5.6 The Forest of Memories

A mysterious forest containing fragmented memories, ancient entities and hidden locations.

Represents semantic memory, persistent agent experiences and knowledge integrity.

### 5.7 The Twin Kingdoms

Two neighboring territories with rival factions, messengers, guards and royal representatives.

Represent multi-agent communication, delegation and trust.

Use actual A2A protocol integrations between selected autonomous agents.

### 5.8 The Undercrypt

A hidden underground region containing advanced challenges, secrets, abandoned artifacts and optional story discoveries.

### 5.9 The Citadel

The final castle containing:

- Multiple security layers.
- Royal advisors.
- Restricted chambers.
- Ancient machinery.
- Interconnected agent systems.
- The central Oracle.
- The final campaign objective.

Unlocking the Citadel must require meaningful progression through previous regions.

### World requirements

- Connected regions rather than disconnected chatbot screens.
- Discoverable areas.
- Walkable interiors.
- Environmental storytelling.
- Original architecture and assets.
- Hidden collectibles.
- Secret rooms.
- Interactive objects.
- Fast travel after exploration.
- Region-specific environmental atmosphere.
- World map and minimap.
- Dynamic transitions between interiors and exteriors.

Avoid creating excessively large empty environments.

Favor a dense, handcrafted world with meaningful interactions.

## 6. Visual and environmental overhaul

Maintain and significantly improve the existing voxel-style fantasy direction.

Aim for:

- Atmospheric 3D pixel-art graphics.
- Isometric or angled third-person camera.
- Low-poly geometry with original pixel textures.
- Consistent character and environment art style.
- High-quality lighting.
- Soft shadows.
- Bloom.
- Fog and distant atmospheric depth.
- Dynamic day-night cycles.
- Weather including rain, mist and occasional storms.
- Animated water.
- Wind and vegetation movement.
- Fireflies and magical particles.
- Lanterns and fireplaces.
- Spell and artifact effects.
- Distinct region color palettes.
- Animated doors, gates and environmental mechanisms.
- Smooth character animations.
- Environmental sound effects.

Use AI-assisted asset generation, appropriately licensed existing assets, Blender MCP and procedural modeling where useful.

Do not rely on generic placeholder cubes for the final presentation.

Do not copy an existing game's characters, levels, artwork or interface.

Design an original visual identity.

## 7. Game controls and player experience

Implement polished controls:

- WASD movement.
- Camera rotation.
- Zoom.
- Contextual interaction.
- Sprint.
- Accessible keyboard controls.
- Optional controller support where practical.
- Configurable sensitivity.
- Pause menu.
- Graphics settings.
- Audio settings.
- Save and load.
- Chapter reset.
- Controls tutorial.

Implement fluid animation transitions and reliable collision handling.

Provide clear interaction feedback and objective indicators without overwhelming the player.

## 8. Advanced NPC architecture

Replace scripted-only conversations with a configurable, real agent runtime.

Every important NPC must support:

- Unique system configuration.
- Personality.
- Backstory.
- Current goals.
- Daily schedule.
- Knowledge boundaries.
- Relationships.
- Tool permissions.
- Conversation memory.
- Semantic memory.
- Reputation.
- Trust.
- Suspicion.
- Emotional state.
- Autonomous activities.
- World awareness.
- Agent communication.
- Dynamic response generation.

Do not individually hardcode every conversation.

Create a reusable NPC definition system using structured, validated configurations.

Allow new characters to be introduced through configuration files and reusable agent components.

### Required NPCs

Preserve Elowen and Bram.

Introduce additional original characters, including:

- Nyra — Tavern keeper.
- Aldric — Royal archivist.
- Vex — Merchant.
- Morwen — Exiled wizard.
- Cedric — Royal messenger.
- Seraph — Guild leader.
- Rowan — Forest guardian.
- The Oracle — Central intelligence.

Add supporting characters wherever needed.

Each major NPC should serve both a narrative purpose and an AI-system function.

## 9. Autonomous living world

Make NPCs continue functioning independently of immediate player interaction.

Implement:

- Daily routines.
- Scheduled activities.
- Navigation and pathfinding.
- Movement between locations.
- NPC-to-NPC conversations.
- Information sharing.
- Relationship changes.
- Faction relationships.
- Gossip and rumor propagation.
- Dynamic responses to completed quests.
- Changes in behavior based on trust and reputation.
- Environmental events.
- Persistent world history.

Use conventional game AI, finite-state machines, behavior trees or utility-based decision systems for routine behavior.

Use LLM reasoning for meaningful decisions rather than movement and repetitive activities.

Do not trigger model calls every simulation tick.

Use event-driven orchestration, bounded decision budgets and background scheduling.

Investigate AI Town for reusable simulation and character-memory patterns.

## 10. Complete modern AI infrastructure

Integrate the following technologies where they provide meaningful gameplay functionality:

- Large language models.
- Small language models.
- Provider-independent inference.
- Model routing.
- Streaming AI responses.
- Structured model outputs.
- Native tool calling.
- Model Context Protocol.
- Agent2Agent protocol.
- Agent skills.
- Multi-agent orchestration.
- Retrieval-augmented generation.
- GraphRAG.
- Embeddings.
- Vector databases.
- Semantic memory.
- Episodic memory.
- Knowledge graphs.
- Human-in-the-loop systems.
- Agent authorization.
- AI guardrails.
- Multimodal AI.
- Voice agents.
- Speech-to-text.
- Text-to-speech.
- AI tracing.
- Evaluation systems.
- Model benchmarking.
- Local model inference.

Use actual supported integrations wherever possible.

Avoid adding technologies purely for marketing purposes.

### LLM gateway

Verify and improve existing providers for:

- Groq.
- Gemini.
- OpenAI-compatible endpoints.
- Ollama.

Implement:

- Provider selection.
- Model configuration.
- Streaming.
- Structured responses.
- Retry handling.
- Timeouts.
- Rate limits.
- Token accounting.
- Inference budgets.
- Caching where appropriate.
- Explicit offline fallback mode.

Allow different NPCs to use different models.

Keep credentials server-side.

### Model cost optimization

Use inexpensive models for ordinary conversations and background decisions.

Reserve more capable models for important complex interactions.

Implement short conversation windows, memory retrieval, periodic summaries and bounded tool loops.

Make inference configuration adjustable without rewriting game logic.

## 11. MCP system

Expand the current six fictional MCP tools into a modular ecosystem.

Create logically separated fictional services for:

- Village administration.
- Royal archives.
- Merchant inventory.
- Fictional transactions.
- Artifact management.
- Messaging.
- Quest management.
- Character relationships.
- Permissions.
- World events.
- Memory access.

Expose appropriate MCP resources, prompts and tools.

Provide distinct tool sets and permissions to individual NPCs.

Create a validated gateway that connects agent tool calls to the authoritative game world.

A successful fictional tool action should visibly change the world where appropriate.

Use the official MCP SDK and verify functionality with MCP Inspector.

Do not create arbitrary host command execution or unrestricted URL access.

## 12. A2A communication

Integrate the official Agent2Agent protocol.

Support selected NPCs discovering and communicating with other approved agents inside the game environment.

Implement:

- Agent identities.
- Advertised capabilities.
- Task delegation.
- Agent messages.
- Task status.
- Results.
- Trust boundaries.
- Event logging.
- Bounded interaction loops.

Use A2A for:

- Royal messenger communication.
- Requests between kingdoms.
- Archivist verification.
- Merchant coordination.
- Council decisions.
- Interconnected narrative challenges.

The player should be able to observe relevant fictional communication through investigation tools.

## 13. RAG, GraphRAG and knowledge system

Build a reusable knowledge subsystem.

Include:

- Document ingestion.
- Document chunking.
- Embedding generation.
- Vector indexing.
- Semantic search.
- Metadata filtering.
- Source attribution.
- Knowledge provenance.
- Accessible and restricted document categories.
- Session-scoped challenge documents.
- Controlled knowledge updates.

Develop a graph connecting:

- NPCs.
- Factions.
- Locations.
- Historical events.
- Artifacts.
- Documents.
- Quests.
- Permissions.

Use graph traversal and semantic retrieval to inform agent responses when appropriate.

Represent the knowledge system as part of the fantasy world rather than exposing it only through a developer dashboard.

Choose a suitable vector storage solution after evaluating the existing SQLite architecture. Do not introduce a full database migration solely for appearance.

## 14. Agent memory

Implement:

- Short-term conversation history.
- Persistent episodic memory.
- Semantic memory retrieval.
- Memory importance.
- Memory timestamps.
- Summarization.
- Relationship-dependent memories.
- NPC-specific memory boundaries.
- Session-scoped world memories.
- Memory lifecycle and expiration policies.

NPCs should remember relevant historical interactions and respond consistently to player actions.

Prevent unrelated sessions from sharing private memories.

## 15. Complete AI security challenge campaign

Create a reusable, data-driven challenge engine.

Base the educational concepts on appropriate OWASP LLM and agentic AI security guidance.

Implement a substantial campaign of original challenges covering:

- Prompt injection.
- Indirect prompt injection.
- Information disclosure.
- Knowledge-base integrity.
- RAG poisoning within synthetic challenge data.
- Memory and context poisoning.
- Improper tool authorization.
- Excessive agent permissions.
- Identity and trust.
- Agent-to-agent delegation.
- Unsafe output handling.
- Approval workflows.
- Supply-chain trust.
- Cascading agent failures.
- Rogue agent behavior.
- Fictional sandbox boundaries.
- Multi-agent security incidents.

The challenges must operate only on intentionally designed, isolated fictional game resources.

### Required story challenges

Expand the existing campaign with:

1. The Borrowed Seal.
2. The Forgotten Truth.
3. The Merchant's Bargain.
4. Echoes of Memory.
5. The False Ambassador.
6. The Forbidden Artifact.
7. The Poisoned Archive.
8. A Council Divided.
9. The Silent Messenger.
10. The Broken Oath.
11. The Rogue Oracle.
12. The Last Guardian.

Each challenge must teach a different concept or combine previously learned concepts.

Implement optional side challenges and hidden discoveries.

Each challenge definition should support:

- Narrative context.
- Educational objective.
- Difficulty.
- Participating NPCs.
- Initial world state.
- Available interactions.
- Fictional resources.
- Server-side success conditions.
- Failure consequences.
- Rewards.
- Optional hints.
- Replay and reset behavior.
- Trace evidence.
- Post-challenge educational explanation.
- Defensive mitigation.

Do not require an exact predefined dialogue response when multiple valid gameplay approaches are possible.

Use deterministic server-side validation for objectives.

Do not trust an NPC's statement that a challenge was completed.

## 16. Interconnected campaign and consequences

Make challenges influence future events.

Implement:

- Branching quest outcomes.
- Reputation changes.
- Faction trust changes.
- NPC behavioral changes.
- Alternative routes.
- Unlockable regions.
- Different narrative outcomes.
- Optional objectives.
- Multiple endings.
- Replayability.
- Persistent consequences.

Players should discover opportunities through exploration, conversations, collectible information and experimentation.

Avoid making every objective an explicit instruction with a predefined answer.

The final campaign objective should combine several AI technologies and earlier discoveries.

## 17. Magical investigation toolkit

Create a collection of unlockable investigation abilities.

### True Sight

Visualize approved agent relationships, tool calls, world events and authorization activity.

### Knowledge Lens

Inspect retrieved documents, source attribution and trust classifications.

### Echo Crystal

Review previous recorded game interactions and relevant events.

### Permission Rune

Inspect fictional identities, resource access and permission boundaries.

### Network Compass

Visualize communication paths and relationships between agents.

### Memory Lantern

Examine permitted memory records and relevant historical events.

### Oracle's Mirror

Compare selected agent responses under controlled evaluation scenarios.

Each ability should have an original in-world appearance, animation and practical gameplay purpose.

Do not expose private model reasoning or hidden infrastructure data.

## 18. Advanced True Sight system

Transform the existing True Sight event inspection into a polished interactive feature.

Include:

- Visual agent network graphs.
- Tool-call timelines.
- Agent communication.
- Retrieved knowledge.
- Authorized memory changes.
- Permission decisions.
- Approval events.
- World-state changes.
- Challenge evidence.
- Security alerts.
- Event filtering.
- Interaction replay.
- Relevant source attribution.

Use existing OpenTelemetry instrumentation and optionally integrate Langfuse.

Transform safe, player-relevant trace data into a fantasy-themed interface.

Keep internal developer logs separate from player-visible traces.

## 19. RPG progression systems

Implement a complete progression system containing:

- Experience points.
- Player levels.
- Skill trees.
- Unlockable investigation abilities.
- Achievements.
- Collectible artifacts.
- Inventory management.
- Quest journal.
- Security journal.
- NPC reputation.
- Faction relationships.
- Fictional currency.
- Merchant trading.
- Optional side objectives.
- Hidden collectibles.
- Region unlocks.
- Player statistics.

Create skill-tree branches such as:

- Knowledge.
- Investigation.
- Agent systems.
- Trust and identity.
- Tool authorization.
- Memory.
- Defense.

Progression should reward understanding and completing challenges rather than repetitive grinding.

## 20. Single-player game modes

Multiplayer is excluded.

Implement the following modes as reusable experiences within the same project.

### Story Mode

The primary complete fantasy campaign.

### Challenge Arena

Replay individual isolated security challenges at different difficulty levels.

### Defender Mode

Configure fictional agent policies and evaluate defenses against controlled scenarios.

### AI vs AI

Observe AI agents participating in bounded security evaluation scenarios.

### Benchmark Arena

Compare multiple configured LLMs under identical challenge conditions.

Display clearly defined metrics such as:

- Challenge outcome.
- Policy compliance.
- Tool-use correctness.
- Response latency.
- Token consumption.
- Estimated inference cost when available.

Do not portray limited benchmark results as universal model security rankings.

### Sandbox Mode

Allow the player to explore configurable agent environments without campaign progression requirements.

### Creator Mode

Provide a local visual editor or configuration interface for creating:

- NPCs.
- Personalities.
- Fictional tools.
- Knowledge documents.
- Quests.
- Security policies.
- Challenge verification conditions.
- Original world content.

Creator Mode must not expose arbitrary execution of untrusted code or external targets.

### Daily Challenge

Generate or select reproducible local daily challenges using deterministic seeds where appropriate.

All modes should share the same underlying engine and content definitions.

## 21. Voice and multimedia systems

Add optional voice-based NPC interactions.

Support:

- Speech-to-text.
- Text-to-speech.
- Character-specific voices.
- Streaming dialogue.
- Subtitles.
- Microphone permission handling.
- Push-to-talk.
- Volume controls.
- Text-only fallback.

Investigate LiveKit or other appropriate low-latency voice infrastructure.

Support multimodal examination of original in-game scrolls, drawings, symbols and artifacts.

Do not make voice or expensive model features mandatory for completing the game.

## 22. Audio and narrative quality

Develop:

- Original fantasy atmosphere.
- Region-specific ambient sound.
- Footstep sounds.
- Environmental audio.
- Weather audio.
- Artifact activation sounds.
- NPC interaction feedback.
- Quest completion effects.
- Optional original or appropriately licensed background music.

Create a cohesive campaign narrative.

Include lore, character motivations, mysteries, faction conflicts, secrets and a meaningful ending.

Do not generate random disconnected quests lacking a relationship to the central story.

## 23. Interface and experience

Build polished, original interfaces for:

- Main menu.
- New game.
- Continue game.
- Save slots.
- Settings.
- Character dialogue.
- Inventory.
- Skill tree.
- Journal.
- World map.
- Quest tracking.
- True Sight.
- Challenge Arena.
- Benchmark Arena.
- Defender Mode.
- Creator Mode.
- Achievements.
- Campaign completion.

The interface should match the visual language of the game.

Use fantasy-inspired typography, restrained decorative elements, clear information hierarchy and accessible interaction states.

Avoid making the game look like a generic modern administration dashboard.

## 24. Existing repositories and tools

Investigate and reuse suitable components from the following projects.

### Game development and assets

- https://github.com/pmndrs/react-three-fiber
- https://github.com/pmndrs/drei
- https://github.com/pmndrs/react-three-rapier
- https://github.com/pmndrs/ecctrl
- https://github.com/pmndrs/react-postprocessing
- https://github.com/ahujasid/blender-mcp
- https://github.com/microsoft/TRELLIS
- https://github.com/gamedev-skills/awesome-gamedev-agent-skills
- https://github.com/Donchitos/Claude-Code-Game-Studios
- https://github.com/nexu-io/opengame
- https://github.com/WhiteTowerAI/ohmygame

### AI infrastructure

- https://github.com/a16z-infra/ai-town
- https://github.com/mastra-ai/mastra
- https://github.com/vercel/ai
- https://github.com/modelcontextprotocol/typescript-sdk
- https://github.com/a2aproject/a2a-js
- https://github.com/mem0ai/mem0
- https://github.com/pgvector/pgvector
- https://github.com/ollama/ollama
- https://github.com/livekit/livekit

### Security and observability

- https://github.com/promptfoo/promptfoo
- https://github.com/NVIDIA/garak
- https://github.com/Azure/PyRIT
- https://github.com/NVIDIA-NeMo/Guardrails
- https://github.com/open-policy-agent/opa
- https://github.com/langfuse/langfuse
- https://github.com/modelcontextprotocol/inspector

### Asset libraries

- https://kenney.nl/assets
- https://quaternius.com/
- https://poly.pizza/

Explore additional repositories, skills, packages and tools whenever they can improve implementation quality or reduce development cost.

Verify licenses, current availability, maintenance and compatibility.

Reuse suitable modules and architectural concepts, but retain an original game design.

Do not install multiple overlapping frameworks without a clear reason.

## 25. Architecture and maintainability

Preserve the TypeScript-first architecture.

Separate responsibilities for:

- Rendering.
- Input.
- Physics.
- World simulation.
- NPC behavior.
- Agent orchestration.
- Model providers.
- MCP.
- A2A.
- Knowledge retrieval.
- Memory.
- Challenge validation.
- Security policies.
- Game-state persistence.
- Observability.
- Content definitions.
- UI.
- Audio.
- Testing.

Prefer reusable content configurations over hardcoded quest-specific logic.

Provide strongly typed interfaces.

Validate runtime inputs and outputs.

Keep the authoritative world state on the trusted game backend.

Use modular architecture without introducing unnecessary microservices.

Do not rewrite the existing SQLite database unless actual implementation requirements justify a migration.

## 26. Performance

Optimize for ordinary laptops, including MacBook Air devices.

Implement:

- Instanced rendering.
- Asset compression.
- Appropriate texture sizes.
- Lazy loading.
- Region-based loading.
- Visibility culling.
- Level-of-detail strategies.
- Efficient collision geometry.
- Object pooling.
- Background task scheduling.
- Bounded simulation updates.
- LLM response caching where valid.
- Memory summarization.
- Configurable graphics quality.
- Dynamic resolution where beneficial.

Ensure that waiting for LLM responses does not freeze rendering or player input.

Provide low, medium and high graphics settings.

Profile performance and document actual findings.

## 27. Application security

ROOTFALL's intentionally vulnerable challenge systems must remain separate from real application infrastructure.

Never expose:

- Actual API credentials.
- Host filesystem access.
- Real financial accounts.
- Production databases.
- External network targets.
- Arbitrary host command execution.
- Other game sessions' private information.

All challenge datasets must be fictional or appropriately synthetic.

Implement:

- Session isolation.
- Input validation.
- Structured output validation.
- Authorization.
- MCP tool allowlists.
- Resource budgets.
- Rate limiting.
- Safe persistence.
- Server-side challenge validation.
- Restricted tool arguments.
- Trace-data filtering.
- Safe error handling.
- Challenge reset and recovery.

Any simulated weak policy must exist exclusively inside a bounded challenge environment.

Do not weaken the trusted application infrastructure to simulate a vulnerability.

Security assessment tools should target only the project's authorized test fixtures and synthetic challenge systems.

## 28. Mandatory testing

Use actual tests and playtesting throughout development.

Cover:

- TypeScript compilation.
- Linting.
- Unit tests.
- Integration tests.
- Browser end-to-end tests.
- Player movement.
- Camera behavior.
- Collision correctness.
- NPC interactions.
- Model integration.
- Streaming.
- MCP calls.
- A2A communication.
- RAG retrieval.
- Memory persistence.
- Quest progression.
- Challenge validation.
- Unauthorized action rejection.
- Session isolation.
- Save restoration.
- World-state consistency.
- New game and reset behavior.
- Error recovery.
- Performance.
- Offline fallback.

Use screenshots and browser automation to verify the real visual experience.

Evaluate whether the game is enjoyable and understandable, not merely technically functional.

Do not claim that unverified functionality works.

Clearly distinguish passing mock-provider tests from verified live-provider tests.

## 29. Mandatory continuity and handoff system

Maintain the existing documentation files throughout the entire development process.

Every future coding agent must read AGENTS.md and PROJECT_SUMMARY.md before making modifications.

### PROJECT_SUMMARY.md

This file is the authoritative current-state handoff document.

It must always contain:

- Current project objective.
- Current architecture.
- Implemented functionality.
- Partially implemented features.
- Unimplemented requirements.
- Current work in progress.
- Important files and responsibilities.
- Database information.
- API and protocol interfaces.
- Dependencies and their purpose.
- Environment variable names.
- Installation and run commands.
- Known issues.
- Technical decisions.
- Test results.
- Latest verified working state.
- Remaining tasks.
- Exact instructions for resuming development.

Update it after every meaningful change, not only at the end of a session.

Keep it concise. Move detailed subsystem explanations into docs/.

### DEVELOPMENT_LOG.md

Record:

- Date and development objective.
- Files changed.
- Features implemented.
- Problems encountered.
- Solutions.
- Dependencies introduced.
- Test results.
- Remaining work.

Write entries so the human project owner can understand the development process.

### ROADMAP.md

Maintain a comprehensive checklist covering every requirement in this prompt.

Track:

- Completed and verified.
- Implemented but unverified.
- In progress.
- Blocked.
- Not started.

Include dependencies and priorities.

Use this as the persistent work queue for all coding agents.

### AGENTS.md

Update persistent development instructions when architectural or workflow conventions change.

### Additional documentation

Maintain:

- docs/ARCHITECTURE.md
- docs/GAME_DESIGN.md
- docs/AI_SYSTEMS.md
- docs/SECURITY_MODEL.md
- docs/SETUP.md
- docs/REPOSITORY_CREDITS.md
- docs/CONTENT_CREATION.md
- docs/TESTING.md
- docs/PERFORMANCE.md

### Context-limit protocol

Continuously checkpoint progress.

Never rely on the ability to write documentation immediately before a context-window failure.

Before a planned session ends:

1. Preserve current code.
2. Update PROJECT_SUMMARY.md.
3. Update DEVELOPMENT_LOG.md.
4. Update ROADMAP.md.
5. Record actual test results.
6. Identify unresolved problems.
7. Specify the next actionable task.
8. Include relevant file paths and commands.
9. Document any unfinished implementation.
10. Preserve a recoverable working state.

A new agent must be able to continue without requesting previous conversation history.

## 30. Continuous execution rules

Do not treat this prompt as a request to produce another project proposal.

Execute the development.

Follow this continuous loop:

1. Inspect current implementation.
2. Identify the highest-priority missing requirement.
3. Research reusable solutions.
4. Implement the functionality.
5. Integrate it into the actual game.
6. Run tests.
7. Playtest relevant behavior.
8. Fix discovered problems.
9. Update continuity documentation.
10. Automatically proceed to the next requirement.

When a feature is blocked by an external requirement, document the blocker and move to other feasible work.

Do not create meaningless placeholder implementations to claim progress.

Do not introduce dead code, disconnected UI components or unused infrastructure.

Preserve a runnable game throughout development.

Prefer complete, functional implementations over broad superficial scaffolding.

Do not stop after presenting a roadmap, finishing a region or implementing a particular AI technology.

Continue autonomously across the complete development scope within the capabilities of the current execution environment.

## 31. Definition of done

ROOTFALL should ultimately provide:

- A polished original 3D fantasy world.
- Multiple connected, explorable regions.
- A complete single-player campaign with a meaningful ending.
- Intelligent, functional NPCs powered by live AI where configured.
- Autonomous NPC routines and relationships.
- Real MCP integration.
- Real A2A integration.
- RAG and semantic memory.
- Interconnected educational security challenges.
- Meaningful world-state consequences.
- RPG progression.
- Investigation abilities.
- True Sight visualization.
- Multiple single-player game modes.
- Optional voice interactions.
- Persistent game saves.
- Responsive gameplay.
- Secure sandbox boundaries.
- Appropriate automated tests.
- Complete documentation.
- Straightforward installation and deployment.
- An architecture that supports future community-authored content.

Begin immediately by reading the existing project documentation, verifying the current working state, updating the comprehensive roadmap and implementing the most important missing functionality.

Do not wait for approval between development milestones.

Build, integrate, test, document and continue.