// Every ring design. Loaded on demand, so visitors download only the one in use.
export const RINGS = {
  lens: { name: 'Precision lens', load: () => import('../designs/lens') },
  reactor: { name: 'Reactor', load: () => import('../designs/reactor') },
  iris: { name: 'Iris', load: () => import('../designs/iris') },
  turbine: { name: 'Turbine', load: () => import('../designs/turbine') },
  swarm: { name: 'Swarm', load: () => import('../designs/swarm') },
  collider: { name: 'Collider', load: () => import('../designs/collider') },
};

// Forgiving about capitals and spaces; a name that isn't there gets the turbine
export function ringNamed(name) {
  const key = String(name).trim().toLowerCase();
  if (RINGS[key]) return key;
  console.warn(`No ring called "${name}". Pick one of: ${Object.keys(RINGS).join(', ')}.`);
  return 'turbine';
}
