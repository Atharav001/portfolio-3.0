// Adapted from Soheab, MIT. See LICENSE.
"use strict";
// Every setting is defined once, here. The portfolio starts with rollable ground and lighter snowfall.
export const SnowSettings = (() => {
  const defaults = Object.freeze({
    enabled: true,
    collect: 100, // % of the snow a ball normally gains as it moves
    startSize: 100, // % of a new ball's normal width
    maxBall: 65, // px across; 65 is Claude's own limit
    fallApart: true, // collapse at the biggest size, or just stop growing
    height: 100, // % of the normal pile height
    buildSpeed: 1, // multiplier
    linkFlakes: true, // build-up speed also follows the amount of falling snow
    ground: 60, // px of claude-snowroll's own snow along the bottom of the page; 0 is off
    clearBar: true, // deep ground snow stays below the text bar and the buttons under it
    flakes: 60, // %
    flakeSpeed: 100, // %
    flakeSize: 100, // %
    undo: true, // Ctrl+Z / Ctrl+Shift+Z for touches to the snow
  });
  const ranges = Object.freeze({
    collect: [0, 500],
    startSize: [30, 250],
    maxBall: [15, 150],
    height: [10, 1000],
    buildSpeed: [0, 30],
    ground: [0, 1000],
    flakes: [0, 500],
    flakeSpeed: [10, 500],
    flakeSize: [50, 300],
  });

  // Anything missing or malformed in storage falls back to its default.
  function clean(raw) {
    const out = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const value = raw?.[key];
      if (key in ranges) {
        const [min, max] = ranges[key];
        if (Number.isFinite(value)) out[key] = Math.min(max, Math.max(min, value));
      } else if (typeof value === "boolean") {
        out[key] = value;
      }
    }
    return out;
  }

  function load(){
    try {
      const saved=localStorage.getItem("snowroll.tuning.v2")
      if(saved) return clean(JSON.parse(saved))
      const previous=clean(JSON.parse(localStorage.getItem("snowroll.tuning")))
      if(previous.ground===0) previous.ground=defaults.ground
      if(previous.flakes===100) previous.flakes=defaults.flakes
      return previous
    }catch{return {...defaults}}
  }
  const save=next=>{try{localStorage.setItem("snowroll.tuning.v2",JSON.stringify(next))}catch{/* Browser storage may be disabled. */}}
  return {defaults,ranges,clean,load,save}
})()
export const tuning={...SnowSettings.defaults}
export const buildup=()=>tuning.buildSpeed*(tuning.linkFlakes?tuning.flakes/100:1)
export function apply(settings){
 Object.assign(tuning,settings.enabled?settings:SnowSettings.defaults)
}
apply(SnowSettings.load())
