# Weather previews

Check out the review/weather branch of Atharav001/portfolio-3.0. Run npm ci and npm run dev from the portfolio root. Open /weather/snow/ or /weather/rain/ on the local server. On the homepage, use the snowflake beside the theme switch to enable Snowfall. The choice persists locally.

## Snowfall

The foreground and background flakes pass on opposite sides of the navigation bar. Swipe the pointer through the air to push flakes aside or along the name to brush settled snow off the lettering. The header never collects snow.

Open ❄ beside Pause snow to adjust the 14 settings. Ground snow starts at 60 px and falling snow at 60%. Roll along the bottom left or right, away from the protected text in the center. Use Ctrl or Command + Z to undo and add Shift to redo. Settings stay in this browser.

The complete MIT-licensed upstream source at [17ecb0a](https://github.com/Soheab/claude-snowroll/tree/17ecb0a3dff375e235e1bfdc6d6684e1ee21dd9e) is in src/vendor/claude-snowroll. The preview uses its popup markup, styles and translations. The browser extension depends on Claude's own page and storage APIs. The portfolio supplies its own surfaces, snowfall and history and saves settings locally.

The ground and snowballs adapt [Claude Snowroll floor.js](https://github.com/Soheab/claude-snowroll/blob/17ecb0a/floor.js) from Soheab, distributed with its MIT license in snow/snowroll. Move slowly along the bottom edge to roll a snowball. Roll a second ball separately. Drag it onto the first and release to make a snowman. Add a third for a scarf. Lift off its head to undo, or throw another ball at the stack to break it. The top edges of the two hero buttons are also rolling surfaces. The extension relies on Claude's own snowfall, so the airborne simulation and letter collisions are local. No browser extension or Claude page hooks are installed.

## Night Shift

The original portfolio keeps its centered heading, sculpture, buttons and copy. Neon outlines flicker individually. Raindrops splash against letters and controls above a pixel skyline. The weather scrolls away with the first screen and stops rendering when out of view.

Both previews have a bottom-left pause control and honor reduced motion. The Vite build includes both pages as separate entries.

## Surface interaction

The optional sculpture hook shares the current pose with the two weather previews. A projected tube approximation follows rotation, morphing and cursor stretch. Snow settles on exposed curves and rounded control edges and sheds as they tilt. Rain splashes on the sculpture, controls and bottom edge. The navigation remains clear.

Snowballs use the same projected surfaces as falling flakes, plus the measured name outline. Drop a ball from above onto a letter, tube, button or card. A wide ball can bridge a narrow gap. Gentle, centered drops form stacks. Glancing hits roll away and an unstable stack separates. These are screen-space collisions with upper edges, not a full three-dimensional rigid-body simulation.
