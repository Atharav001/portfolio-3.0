// Every ring design. Loaded on demand, so visitors download only the one in use.
export const RINGS = {
  lens: { name: 'Precision lens', load: () => import('./lens') },
  reactor: { name: 'Reactor', load: () => import('./reactor') },
  iris: { name: 'Iris', load: () => import('./iris') },
  turbine: { name: 'Turbine', load: () => import('./turbine') },
  clockwork: { name: 'Clockwork', load: () => import('./clockwork') },
  swarm: { name: 'Swarm', load: () => import('./swarm') },
  collider: { name: 'Collider', load: () => import('./collider') },
};
