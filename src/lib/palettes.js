/*
 * Colours of the cursor and of the hero's strands. The first is what visitors
 * see; clicking empty space moves to the next. To change the default, move a
 * line to the top.
 *
 * `tubes` colours the ribbons, `lights` the four lamps that shine on them.
 * On the dark theme they glow; on paper they are satin, with no glow to lift
 * them, so those colours are deeper.
 */
const PALETTES = [
  {
    name: 'Blue mist',
    dark: { tubes: ['#237bff', '#fa55b0', '#873bff'], lights: ['#59baff', '#ff76bb', '#b483ff', '#6066ff'] },
    light: { tubes: ['#1d4ed8', '#0ea5e9', '#4f46e5'], lights: ['#2563eb', '#0ea5e9', '#4f46e5', '#38bdf8'] },
  },
  // ---- from the original cursor (a little lighter: its glow was stronger) ----
  {
    name: 'Emerald',
    dark: { tubes: ['#10b981', '#0c8f68', '#34d399'], lights: ['#c5ff41', '#34d399', '#f4a338', '#5eead4'] },
    light: { tubes: ['#059669', '#0d9488', '#10b981'], lights: ['#10b981', '#047857', '#06b6d4', '#0f766e'] },
  },
  {
    name: 'Violet',
    dark: { tubes: ['#7c6bff', '#5b3df0', '#a78bfa'], lights: ['#67d6f0', '#c084fc', '#8b93ff', '#a78bfa'] },
    light: { tubes: ['#7c3aed', '#2563eb', '#06b6d4'], lights: ['#9333ea', '#3b82f6', '#0284c7', '#6366f1'] },
  },
  {
    name: 'Sunset',
    dark: { tubes: ['#f46c38', '#c2410c', '#fb923c'], lights: ['#f43f5e', '#fbbf24', '#f97316', '#991b1b'] },
    light: { tubes: ['#ea580c', '#dc2626', '#f97316'], lights: ['#f97316', '#ef4444', '#f59e0b', '#b91c1c'] },
  },
  {
    name: 'Lime',
    dark: { tubes: ['#c5ff41', '#84cc16', '#10b981'], lights: ['#06b6d4', '#c5ff41', '#10b981', '#3b82f6'] },
    light: { tubes: ['#65a30d', '#84cc16', '#059669'], lights: ['#84cc16', '#10b981', '#a3e635', '#0d9488'] },
  },
  {
    name: 'Magenta',
    dark: { tubes: ['#ec4899', '#9333ea', '#3b82f6'], lights: ['#d8a0ff', '#f97fc0', '#9aa5ff', '#f0a6ff'] },
    light: { tubes: ['#db2777', '#9333ea', '#2563eb'], lights: ['#ec4899', '#a855f7', '#3b82f6', '#d946ef'] },
  },
  // ---- from the redesign ----
  {
    name: 'Ember',
    dark: { tubes: ['#ff6b3d', '#5b6cff', '#f4b74e'], lights: ['#ff6b3d', '#7c8cff', '#ffb347', '#ff3d81'] },
    light: { tubes: ['#ff5a1f', '#3d4fd6', '#f2a516'], lights: ['#ff6b3d', '#5b6cff', '#ffb020', '#ff3d81'] },
  },
  {
    name: 'Ocean',
    dark: { tubes: ['#2dd4bf', '#22d3ee', '#3d9bff'], lights: ['#5eead4', '#7ff0e0', '#67e8f9', '#a5f3fc'] },
    light: { tubes: ['#0d9488', '#06a6c4', '#0f7fd6'], lights: ['#14b8a6', '#22c7b8', '#06b6d4', '#2dd4bf'] },
  },
  {
    name: 'Rose',
    dark: { tubes: ['#ff5c8f', '#ff8fb3', '#ffb08a'], lights: ['#ff8fb8', '#ff7aa8', '#ffd0dc', '#f9a8d4'] },
    light: { tubes: ['#f0457f', '#ff6f9c', '#ff8a6b'], lights: ['#ff3d81', '#fb7185', '#ff6f9c', '#f472b6'] },
  },
  {
    name: 'Aurora',
    dark: { tubes: ['#8d9bff', '#ff7ba6', '#4fd1c0'], lights: ['#7c8cff', '#ff7ba6', '#4fd1c0', '#f4b74e'] },
    light: { tubes: ['#5b6cff', '#ff5c8a', '#12b5a0'], lights: ['#6366f1', '#f43f5e', '#14b8a6', '#f59e0b'] },
  },
];

// The nth palette for a theme, going round again after the last
export function palette(n, theme) {
  return PALETTES[n % PALETTES.length][theme === 'light' ? 'light' : 'dark'];
}
