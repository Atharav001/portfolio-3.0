# Weather previews

Run `npm ci` and `npm run dev` at the repository root. Append the path below to the local address Vite prints. Keep the trailing slash. The normal homepage stays at `/`.

## Snow · `/weather/snow/`

Leave the pointer still for a minute. Look at the name, navigation, buttons and bottom edge. Sweep across a drift to scatter it. Press in open space and drag through snow to pack a ball. Release while moving to throw it, or stop before releasing to drop it. Drop one gently onto another for a snowman. Big balls and hard landings break apart. Scroll to clear the piles.

The simulation samples the visible text of headings, navigation and hero copy, plus selected controls and panel tops. It uses a two-pixel collision mask and three-pixel snow cells. It skips the transparent full-width sculpture button. The moving 3D mesh itself has no collision surface. Resizing resets the simulation. Particle and pile limits bound idle memory use.

Based on [Claude user reports about sweeping and stacking](https://www.reddit.com/r/claudexplorers/comments/1yrtilt/if_your_welcome_page_has_snow_falling/) and [throwing and breakage](https://www.reddit.com/r/ClaudeAI/comments/1yrtw2o/if_you_open_claude_and_left_it_for_a_while_you/). This is an independent approximation. Claude's exact appearance and physics were not verified in a live session.

## Rain · `/weather/rain/`

Watch the skyline, move across the falling streaks and look for colored splashes on the name and controls. Inspired by [WeMakeDevs Night Shift](https://www.wemakedevs.org/hackathons/nightshift). The city and lighting are generated locally. Rain continues below the hero as you scroll.

Both previews share the existing React homepage and load their effects only in their own Vite entry pages. Use the bottom-left button to pause or resume. Reduced motion starts with the animation off. Try narrow and wide windows, theme switching, opening the assistant, and navigating to projects. No production entry point or build configuration is changed.
