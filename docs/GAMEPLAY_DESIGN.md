# ROOTFALL — Gameplay Design (v2)

## Core Loop
1. **Observe** a physical anomaly in the world (warm cups, torn register, stalled wheel, doubled footprints, silent bell).
2. **Investigate** using natural movement, physical doors, conversations, and **four investigation tools**:
   - **True Sight (`V` / `1`)**: World-space overlay showing visible devices, actors' roles, and permitted relationship links.
   - **Knowledge Lens (`2`)**: Compare a physical record/object against retrieved archive sources and revisions.
   - **Whisperglass (`3`)**: Reveal authorized message fragments and courier routes near active deliveries.
   - **Memory Lantern (`4`)**: Recover permitted personal echoes at the relevant person or place.
3. **Deduce** on the **Evidence Journal (`J`)** and **Investigation Board (`B`)**. Pin personal theories freely — theories never unlock doors or decide your origin.
4. **Act** through real institutional transactions (petitions, corrections, permits, tool quarantines, trade settlements, courier dispatches, policy reviews).
5. **Wait or follow** delayed deliveries (`ScheduledTask`) carried by couriers across the village and roads. Leave during transit, reload, and return — each task resolves once.
6. **Confront** the Architect in the Clock Tower once core leads converge. Your verified origin and deeds shape available choices and epilogue outcomes.

## Adaptive Graphics Presets
| Preset | Render Scale | Shadows | Bloom | Foliage / Particles | Distant Trees |
|---|---:|---|---|---|---|
| `low` | `0.5×` | Off (contact disc) | Off | Sparse | Simplified |
| `medium` | `0.75×` | 1024px nearby | Subtle (`0.14`) | Moderate | Standard |
| `high` | `1.0×` | 2048px broad | Crisp (`0.20`) | Dense | Detailed |
| `ultra` | `1.0×` | 2048px fine | Rich (`0.24`) | Rich + full weather | Extended sightline |

- Default on fresh installs: **Auto** starting at **Medium**.
- Auto adjustment: excludes menus, pauses, hidden tabs, and initial warmup; logs travel chunk-load stalls separately.
  - Lower 1 tier after **2 consecutive 5s windows** with p95 frame time `> 33 ms`.
  - Raise 1 tier after **30s** with p95 frame time `< 22 ms`.
  - Cooldown: `>= 10s` between tier changes. Clamped to `[low, ultra]`.
- Clues, characters, collisions, interaction distances, and story outcomes are **100% identical** across all presets.
- Switching presets releases replaced render targets and **never rebuilds the world**.

## Save Namespace Isolation
- Pages stores v2 journeys in IndexedDB per origin and browser profile. Export and import through Saved Journeys. There is no automatic sync with Node.

### Node edition
- Legacy saves stay untouched in SQLite table `saves`.
- Redesigned saves use SQLite table `saves_v2` with `campaign: "rootfall-v2"`, `schemaVersion: 2`, `generatorVersion: 1`.
- If only legacy saves exist: title screen shows **New Game**, disables **Continue**, and notes that earlier saves are preserved separately.
- `inference` provider usage ledger remains independent of campaign resets.
