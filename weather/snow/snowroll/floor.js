// Adapted from Soheab's MIT-licensed Snowroll floor (17ecb0a).
import { tiers, drawSnowman } from './snowman.js';
import { contact, downhill } from './contact.js';
let obstacles=[]
export function setSnowSurfaces(edges){obstacles=edges}
let gaze;
export const groundHistory={};
export const floorContact={};

// claude-snowroll's own snow along the bottom of the page. Claude's browser snow has no floor (the desktop
// app does), so this draws one: a canvas placed right after Claude's snow canvas, in the same layer.
// It never takes clicks. Snow settles on it at a rate set by the falling snow, snowballs that drop
// off the text bar land on it, and dragging the mouse along it rolls a snowball of its own, using
// the same snowball settings as Claude's.
(() => {
  const COL = 3; // px per column
  const FILL_TIME = 90; // seconds to fill from empty at 1x speed and 100% flakes
  const CLUMPS = 45; // clumps of falling snow landing per second at 1x
  const CLUMP_WIDTH = 4; // columns either side of where a clump lands
  const SLOPE = 1.2; // px between neighbouring columns before snow slides down
  const SOFTEN = 7; // columns either side blended into the outline you see, so it reads as one smooth drift
  const GRAVITY = 1500; // px/s², for balls that roll off the end
  const IDLE_MELT = 8; // seconds before a ball nobody is pushing sinks back into the floor
  const KNOCK = 450; // px/s landing speed at which lumps start coming off a ball
  const SHATTER = 1500; // px/s landing speed that bursts a ball outright
  const MAX_BALLS = 12;
  // Measured from Claude's own snowballs on the text bar, so the floor's feel the same:
  const START_TRAVEL = 50; // px of sweeping through snow before a ball forms
  const START_AREA = 80; // px² a new ball starts at (about 10 px across), times Starting size
  const LAYER = 3.5; // px of snow picked up per px rolled, plus LAYER_PER_R × the radius
  const LAYER_PER_R = 0.07;
  const SLOW = 600; // px/s: as with Claude's, only a slow sweep rolls a ball; a quick one just pushes snow
  const BRUSH = 8; // px either side of the pointer that it pushes snow out of the way

  let tuning = null;
  let canvas = null; // the floor's snow
  let ctx = null;
  let top = null; // balls and lumps, above everything
  let topCtx = null;
  let grain = null;
  let snow = new Float32Array(0); // px of snow in each column
  let shape = new Float32Array(0); // each column's share of the full depth, 0..1
  let level = new Float32Array(0); // the snow as drawn: `snow`, softened
  let balls = []; // the floor's snowballs: rolling, resting on the text bar, in the air or held
  let held = null; // the ball in your hand
  let falling = []; // balls that went off the end
  let lumps = []; // bits of snow knocked off a ball that hit the floor hard
  let last = 0; // last frame time
  let lastPointer = null;
  let travel = 0; // sideways movement through the snow before a ball forms
  let sweepSpeed = 0; // px/s, smoothed
  let frame = 0;
  let owed = 0; // clumps due but not landed yet
  const seed = Math.random() * 1000;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const radiusOf = (area) => Math.sqrt(Math.max(0, area) / Math.PI);
  const depth = () => (tuning?.enabled && tuning.ground > 0 ? tuning.ground : 0);
  const rate = () => (tuning ? tuning.buildSpeed * (tuning.linkFlakes ? tuning.flakes / 100 : 1) : 0);
  // At low settings the drifts rise and fall; as the snow gets deeper they even out, so at the top
  // of the slider it can fill the whole screen.
  const cap = (i) => {
    const full = Math.min(1, depth() / Math.max(1, height()));
    const most = Math.min(height(), depth() * (shape[i] + (1 - shape[i]) * full));
    // Under the text bar and the buttons below it, the snow stops short of them.
    const zone = tuning?.clearBar === false ? null : keepClear();
    const x = i * COL;
    return zone && x > zone.left && x < zone.right ? Math.min(most, Math.max(0, height() - zone.bottom)) : most;
  };
  const maxArea = () => Math.PI * ((tuning?.maxBall ?? 65) / 2) ** 2;
  const height = () => canvas.clientHeight;
  const column = (x) => clamp(Math.round(x / COL), 0, snow.length - 1);
  const surface = (x) => height() - (level[column(x)] ?? snow[column(x)]);

  function safely(task) {
    try {
      return task();
    } catch {
      return undefined;
    }
  }

  // Smooth 1D value noise in 0..1.
  function noise(x) {
    const hash = (n) => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return hash(i) * (1 - u) + hash(i + 1) * u;
  }

  // ---- where it goes ----
  // Claude's big snow canvas fills the chat area; the small one only covers the text bar.
  function claudeCanvas() {
    for (const c of document.querySelectorAll("main canvas[aria-hidden]")) {
      if (c !== canvas && c.getBoundingClientRect().height > 200) return c;
    }
    return null;
  }

  const bar = () => document.querySelector("#home .hero-actions");

  // The part of the page deep snow must stay below: the text bar and the row of buttons under it
  // (project, model), with a little room around. In canvas px; measured at most twice a second.
  const CLEAR_GAP = 16;
  let clearAt = -1e9;
  let clearZone = null;
  function keepClear() {
    const now = performance.now();
    if (now - clearAt < 500) return clearZone;
    clearAt = now;
    clearZone = null;
    // The flex row spans the whole hero. Reserve only the actual buttons.
    const controls = Array.from(bar()?.querySelectorAll("a,button") || [])
      .map(el => el.getBoundingClientRect()).filter(rect => rect.width > 0);
    if (!canvas || !controls.length) return null;
    const box = {
      left: Math.min(...controls.map(rect => rect.left)),
      right: Math.max(...controls.map(rect => rect.right)),
    };
    const meta = document.querySelector("#home .hero-meta");
    if (meta) {
      const range = document.createRange();
      range.selectNodeContents(meta);
      const text = range.getBoundingClientRect();
      if (text.width && text.bottom <= height() && text.bottom > 0) {
        controls.push(text);
        box.left = Math.min(box.left,text.left);
        box.right = Math.max(box.right,text.right);
      }
    }
    const bottom = Math.max(...controls.map(rect => rect.bottom));
    const c = canvas.getBoundingClientRect();
    // Wider at the sides: the softened outline curves in by about two SOFTEN widths at a wall.
    const side = CLEAR_GAP + 2 * SOFTEN * COL;
    clearZone = { left: box.left - c.left - side, right: box.right - c.left + side, bottom: bottom - c.top + 5 };
    return clearZone;
  }

  // Only a stroke beginning in the hero snow may capture a touch.
  // The rest of the page keeps native scrolling and link behavior.
  const strip = document.createElement("div");
  strip.className = "snow-touch-strip";
  strip.setAttribute("aria-hidden","true");
  let touchId = null;
  strip.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.pointerType !== "touch" || !depth()) return;
    touchId = event.pointerId;
    travel = sweepSpeed = 0;
    lastPointer = {x:event.clientX,y:event.clientY,time:event.timeStamp};
    grab(event);
  });
  function endTouch(event){
    if(event.pointerId !== touchId)return;
    touchId=null;
    lastPointer=null;
    travel=0;
    if(top)top.style.pointerEvents="none";
  }
  window.addEventListener("pointerup",endTouch,true);
  window.addEventListener("pointercancel",endTouch,true);
  function place() {
    const host = tuning?.enabled ? claudeCanvas() : null;
    if (!host) {
      strip.remove();
      touchId=null;
      if (canvas?.isConnected) canvas.remove();
      if (top?.isConnected) top.remove();
      balls = [];
      held = null;
      falling = [];
      lumps = [];
      return;
    }
    if (!canvas) {
      // The snow itself sits in Claude's snow layer, just above Claude's canvas.
      canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.dataset.snowroll = "floor";
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
      ctx = canvas.getContext("2d");
      // Balls go on a layer above the whole page, so nothing (the text bar included) hides them.
      // It only takes the pointer while it's over a ball, as Claude's snow does.
      top = document.createElement("canvas");
      top.setAttribute("aria-hidden", "true");
      top.dataset.snowroll = "balls";
      top.style.cssText = "position:fixed;pointer-events:none;z-index:2147483000";
      topCtx = top.getContext("2d");
      top.addEventListener("pointerdown", (event) => safely(() => grab(event)));
      top.addEventListener("pointerup", (event) => safely(() => release(event)));
      top.addEventListener("pointercancel", (event) => safely(() => release(event)));
    }
    if (!strip.isConnected) document.getElementById("home")?.append(strip);
    strip.style.height = Math.min(52,depth())+"px";
    if (canvas.previousElementSibling !== host) host.after(canvas);
    if (!top.isConnected) document.documentElement.append(top);
    fit();
    wake();
  }

  function fit() {
    const ratio = devicePixelRatio || 1;
    const width = Math.max(1, Math.round(canvas.clientWidth));
    const tall = Math.max(1, Math.round(canvas.clientHeight));
    for (const c of [canvas, top]) {
      if (c.width !== Math.round(width * ratio) || c.height !== Math.round(tall * ratio)) {
        c.width = Math.round(width * ratio);
        c.height = Math.round(tall * ratio);
      }
    }
    // The ball layer lines up exactly with the floor's canvas.
    const r = canvas.getBoundingClientRect();
    Object.assign(top.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    const columns = Math.ceil(width / COL) + 1;
    // Keep a stack on screen when switching from desktop to a phone layout.
    if (shape.length === columns) return;
    if (shape.length) {
      for (const ball of balls) {
        if (!ball.onBar && !ball.held) ball.x = clamp(ball.x*columns/shape.length,ball.r,width-ball.r);
      }
    }
    const old = snow;
    shape = new Float32Array(columns);
    snow = new Float32Array(columns);
    level = new Float32Array(columns);
    for (let i = 0; i < columns; i++) {
      const x = i * COL;
      // Long, low drifts with smaller bumps on top, a little lower towards the ends.
      const edge = Math.min(1, (i / columns) * 12, ((columns - i) / columns) * 12);
      // Long, gentle swells, like the pile on the text bar.
      shape[i] = (0.45 + 0.45 * noise(seed + x / 420) + 0.1 * noise(seed * 2 + x / 160)) * (0.7 + 0.3 * edge);
      snow[i] = old.length ? old[Math.min(old.length - 1, Math.round((i / columns) * old.length))] : 0;
    }
  }

  // ---- snow arriving ----
  // Put `area` (px²) of snow around column `at`, filling hollows first. `over` lets it pile past full.
  function heap(at, area, width, over = 0) {
    let weight = 0;
    for (let d = -width; d <= width; d++) weight += 1 - Math.abs(d) / (width + 1);
    for (let d = -width; d <= width; d++) {
      const i = at + d;
      if (i < 0 || i >= snow.length) continue;
      const add = (area / COL) * ((1 - Math.abs(d) / (width + 1)) / weight);
      snow[i] = Math.min(Math.max(snow[i], cap(i) + over), snow[i] + add);
    }
  }

  // A clump of falling snow lands somewhere along the floor.
  // A clump that lands on a ball on the floor, or in your hand, sticks to it instead.
  function land(area) {
    const at = Math.floor(Math.random() * snow.length);
    const b = balls.find((ball) => !ball.gone && !ball.air && Math.abs(centre(ball).x - at * COL) < ball.r);
    if (b && tuning) {
      const stick = Math.min(area, Math.max(0, maxArea() - b.area));
      b.area += stick;
      b.r = radiusOf(b.area);
      area -= stick;
    }
    if (area > 0.5) heap(at, area, CLUMP_WIDTH);
  }

  // Snow on a steep edge slides down a little, so hollows and lumps soften. A ball holds back the
  // wall it's pushing against.
  function settle(seconds) {
    const k = Math.min(0.25, seconds * 3);
    const holds = balls.filter(onFloor).map((b) => [column(b.x), b.r / COL + 2]);
    let moved = false;
    for (let i = 1; i < snow.length; i++) {
      if (holds.some(([at, reach]) => Math.abs(i - at) < reach)) continue;
      const diff = snow[i] - snow[i - 1];
      const extra = Math.abs(diff) - SLOPE;
      if (extra > 0.05) {
        const move = Math.sign(diff) * extra * k;
        snow[i] -= move;
        snow[i - 1] += move;
        moved = true;
      }
    }
    return moved;
  }

  // ---- the floor's own snowballs ----
  const onFloor = (b) => !b.held && !b.air && !b.onBar;

  // Where a ball's centre is: on the snow while it rolls, wherever it is while held or in the air.
  function centre(b) {
    if (b.y !== undefined) return { x: b.x, y: b.y };
    return { x: b.x, y: surface(clamp(b.x, 0, canvas.clientWidth)) - b.r + Math.min(3, b.r * 0.2) };
  }

  // The ball under the pointer, if any; the one drawn on top wins.
  function ballAt(x, y) {
    for (let n = balls.length - 1; n >= 0; n--) {
      const c = centre(balls[n]);
      if (tiers(balls[n],c).some(part=>Math.hypot(x-part.x,y-part.y)<=part.r+6)) return balls[n];
    }
    return null;
  }

  function newBall(fields) {
    const b = { vx: 0, vy: 0, spin: 0, idle: 0, damage: 0, ...fields };
    b.r = radiusOf(b.area);
    balls.push(b);
    return b;
  }

  function remove(b) {
    b.gone = true;
    if (held === b) {
      held = null;
      letGo();
    }
  }

  // While the pointer is over a ball, the ball layer takes it, so pressing picks the ball up.
  function hover(x, y) {
    const take = Boolean(held) || Boolean(ballAt(x, y));
    top.style.pointerEvents = take ? "auto" : "none";
    top.style.cursor = held ? "grabbing" : take ? "grab" : "";
  }

  function letGo() {
    top.style.pointerEvents = "none";
    top.style.cursor = "";
  }

  function nearby(x,y,range){
    let nearest=null
    for(const edge of obstacles){
      const i=Math.floor(x-edge.x)
      if(i<0||i>=edge.width)continue
      const h=edge.y+edge.edge(i,y-edge.y,range)
      if(Math.abs(y-h)<=range&&(!nearest||Math.abs(y-h)<Math.abs(y-nearest.y)))nearest={edge,y:h}
    }
    return nearest
  }
  function support(b,hit){
    b.onBar=true
    b.air=false
    b.support=hit.edge
    b.anchorX=hit.edge.x
    b.anchorY=hit.edge.y
    b.y=hit.y
  }
  // A packed stack holds on a level surface. When tipped or jolted,
  // release its tiers with the velocity of the base instead of floating.
  function tip(b,side){
    if(!b.tiers?.length)return
    const parts=tiers(b,centre(b)).slice(1)
    const direction=Math.sign(side)||Math.sign(b.vx)||1
    b.tiers=[]
    for(const [i,part] of parts.entries()){
      newBall({x:part.x,y:part.y,area:Math.PI*part.r**2,air:true,
        vx:b.vx+direction*(85+60*i),vy:-85-i*30,unstack:.25})
    }
  }
  function detach(b){
    tip(b,b.vx)
    b.support=null
    b.onBar=false
    b.air=true
    b.vy=0
  }

  // A gentle placement snaps into the upper seat. Hard throws break the stack.
  function stack(b, previousBottom) {
    if(b.tiers?.length||b.unstack>0)return false
    for(const base of balls){
      if(base===b||base.gone||base.air||base.held)continue
      const parts=tiers(base,centre(base))
      const cap=parts.at(-1)
      const side=Math.abs(cap.x-b.x)
      const bottom=b.y+b.r
      const seat=cap.y-cap.r
      if(side>Math.max(14,cap.r+.52*b.r))continue
      if(parts.length>1 && Math.hypot(b.vx,b.vy)>680 &&
         bottom>=seat && b.y-b.r<parts[0].y+base.r){
        for(const part of parts.slice(1))spray(part.x,part.y,Math.PI*part.r**2,240,1.4)
        shatter(base)
        shatter(b)
        return true
      }
      const reach=cap.r+b.r
      const contactY=cap.y-Math.sqrt(Math.max(0,reach*reach-side*side))
      if(b.vy<0 || b.y<contactY || b.y>cap.y+1 || previousBottom>seat+reach)continue
      // A glancing impact rolls off instead of snapping into the centre.
      if(parts.length>=3 || side>reach*.46 || Math.hypot(b.vx,b.vy)>660){
        const dir=Math.sign(b.x-cap.x)||Math.sign(b.vx)||1
        b.y=contactY-.5
        b.vx=dir*Math.max(85,Math.abs(b.vx)*.44)
        b.vy=-Math.max(22,b.vy*.25)
        return true
      }
      base.tiers??=[]
      base.tiers.push(clamp(b.r,cap.r*.75,cap.r*.91))
      base.vx=0
      base.idle=0
      remove(b)
      wake()
      return true
    }
    return false
  }

  // Roll on the top of either hero action as on the Claude input ledge.
  let ledgeTravel=0
  function rollLedge(x,y,prev,time){
    const ledge=nearby(x,y,12)
    if(balls.length>=MAX_BALLS && !balls.some(b=>b.onBar))return false
    if(!ledge||!prev||Math.abs(prev.y-ledge.y)>14||!ledge.edge.key.matches?.('.btn, .project, .build')){
      ledgeTravel=0
      return false
    }
    const delta=x-prev.x
    if(!delta||Math.abs(delta)>Math.max(11,(time-prev.time)*.9))return false
    const near=balls.find(b=>b.onBar&&b.support===ledge.edge&&Math.abs(b.x-x)<b.r+11)
    if(near){
      ledgeTravel=0
      if(!near.tiers?.length && (near.x-x)*delta>=0){
        near.x+=delta
        near.area=Math.min(maxArea(),near.area+Math.abs(delta)*4*tuning.collect/100)
        if(near.area>=maxArea()&&tuning.fallApart){shatter(near);return true}
        near.r=radiusOf(near.area)
        near.spin+=delta/near.r
        near.idle=0
      }
    }else if((ledgeTravel+=Math.abs(delta))>30 && balls.length<MAX_BALLS){
      ledgeTravel=0
      const area=Math.min(maxArea(),START_AREA*(tuning.startSize/100)**2)
      const b=newBall({x:x+Math.sign(delta)*7,y:ledge.y-radiusOf(area),area})
      support(b, {edge:ledge.edge,y:b.y})
    }
    wake()
    return true
  }

  function grab(event) {
    const r = canvas.getBoundingClientRect();
    const x = event.clientX - r.left;
    const y = event.clientY - r.top;
    let b = event.button === 0 ? ballAt(x, y) : null;
    if(b?.tiers?.length && y<centre(b).y-b.r*.5){
      const head=tiers(b,centre(b)).at(-1)
      b.tiers.pop()
      b.idle=0
      b=newBall({x:head.x,y:head.y,area:Math.PI*head.r**2})
    }
    if (!b) return;
    const c = centre(b);
    Object.assign(b, { held: true, air: false, onBar: false, y: c.y, grip: { x: x - c.x, y: y - c.y }, vx: 0, vy: 0, idle: 0, moved: event.timeStamp });
    held = b;
    balls.push(balls.splice(balls.indexOf(b), 1)[0]); // the one in your hand is drawn on top
    top.setPointerCapture(event.pointerId);
    event.preventDefault();
    hover(x, y);
    wake();
  }

  function drag(x, y, time) {
    const b = held;
    const seconds = clamp((time - b.moved) / 1000, 0.008, 0.1);
    const nx = x - b.grip.x;
    // It can go down into the snow (not below the bottom of the page), cutting its way through.
    const ny = Math.min(y - b.grip.y, height() - b.r);
    if (nx === b.x && ny === b.y) return; // the browser repeats the last position on release
    // Dragged along the floor, it picks up snow on the way, as Claude's do.
    // A shaky hand lifts it a few px now and then; that still counts as on the snow.
    const touching = ny + b.r >= surface(clamp(nx, 0, canvas.clientWidth)) - Math.max(8, b.r * 0.4);
    if (touching && tuning?.collect > 0 && !gather(b, b.x, nx)) return;
    plough(b.x, nx, ny, b.r, b);
    // Smoothed, so a flick at the end throws the ball the way it was going.
    b.vx = b.vx * 0.5 + ((nx - b.x) / seconds) * 0.5;
    b.vy = b.vy * 0.5 + ((ny - b.y) / seconds) * 0.5;
    b.spin += (nx - b.x) / b.r;
    b.x = nx;
    b.y = ny;
    b.moved = time;
    wake();
  }

  function release(event) {
    const b = held;
    if (!b) return;
    if (top.hasPointerCapture(event.pointerId)) top.releasePointerCapture(event.pointerId);
    held = null;
    b.held = false;
    b.air = true;
    if (event.timeStamp - b.moved > 120) b.vx = b.vy = 0; // held still, so it just drops
    b.vx = clamp(b.vx, -1500, 1500);
    b.vy = clamp(b.vy, -1500, 1500);
    travel = 0;
    lastPointer=null;
    // Resolve only shallow penetration caused by positioning the held ball.
    const ready=contact(obstacles,b,b.y-Math.min(12,b.r),b.y)
    if(ready && b.vy>=0)b.y=ready.y
    letGo();
    wake();
  }

  // Sweep the lower arc in short steps so a fast throw cannot skip a thin edge.
  function fly(b, seconds) {
    if(b.unstack>0)b.unstack-=seconds
    const oldY=b.y
    b.vy+=GRAVITY*seconds
    b.x+=b.vx*seconds
    b.y+=b.vy*seconds
    b.spin+=b.vx*seconds/b.r
    const w=canvas.clientWidth
    if (b.x < -b.r || b.x > w+b.r || (!depth() && b.y>height()+b.r)) {
      falling.push({...b})
      remove(b)
      return
    }
    if(stack(b,oldY+b.r)||b.vy<0)return
    const hit=contact(obstacles,b,oldY-1,b.y)
    const floor=surface(clamp(b.x,0,w))-b.r+Math.min(3,b.r*.2)
    const ledge=hit && hit.y<floor
    if(!ledge && (!depth() || b.y<floor))return
    b.y=ledge?hit.y:floor
    const impact=b.vy
    if(!landed(b))return
    b.air=false
    b.vx=b.vx*.58+(ledge?hit.side*impact*.35:0)
    b.vy=0
    b.idle=0
    if(ledge)support(b,hit)
    else { b.onBar=false;b.support=null;b.y=undefined }
  }

  // What a landing does to the ball. Returns false if it burst or bounced back up.
  function landed(b) {
    const impact = b.vy;
    if(impact>KNOCK)tip(b,b.vx)
    if (impact > SHATTER) {
      shatter(b);
      return false;
    }
    if (impact > KNOCK) {
      // A hard landing knocks lumps off and does some damage; enough knocks and it falls apart.
      const hit = (impact - KNOCK) / (SHATTER - KNOCK);
      b.damage += hit;
      const shed = b.area * Math.min(0.45, 0.06 + 0.3 * hit);
      spray(b.x, b.y + b.r * 0.6, shed, impact * 0.35, 0.5 + hit);
      b.area -= shed;
      b.r = radiusOf(b.area);
      if (b.damage >= 1 || b.r < 3) {
        shatter(b);
        return false;
      }
      b.vy = -impact * 0.28; // a small bounce
      b.vx *= 0.7;
      if (-b.vy > 120) return false;
    }
    return true;
  }

  function rollOnBar(b, seconds) {
    const edge=b.support
    if(!edge||!obstacles.includes(edge)){detach(b);return}
    // Follow the same element through layout and scroll, never a nearby one.
    b.x+=edge.x-b.anchorX
    b.y+=edge.y-b.anchorY
    b.anchorX=edge.x
    b.anchorY=edge.y
    b.x+=b.vx*seconds
    b.spin+=b.vx*seconds/b.r
    const reach=edge.key==='tube'?7:3
    const hit=contact(obstacles,b,b.y-reach,b.y+reach,edge)
    if(!hit||hit.y+b.r>=surface(b.x)+1){detach(b);return}
    support(b,hit)
    if(Math.abs(hit.side)>.52||Math.abs(b.vx)>210)tip(b,hit.side)
    const force=downhill(hit.side,GRAVITY,b.tiers?.length)
    b.vx=(b.vx+force*seconds)*Math.exp(-seconds*(force?1.4:3.7))
    if(!force&&Math.abs(b.vx)<3)b.vx=0
    if(b.vx)b.idle=0
    else b.idle+=seconds
    if(!b.tiers?.length&&b.idle>IDLE_MELT){
      b.area*=Math.exp(-seconds*1.2)
      b.r=radiusOf(b.area)
      if(b.r<2)remove(b)
    }
  }

  // Lumps of snow thrown up by a hard landing. They fly a little, then settle into the floor.
  function spray(x, y, area, speed, spread) {
    const count = clamp(Math.round(area / 50), 3, 16);
    for (let n = 0; n < count; n++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * spread;
      const v = speed * (0.4 + Math.random() * 0.8);
      const share = (area / count) * (0.6 + Math.random() * 0.8);
      lumps.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, area: share, r: Math.max(1.5, radiusOf(share) * 0.8) });
    }
  }

  // The whole ball bursts where it is.
  function shatter(b) {
    heap(column(b.x), b.area * 0.45, Math.max(4, Math.round((b.r * 1.8) / COL)), 6);
    spray(b.x, b.y ?? centre(b).y, b.area * 0.55, 380 + b.r * 4, 1.6);
    remove(b);
    travel = -40;
  }

  function stepLumps(seconds) {
    const w = canvas.clientWidth;
    for (const lump of lumps) {
      lump.vy += GRAVITY * seconds;
      lump.x += lump.vx * seconds;
      lump.y += lump.vy * seconds;
      const shelf = nearby(lump.x,lump.y,Math.abs(lump.vy)*seconds+2)?.y??null;
      if (lump.vy > 0 && shelf !== null && Math.abs(lump.y - shelf) < lump.vy * seconds + 2) {
        lump.done = true; // lands on the text bar and joins Claude's snow there
      } else if (lump.vy > 0 && lump.x >= 0 && lump.x <= w && lump.y >= surface(lump.x) - lump.r * 0.5) {
        heap(column(lump.x), lump.area, 2, 4);
        lump.done = true;
      } else if (lump.y > height() + 20) {
        lump.done = true;
      }
    }
    lumps = lumps.filter((lump) => !lump.done);
    return lumps.length > 0;
  }

  // Moving through the floor pushes whichever ball the pointer runs into, or starts a new one. As
  // with Claude's, the ball stays against the pointer and stops when it stops.
  function pointer(x, y, time) {
    if (held) return;
    const prev = lastPointer;
    lastPointer = { x, y, time };
    if (!prev || !depth() || !tuning || tuning.collect <= 0) return;
    const rolling = balls.filter((b)=>onFloor(b)&&!b.tiers?.length);
    const h = height();
    const reach = Math.max(0, ...rolling.map((b) => b.r * 2));
    // Near the surface of the snow under the pointer, however deep it is there.
    const inBand = (p) => p.y > surface(clamp(p.x, 0, canvas.clientWidth)) - Math.max(10, reach) - 10 && p.y < h + 4;
    if (!inBand(prev) || !inBand(lastPointer)) {
      travel = 0;
      return;
    }
    const dx = x - prev.x;
    if (!dx) return;
    const dir = Math.sign(dx);
    const contactWith = (b) => {
      const behind = (b.x - prev.x) * dir > -b.r;
      const contact = (x + dir * b.r * 0.7 - b.x) * dir;
      return behind && contact > 0 && y > centre(b).y - b.r * 1.5 ? contact : 0;
    };

    // Approaching a resting ball to grab it must not push it away.
    if (Math.abs(y-prev.y)>Math.abs(dx) || time-prev.time>160) return;
    const pushed = rolling.find((b) => contactWith(b) > 0);
    if (pushed) {
      travel = 0;
      roll(pushed, contactWith(pushed) * dir);
      if (!pushed.gone) pushed.vx = 0;
      wake();
      return true;
    }
    // Going over a ball, or just past one, never starts another; the count starts again after it.
    const near = (b) => !b.gone && Math.abs(b.x - x) < b.r * 2 + 30;
    if (balls.some(near)) {
      travel = 0;
      return;
    }
    // Smoothed, so one jumpy mouse event doesn't decide it.
    const seconds = clamp((time - prev.time) / 1000, 0.004, 0.1);
    sweepSpeed = sweepSpeed * 0.6 + (Math.abs(dx) / seconds) * 0.4;
    if (sweepSpeed > SLOW) {
      travel = 0;
      return;
    }
    travel += Math.abs(dx);
    if (travel < START_TRAVEL || snow[column(x)] < 1.5 || balls.length >= MAX_BALLS) return;
    travel = 0;
    // The new ball is made of the snow just swept, and sits in front of the pointer.
    const area=Math.min(maxArea(),START_AREA*(tuning.startSize/100)**2);
    const from = column(x - dir * START_TRAVEL);
    const to = column(x);
    const cols = Math.abs(to - from) + 1;
    for (let i = Math.min(from, to); i <= Math.max(from, to); i++) snow[i] = Math.max(0, snow[i] - area / COL / cols);
    newBall({ x: x + dir * radiusOf(area) * 0.7, area });
    wake();
  }

  // Like Claude's snow, the pointer pushes the snow it passes through out of the way: everything
  // above the pointer is cleared along its path and piled up just ahead, where it slides back down.
  // With `ball`, it's a held ball going through the snow: what it cuts out sticks to it first, as
  // much as Collects per roll and its biggest size allow, and the rest falls aside.
  function plough(x0, x1, y, brush = BRUSH, ball = null) {
    if (!tuning || !canvas) return;
    const h = height();
    const lo = Math.min(x0, x1) - brush;
    const hi = Math.max(x0, x1) + brush;
    let carried = 0;
    for (let i = column(lo); i <= column(hi); i++) {
      const x = i * COL;
      // The brush is round: deepest under the pointer, shallower at its edges.
      const off = x < Math.min(x0, x1) ? Math.min(x0, x1) - x : x > Math.max(x0, x1) ? x - Math.max(x0, x1) : 0;
      const reach = Math.sqrt(Math.max(0, brush * brush - off * off));
      const keep = Math.max(0, h - y - reach);
      if (snow[i] > keep) {
        carried += snow[i] - keep;
        snow[i] = keep;
      }
    }
    if (carried <= 0.05) return;
    let area = carried * COL;
    if (ball) {
      const stick = Math.min(area * (tuning.collect / 100), Math.max(0, maxArea() - ball.area));
      ball.area += stick;
      ball.r = radiusOf(ball.area);
      area -= stick;
    }
    if (area <= 0.5) return wake();
    const dir = Math.sign(x1 - x0);
    const spread = Math.max(3, Math.round(brush / COL / 2));
    if (dir) heap(column(x1 + dir * (brush + 6)), area, spread, depth() * 0.3 + 6);
    else {
      heap(column(x1 - brush - 6), area / 2, spread, depth() * 0.3 + 6);
      heap(column(x1 + brush + 6), area / 2, spread, depth() * 0.3 + 6);
    }
    wake();
  }

  // Pick up `collect` percent of the top layer of snow in every column a ball crosses from x0 to x1.
  // Returns false if that made it fall apart.
  function gather(b, x0, x1) {
    const share = tuning.collect / 100;
    const most = maxArea();
    const dir = Math.sign(x1 - x0);
    const from = Math.round(x0 / COL);
    const to = Math.round(x1 / COL);
    for (let i = from; dir && i !== to; i += dir) {
      const c = i + dir;
      if (c < 0 || c >= snow.length) continue;
      // Only the top layer sticks, so even deep snow takes a proper roll to make a big ball.
      const layer = Math.min(snow[c], LAYER + b.r * LAYER_PER_R);
      const taken = Math.min(layer * share, Math.max(0, most - b.area) / COL);
      snow[c] -= taken;
      b.area += taken * COL;
    }
    b.r = radiusOf(b.area);
    // In your hand it just stops growing; only a ball rolling on the floor falls apart.
    if (tuning.fallApart && !b.held && b.area >= most * 0.999) {
      breakUp(b);
      return false;
    }
    return true;
  }

  // Move a ball along the floor, gathering snow as it goes.
  function roll(b, dx) {
    const dir = Math.sign(dx);
    if (!gather(b, b.x, b.x + dx)) return;
    b.x += dx;
    b.spin += dx / b.r;
    b.idle = 0;
    if (b.x < -1 || b.x > canvas.clientWidth + 1) {
      falling.push({ ...b, y: surface(clamp(b.x, 0, canvas.clientWidth)) - b.r, vx: b.vx || dir * 60, vy: 0 });
      remove(b);
      travel = -40; // don't start another ball in the same sweep
    }
  }

  // At its biggest a ball collapses into a heap where it stands, as Claude's do.
  function breakUp(b) {
    heap(column(b.x), b.area, Math.max(4, Math.round((b.r * 1.8) / COL)), 8);
    remove(b);
    travel = -40;
  }

  // Return an abandoned ball's snow to the floor underneath it.
  function melt(b, seconds) {
    const amount = Math.min(b.area, Math.max(30, b.area) * seconds * 1.2);
    heap(column(b.x), amount, Math.max(4, Math.round((b.r * 1.6) / COL)), 4);
    b.area -= amount;
    b.r = radiusOf(b.area);
    if (b.r < 2) remove(b);
  }

  // Balls on the floor don't pass through each other: overlapping ones are nudged apart.
  function separate() {
    const rolling = balls.filter(b=>!b.gone&&!b.held&&!b.air).sort((a, b) => a.x - b.x);
    for (let n = 1; n < rolling.length; n++) {
      const a = rolling[n - 1];
      const b = rolling[n];
      if(Boolean(a.onBar)!==Boolean(b.onBar))continue
      if(a.onBar&&a.support!==b.support)continue
      const dy=centre(a).y-centre(b).y
      const overlap = Math.sqrt(Math.max(0,(a.r+b.r)**2-dy*dy))-(b.x-a.x);
      if (overlap <= 0) continue;
      // The bigger ball gives way less.
      const share = b.area / (a.area + b.area);
      a.x -= overlap * share;
      b.x += overlap * (1 - share);
      const swap = (a.vx - b.vx) * 0.5;
      a.vx -= swap;
      b.vx += swap;
    }
  }

  function stepBalls(seconds) {
    const n=Math.max(1,Math.ceil(seconds*180))
    for(let i=0;i<n;i++)integrate(seconds/n)
    const flying=stepLumps(seconds)
    return balls.length>0||falling.length>0||flying
  }

  function integrate(seconds) {
    for (const b of [...balls]) {
      if (b.gone || b.held) continue;
      if(!depth()&&onFloor(b)){b.y=centre(b).y;detach(b)}
      if (b.air) fly(b, seconds);
      else if (b.onBar) rollOnBar(b, seconds);
      else if (Math.abs(b.vx) > 4) {
        b.vx *= Math.exp(-seconds * 5);
        roll(b, b.vx * seconds);
      } else {
        b.vx = 0;
        b.idle += seconds;
        if (!b.tiers?.length && b.idle > IDLE_MELT) melt(b, seconds);
      }
    }
    separate();
    balls = balls.filter((b) => !b.gone);
    for (const b of falling) {
      b.vy += GRAVITY * seconds;
      b.x += clamp(b.vx, -220, 220) * seconds;
      b.y += b.vy * seconds;
      b.spin += (b.vx * seconds) / b.r;
    }
    falling = falling.filter((b) => b.y - b.r < height());

  }

  // ---- drawing ----
  function makeGrain() {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 96;
    const g = tile.getContext("2d");
    for (let n = 0; n < 900; n++) {
      g.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.35)";
      g.fillRect(Math.random() * 96, Math.random() * 96, 1, 1);
    }
    return ctx.createPattern(tile, "repeat");
  }

  function dark() {
    const [r = 0, g = 0, b = 0] = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) ?? []).map(Number);
    return 0.299 * r + 0.587 * g + 0.114 * b < 128;
  }

  function colours() {
    const night = dark();
    return {
      light: night ? "#f2f2f0" : "#ffffff",
      shade: night ? "#cfcfcc" : "#dfe5eb",
      edge: night ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.12)",
    };
  }

  // Two passes of a running average over SOFTEN columns each side: a smooth outline without
  // moving any snow.
  function soften() {
    if (level.length !== snow.length) level = new Float32Array(snow.length);
    let from = snow;
    for (let pass = 0; pass < 2; pass++) {
      const to = pass ? level : new Float32Array(snow.length);
      let sum = 0;
      let count = 0;
      for (let i = -SOFTEN; i < snow.length; i++) {
        const add = i + SOFTEN;
        if (add < snow.length) {
          sum += from[add];
          count++;
        }
        const drop = i - SOFTEN - 1;
        if (drop >= 0) {
          sum -= from[drop];
          count--;
        }
        if (i >= 0) to[i] = sum / count;
      }
      from = to;
    }
  }

  function draw() {
    soften();
    const ratio = canvas.width / Math.max(1, canvas.clientWidth);
    const w = canvas.clientWidth;
    const h = canvas.height / ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const look = colours();

    if (depth() && snow.some((s) => s > 0.3)) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      let px = 0;
      let py = h - level[0];
      ctx.lineTo(px, py);
      for (let i = 1; i < snow.length; i++) {
        const x = i * COL;
        const y = h - level[i];
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
        px = x;
        py = y;
      }
      ctx.lineTo(w, py);
      ctx.lineTo(w, h);
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, h - depth(), 0, h);
      fill.addColorStop(0, look.light);
      fill.addColorStop(1, look.shade);
      ctx.fillStyle = fill;
      ctx.fill();
      grain ??= makeGrain();
      ctx.fillStyle = grain;
      ctx.fill();
      ctx.strokeStyle = look.edge;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Balls and lumps, on the layer above the page.
    topCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    topCtx.clearRect(0, 0, w, h);
    for (const b of balls) {
      const c = centre(b);
      drawBall(c.x, c.y, b, look);
      if(b.tiers?.length)drawSnowman(topCtx,b,c,gaze,drawBall,look);
    }
    for (const b of falling) drawBall(b.x, b.y, b, look);
    topCtx.fillStyle = look.light;
    for (const lump of lumps) {
      topCtx.beginPath();
      topCtx.arc(lump.x, lump.y, lump.r, 0, Math.PI * 2);
      topCtx.fill();
    }
  }

  function drawBall(x, y, b, look) {
    const { r, spin } = b;
    const fill = topCtx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
    fill.addColorStop(0, look.light);
    fill.addColorStop(0.6, look.light);
    fill.addColorStop(1, look.shade);
    topCtx.fillStyle = fill;
    topCtx.beginPath();
    topCtx.arc(x, y, r, 0, Math.PI * 2);
    topCtx.fill();
    topCtx.strokeStyle = look.edge;
    topCtx.lineWidth = 0.75;
    topCtx.stroke();
    if (r < 5) return;
    // Packed-snow creases that turn with the ball, so it reads as rolling.
    topCtx.lineCap = "round";
    topCtx.lineWidth = Math.max(1, r * 0.06);
    topCtx.strokeStyle = look.shade;
    for (const [angle, dist, length] of [[0, 0.68, 0.9], [2.3, 0.42, 1.1], [3.9, 0.72, 0.7], [5.2, 0.3, 0.8]]) {
      topCtx.beginPath();
      topCtx.arc(x, y, r * dist, spin + angle, spin + angle + length);
      topCtx.stroke();
    }
  }

  // ---- frames ----
  function wake() {
    if (!frame && canvas?.isConnected) frame = requestAnimationFrame(step);
  }

  function step(now) {
    frame = 0;
    if (!canvas?.isConnected) return;
    const seconds = Math.min(0.25, (now - (last || now)) / 1000);
    last = now;
    const speed = rate();
    let busy = false;

    let room = 0;
    for (let i = 0; i < snow.length; i++) {
      const most = cap(i);
      // Snow that is now over the limit (the bar moved, the window changed) sinks back down.
      if (snow[i] > most + 0.5) {
        snow[i] = Math.max(most, snow[i] - seconds * 300);
        busy = true;
      }
      room += Math.max(0, most - snow[i]);
    }
    if (speed > 0 && room > 0.5) {
      busy = true;
      let total = 0;
      for (let i = 0; i < snow.length; i++) total += cap(i);
      owed += seconds * speed * CLUMPS;
      // Deep snow takes longer: about FILL_TIME per 80 px.
      const fillTime = FILL_TIME * Math.max(1, depth() / 80);
      const area = ((total * COL) / fillTime / CLUMPS) * 1.6; // clumps landing on full spots are lost
      while (owed >= 1) {
        land(area);
        owed -= 1;
      }
    }
    if (stepBalls(seconds)) busy = true;
    if (settle(seconds)) busy = true;

    draw();
    if (busy) wake();
    else last = 0;
  }

  addEventListener(
    "pointermove",
    (event) => {
      if (!canvas?.isConnected || (event.pointerType === "touch" && event.pointerId !== touchId) || (!held && event.target.closest?.(".snow-settings"))) return;
      const r = canvas.getBoundingClientRect();
      const x = event.clientX - r.left;
      const y = event.clientY - r.top;
      safely(() => {
        gaze={x,y};
        if (held) drag(x, y, event.timeStamp);
        else if(rollLedge(x,y,lastPointer,event.timeStamp))lastPointer={x,y,time:event.timeStamp};
        else {
          const prev = lastPointer;
          const before = balls.length;
          if (!pointer(x, y, event.timeStamp) && prev && balls.length === before) plough(prev.x, x, y);
          if(((event.buttons&1)||event.pointerId===touchId) && balls.length>before && event.button!==2){
            const b=balls.at(-1)
            const pos=centre(b)
            Object.assign(b,{held:true,air:false,y:pos.y,grip:{x:x-pos.x,y:y-pos.y},moved:event.timeStamp})
            held=b
            top.setPointerCapture(event.pointerId)
          }
        }
        hover(x, y);
      });
    },
    { passive: true, capture: true },
  );

  // A drag beginning on the ground may continue straight into a lift.
  addEventListener("pointerdown", (event) => {
    if(!canvas?.isConnected || event.button!==0 || event.pointerType==="touch" ||
       event.target.closest("a,button,input,textarea,.snow-settings") || event.target===top) return;
    if(event.clientY<surface(event.clientX)-18) return;
    event.preventDefault();
    lastPointer={x:event.clientX,y:event.clientY,time:event.timeStamp}
    travel=0
  },true)
  // Keep live obstacle references when restoring a stack to its ledge.
  groundHistory.snapshot=()=>({snow:snow.slice(),balls:balls.filter(b=>!b.gone).map(b=>({...b,tiers:b.tiers?.slice()}))})
  groundHistory.restore=state=>{
    if(!canvas?.isConnected||state.snow.length!==snow.length)return
    held=null
    letGo()
    snow=state.snow
    balls=state.balls
    falling=[]
    lumps=[]
    for(const b of balls)if(b.held){b.held=false;b.air=true}
    draw()
    wake()
  }
  // Brushed fragments reach the same support as a rolling snowball.
  floorContact.land = (f) => {
    if (!depth() || f.vy <= 0 || f.y < surface(f.x)) return false;
    heap(column(f.x),f.mass*5,2);
    wake();
    return true;
  };
  addEventListener("scroll", () => {
    if (depth()) { clearAt = -1e9; wake(); }
  }, {passive:true});
  // ---- messages ----
  document.addEventListener("snowroll:to-page", (event) => {
    let message;
    try {
      message = JSON.parse(event.detail);
    } catch {
      return;
    }
    safely(() => {
      if (message.type === "tuning") {
        tuning = message.tuning ?? null;
        clearAt=-1e9;
        if(!depth())snow.fill(0);
        place();
        if (canvas?.isConnected) draw();
      } else if (canvas?.isConnected && (message.type === "fill" || message.type === "clear")) {
        for (let i = 0; i < snow.length; i++) snow[i] = message.type === "fill" ? cap(i) : 0;
        balls = [];
        held = null;
        falling = [];
        lumps = [];
        letGo();
        draw();
      }
    });
  });

  // hook.js reports Claude's snowballs that drop off the text bar: where along the bar (0..1) and
  // how wide. The floor takes it over as one of its own balls, falling from the edge of the bar,
  // so it lands, rolls and picks up floor snow. Past the ball limit it lands as a heap instead.
  document.addEventListener("snowroll:ball-fell", (event) => {
    if (!canvas?.isConnected) return;
    safely(() => {
      const { along, width } = JSON.parse(event.detail);
      const box = bar().getBoundingClientRect();
      const r = canvas.getBoundingClientRect();
      const x = box.left + clamp(along, -0.2, 1.2) * box.width - r.left;
      const area = Math.PI * (width / 2) ** 2;
      if (balls.length >= MAX_BALLS) {
        heap(column(x), area, Math.max(4, Math.round(width / COL)), 10);
      } else {
        const radius = radiusOf(area);
        const out = along < 0.5 ? -1 : 1;
        newBall({ x: x + out * radius, y: box.top - r.top - radius, area, vx: out * 90, air: true });
      }
      wake();
    });
  });

  // Claude adds and removes its snow as you move between pages and switch it on and off.
  setInterval(() => safely(place), 1000);
  addEventListener("resize", () => safely(() => canvas?.isConnected && (fit(), draw())));
})();
