# ROOTFALL • UI and art reference

**Direction for the implementing agent.** Match the four supplied 1280 × 800 screenshots. Keep the playable world dominant. Build a dark, angled voxel landscape with tactile brass controls, warm parchment type, an oxblood traveler, amber pools of light and rare mint signals. A player should see their route, the next point of interest and a single nearby action at a glance. Preserve the current campaign, live bindings, investigation tools, discovered map and save behavior. The chapter numbers and place names in these pictures illustrate hierarchy only.

Open **Reference.html** in a browser for the palette and full-size images. Use **tokens.css** for named values. The four original PNGs are included unchanged.

## HUD at 1280 × 800

| Component | Placement and construction |
|---|---|
| Location | Anchor top left at y=15. Pad 11px top, 25px left, 50px right and 15px bottom. Fade dark pine horizontally into the world. No solid rectangle or outer border. Maximum width 500px. |
| Hierarchy | Georgia, then Times New Roman, then serif. Small label 11px semibold uppercase, 2.3px tracking. Location regular 28px with 0.3px tracking, 5px above and 7px below. One 16px italic lead with a gold four-point star and 8px gap. Use a quiet black shadow. |
| Minimap | Top 22px, right 21px. 126px circular map with 6px padding and 1px outer border, 140px overall. Dark olive ground, pale paths, centered cream player dot, fine concentric brass rims. Copper diamonds at 12 and 6 o’clock, 8px squares rotated 45 degrees. Preserve orientation and fog of discovery. |
| Tool tray | Left 18px, bottom 17px. Six 46px square slots at 3px gaps with 4px padding and a thin border. Overall 301 × 56px. Each 34px icon uses nearest-neighbor scaling. Keys sit at bottom right in bold 11px serif. Use actual key bindings. |
| Tool order | Journal book, folded map, True Sight eye, sword for help, speaker or mute, settings gear. Reuse the original pixel stamps in hud.ts. Add text labels for keyboard focus, hover and assistive technology. |
| Nearby action | Center horizontally, 7% above the bottom, 56px at this height. Use 17px cream type, 11px vertical and 37px horizontal padding. Fade the dark strip at both ends and use fine gold rules above and below. Example “F · Inspect Waygate”. Hide when out of range. |
| Dialogue extension | From existing CSS, outside these screenshots. Use a dark green panel, 1px gilt edge, inset rim, 22px × 24px padding, max width 640px or 94vw, 16px body and 1.5 line spacing. Keep controls square or 2px radius. |

**Responsive behavior.** At 860px and below, raise the action to 92px above the bottom and inset the tray 10px. At 560px and below, use 41px slots, 29px icons, 13px leads and 10px labels. Keep tap targets generous and test long location names. Retain the 2px visible focus outline. Use a shape or glyph alongside color. Keep the HUD crisp at every graphics preset.

## Scene references

1. [Undercrypt](01-undercrypt.png) — Cool slate tiles, nearly black violet void, small brass corner trims, a glowing mint ritual ring and a warm exit disc. Keep the skull and circle readable without bloom.
2. [Merchant District](02-market.png) — Amber stone paving surrounded by deep blue water. Use short horizontal reflection dashes, striped teal, cream and red awnings, crates, a timber pier and warm stall lights. Leave the center open for conversation.
3. [King’s Road](03-kings-road.png) — Layer stepped pine crowns in three dark greens. A broken stone path leads to twin mint crystals and a framed eye above the entrance. Show the traveler clearly through tree occlusion. Use this frame for the default outdoor mood.
4. [Aethermoor Capital](04-capital.png) — Use tall slate arches, a timber door lit from within, dark banners, pale blue windows and narrow honey bands. Preserve the cool facade and warm threshold. Use this frame for important civic buildings.

**Camera and materials.** Use an orthographic three-quarter view, approximately 41° above horizontal. Frame the traveler around the center with the destination above them. Favor crisp steps, subtle grain, legible silhouettes and contact shadows. Reserve highlights for a few lights, signs and interactable objects. Keep the red hood distinct from dark foliage. Avoid neon outlines, modern glass cards, thick gold borders, soft vector icons and persistent central panels.

**Color sources.** The UI values come from index.html and hud.ts. World swatches are sampled rendered pixels, including shadows, fog and postprocessing. Match those values in the final frame. Applying them directly to unlit materials can make the world too dark. The supplied screenshots remain the visual authority.

**Implementation pointers.** Inspect index.html for aside, h2, #quest, #mapbox, #map, nav, #prompt and article. Follow hud.ts for icons, rf_game.ts for camera and HUD wiring, rf_map_ui.ts and rf_journal_ui.ts for overlays, and rf_buildings.ts, rf_chunks_v2.ts and rf_textures_ext.ts for scenery. Preserve v2 gameplay. Do not restore legacy screens or hardcode objectives.

**Review.** Capture an interior, a waterside market, a forest approach and a civic entrance at the same resolution. Compare the four HUD anchors, type hierarchy, character silhouette, wayfinding light and negative space against these pictures. Recheck at 1024 × 600 and narrow width. Test Low with bloom disabled, Ultra, Auto, remapped keys and focus visibility.
