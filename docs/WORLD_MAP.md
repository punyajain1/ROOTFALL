# ROOTFALL · World map and spatial spec

## Baseline Measurement (M0)
Flood-fill reachable outdoor area from legacy spawn `(0, 33)` with vault unlocked (`valid(x, z, true)`):
- 1.0u spacing: **6,718 sq units**
- 0.5u spacing: **26,920 samples = 6,730 sq units**
- Legacy bounding box: `x ∈ [-55, 55]`, `z ∈ [-37, 37]` (`8,140 sq units`)
- Legacy village interior: `24 × 32` (`768 sq units`)
- Legacy walk speed: `4.8 u/s` (`7.9 u/s` sprint)
- Camp → Elowen: `32.04u` (~6.7s walk / 4.1s sprint)

## Expanded Open World Target (`rf_world_map.ts`)
- World bounds: `x ∈ [-138, 138]` (276u wide) × `z ∈ [-102, 102]` (204u deep) = **`56,304 sq units`** bounding box (~**6.9×** legacy bbox; exact flood-fill area verified in `rf_world.test.ts` targeting 43,000–52,000 sq units, **~6.5–7.7×** legacy reachable area).
- Chunk streaming: `12 × 12` unit chunks, `5 × 5` active window (25 chunks max), prioritized nearest-first with capped build queue (max 2 builds/frame during travel). Distant Clock Tower spire stays independently mounted as a coarse silhouette visible from every district.
- Shared elevation: `heightAt(x, z, floorId)` powers terrain voxels, feet, camera target, NPCs, bridges, stairs, caves, and slope collision checks.
- Floors: `"surface"`, `"waterfall_cave"`, `"echo_caverns"`, plus building interiors (`"int_*"`).

## 20 Named Locations (5 Districts) + Starting Camp & Abandoned House
| District | ID | Name | Approx `(x, z)` | Approaches |
|---|---|---|---|---|
| Village | `market` | Village Market | `(0, 4)` | South bridge, West/East lanes, North plaza |
| Village | `clock_tower` | The Clock Tower | `(0, -24)` | Grand avenue, Archive service stair (conditional) |
| Village | `town_hall` | Town Hall | `(-22, -16)` | Market west lane, North wall walk |
| Village | `guard_station` | Guard Station | `(22, -16)` | Market east lane, East crossing road |
| Village | `tavern` | Broken Lantern Tavern | `(-22, 10)` | Market southwest lane, West woods path |
| Village | `library` | Glass Archive (Library) | `(-22, -2)` | Market west lane, Archive secret passage |
| Village | `workshop` | Gearwright Workshop | `(22, 10)` | Market southeast lane, Mill stream bank |
| Village | `memory_house` | Memory House | `(22, -2)` | Market east lane, Marsh lantern trail |
| Village | `guild` | Messenger's Guild | `(0, 22)` | South bridge road, East/West riverbanks |
| Opening | `roadside_camp` | Roadside Camp (Spawn) | `(0, 56)` | Main south road, dirt track to Abandoned House |
| Opening | `abandoned_house` | House with Two Cups | `(-14, 48)` | Dirt path from camp, marsh shortcut |
| South Fields | `farmstead` | Alder Farmstead | `(44, 62)` | South field road, eastern hedgerow lane |
| South Fields | `disputed_crossing` | Disputed Crossing | `(-42, 40)` | South river road, ford detour |
| South Fields | `caravan_camp` | Caravan Camp | `(64, 44)` | Trade highway, south meadow track |
| West Woods | `hermit_cottage` | Hermit's Cottage | `(-74, 18)` | Woods trail, riverside bank |
| West Woods | `ruined_watchtower` | Ruined Watchtower | `(-96, -24)` | Old ridge road, hidden ravine path |
| West Woods | `waterfall_cave` | Waterfall Cave | `(-102, 26)` | Falls pool rocks, upper cliff stair |
| East Marsh | `cemetery` | Old Cemetery | `(68, -6)` | East marsh boardwalk, north lane |
| East Marsh | `drowned_shrine` | Drowned Shrine | `(104, 16)` | Raised causeway, sunken reeds path |
| East Marsh | `abandoned_settlement` | Abandoned Settlement | `(96, -34)` | Broken dike road, cemetery ridge |
| Northern Foothills | `ruined_observatory` | Ruined Observatory | `(-56, -72)` | West switchback, high ridge stair |
| Northern Foothills | `echo_caverns` | Echo Caverns | `(58, -74)` | East ravine path, watchfire ledge |

## Kingdom content and road graph
- Named sites: **22** physical locations across five districts (20 named destinations plus Roadside Camp and House with Two Cups).
- Autonomous core agents: **18** (seven paired institutions plus four independents).
- Scripted specialists: **6** (`src/shared/rf_specialists.ts`).
- Notice boards: **6** (`BOARDS` in `src/shared/rf_minds.ts`).
- Decorative roadside scenery vignettes: **20** (`SCENERY` in `src/shared/rf_catalog.ts`).

`src/shared/rf_roads.ts` samples every road segment about every 3 units, joins nearby points, adds the Disputed Bridge link and connects each door threshold to its nearest road points. The graph has **559 nodes**. Edges that cross the Disputed Bridge or the archive passage carry their gate and are skipped while it is closed. `tests/rf_world.test.ts` routes from the market to every location door with the crossing closed and checks every waypoint is walkable.
