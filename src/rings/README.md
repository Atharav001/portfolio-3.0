# The hero's rings

**To switch the ring on the website, change one word in [`config.js`](config.js):**

```js
export const RING = 'turbine';
```

| Word | Ring |
| --- | --- |
| `turbine` | Jet-engine intake |
| `reactor` | Copper coils and ice-blue lights |
| `lens` | Engraved camera-lens barrel |
| `iris` | Camera shutter with nine blades |
| `swarm` | Loose fins that snap into a ring |
| `collider` | Particle detector |

## On GitHub (easiest)

1. Open [`config.js`](config.js) and click the pencil.
2. Change the word between the quotes.
3. Click **Commit changes**. The live site updates about a minute later.

## On your computer

Change the word, then:

```bash
git commit -am "Switch the ring"
git push
```

## Try them first

Run `npm run dev` and open <http://localhost:5173/?rings>. Click the buttons or press 1 to 6.

## What's in here

```
config.js    the one word that picks the ring
designs/     the rings, one file each
engine/      what they are built with; no need to touch it
```

To add a ring, put a file in `designs/` and a line in `engine/list.js`.
