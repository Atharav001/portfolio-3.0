/*
 * Which ring the hero shows. To switch, change the one word below and redeploy.
 *
 *   'lens'       Precision lens: engraved camera-lens barrel
 *   'reactor'    Reactor: copper coils, armoured clamps, ice-blue lights
 *   'iris'       Iris: a nine-blade shutter that closes around the strands
 *   'turbine'    Turbine: a jet-engine intake that spools up
 *   'clockwork'  Clockwork: an open watch movement with meshing gears
 *   'swarm'      Swarm: floating pieces that snap into a perfect ring
 *   'collider'   Collider: a particle detector
 *
 * To compare them, run the site locally and open http://localhost:5173/?rings
 * (npm run dev). Only the chosen ring is downloaded by visitors.
 * Each design is one file in src/lib/rings/.
 */
export const RING = 'reactor';
