import { gaugeHandoff, isIntroDone } from './intro';

// A closed tube swept along a changing knot. Each pair of rows is a triangle strip.
const shared = `#version 300 es
precision highp float;
uniform vec2 angle, scale;
uniform vec4 opening; // x/y offset, initial outer radius, unfolding progress
uniform vec3 pointer;
uniform vec2 sweep;

// Work in the sculpture's units so a stroke has the same reach on every screen.
vec3 liquid(vec3 p) {
  vec2 delta = pointer.xy/scale - p.xy/(1.-.09*p.z);
  vec2 direction = sweep / max(.001,length(sweep));
  float along = dot(delta,direction);
  float across2 = max(0.,dot(delta,delta)-along*along);
  float wake = exp(-3.4*along*along-23.*across2);
  float pull = pointer.z*exp(-9.*dot(delta,delta));
  p.xy += sweep*wake + delta*(.51*pull);
  p.z += .105*pull+.13*length(sweep)*wake;
  return p;
}
uniform float time;
uniform vec3 weights;
uniform float pulse;
const float tau = 6.2831853;
mat2 rotate(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
vec3 spine(float t) {
  vec2 r = vec2(cos(2.*t),sin(2.*t));
  vec2 s = vec2(cos(t),-sin(t));
  vec3 knot = vec3(.59*r+.32*s,.32*sin(3.*t));
  vec3 bloom = vec3((.62+.22*cos(5.*t))*s,.35*sin(5.*t));
  vec3 loop = vec3(.84*sin(t),.49*sin(2.*t),.42*cos(t));
  vec3 shape = weights.x*knot + weights.y*bloom + weights.z*loop;
  // The two turns coincide at first, then peel apart without changing topology.
  return mix(vec3(r*opening.z*(87.5/95.),0.),shape,opening.w);
}
vec3 orient(vec3 v) {
  v.xy = rotate(.48 + .13*sin(time*.43))*v.xy;
  v.yz = rotate(angle.y)*v.yz;
  v.xz = rotate(angle.x)*v.xz;
  return v;
}
float radius(float t) {
  float tube = (.20+.018*cos(6.*t-time))*(1.+.32*weights.z);
  return mix(opening.z*(7.5/95.),tube,smoothstep(0.,.85,opening.w));
}
`;

const vertex = shared + `
out vec3 normal, position;
out float visibility;
void main() {
  float t = tau*float(gl_VertexID/2)/384.;
  float a = tau*float(gl_InstanceID + gl_VertexID%2)/64.;
  vec3 center = spine(t);
  vec3 axis = normalize(spine(t+.001)-spine(t-.001));
  vec3 side = normalize(cross(axis,vec3(0,0,1)));
  vec3 up = cross(side,axis);
  float width = radius(t);
  vec3 radial = cos(a)*side + sin(a)*up;
  vec3 pos = center + width*radial;
  // Estimate how much of the sky the adjacent turns obscure.
  visibility = 1.;
  for (int i=0; i<24; i++) {
    vec3 offset = spine(tau*float(i)/24.)-pos;
    float distance2 = max(dot(offset,offset),.001);
    float facing = max(dot(radial,offset)*inversesqrt(distance2),0.);
    visibility = min(visibility,1.-.83*facing*(1.-smoothstep(.03,.75,distance2)));
  }
  vec3 rest = orient(pos);
  position = liquid(rest);
  vec3 tangent = orient(axis);
  normal = orient(radial);
  // Transform the local surface frame as well, so highlights follow the stretch.
  vec3 across = cross(normal,tangent);
  vec3 bent = liquid(rest+.003*tangent)-position;
  vec3 rim = liquid(rest+.003*across)-position;
  normal = normalize(cross(bent,rim));

  gl_Position=vec4(position.xy*scale,-position.z*.42,1.-position.z*.09);
  gl_Position.xy += opening.xy*(1.-opening.w)*gl_Position.w;
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 normal, position;
in float visibility;
uniform float time, pulse;
out vec4 pixel;
float band(float x, float width) { return exp(-x*x/(width*width)); }
void main() {
  // Break into flecks as the surrounding particles lift off the metal.
  if (pulse > .001) {
    float grain = fract(sin(dot(floor(gl_FragCoord.xy/2.),vec2(12.9898,78.233)))*43758.5453);
    if (grain < pulse*.98) discard;
  }
  vec3 n = normalize(normal);
  vec3 view = normalize(vec3(0,0,9)-position);
  vec3 r = reflect(-view,n);
  float edge = pow(1.-abs(dot(n,view)),2.);
  float horizon = r.y + .36*r.x + .16*sin(3.*r.z+position.x*2.+time*.3);
  // Broad reflected light with the same moving color phases as the currents.
  vec3 ice = vec3(.15,.49,.98);
  vec3 iris = vec3(.48,.30,.95);
  vec3 ember = vec3(1.,.31,.12);
  vec3 silver = vec3(.78,.88,1.);
  float phase = position.x*3.4-time*.64;
  vec3 wash = vec3(0.);
  for (int i=0; i<3; i++) {
    vec3 hue = i==0 ? ice : i==1 ? iris : ember;
    wash += hue*band(position.y-.32*sin(phase+float(i)*2.094),.23);
  }
  vec3 c = vec3(.045,.055,.12) + .17*wash;
  c += ice*band(horizon+.37,.37)*.74;
  c += iris*band(horizon-.30,.45)*.64;
  c += silver*band(horizon-.63,.26)*.86;
  c += ember*band(r.x+.66+.25*r.z,.29)*.72;
  c += ember*band(horizon+.98,.24)*.72;
  c = mix(c, .54*silver+.32*wash, .54*edge);
  c *= (.83+.21*position.z)*visibility;
  pixel=vec4(c,1.);
}`;

const currentVertex = shared + `
uniform float dpi, light, travel;
uniform highp int pass;
out vec4 tint;
float random(float x) {
  return fract(sin(x*13.43+9.3)*1758.67);
}
void main() {
  float i = float(gl_VertexID);
  bool dust = pass != 0;
  float strand = dust ? random(i)*3. : float(gl_InstanceID)/84.;
  float layer = floor(strand);
  float v = fract(strand)*2.-1.;
  float x = dust ? fract(random(i+782.)+time*.038)*2.-1. : i/200.-1.;
  float phase = 5.*x-time*.61+layer*2.094;
  float depth = cos(phase+v*1.3);
  float y = .42*sin(phase+.86*v)+.17*sin(8.*x-time*.68+layer+v*1.7)+v*.18;
  float distance = abs(x);
  float wave = exp(-40.*pow(abs(distance-travel),2.));
  y += .34*wave*sin(phase*1.7+v);
  // Each strand enters the knot in local space, winds around its axis,
  // then returns to the screen-wide current beyond the silhouette.
  float u = x/scale.x;
  float inside = (1.-smoothstep(.45,1.55,abs(u)))*(1.-smoothstep(.60,.99,distance));
  float winding = u*3.4+layer*2.094-time*.64+v*.44;
  float coilRadius = .32+.115*v+.08*weights.y;
  vec3 thread = vec3(u,coilRadius*sin(winding),1.65*coilRadius*cos(winding));
  thread.yz = rotate(angle.y)*thread.yz;
  thread.xz = rotate(.7*sin(angle.x))*thread.xz;
  y += .15*sin(angle.x)*sin(5.*u-time)*exp(-.8*abs(u));
  vec3 stream = vec3(u,y/scale.y,-.64+.22*depth);
  vec3 path = mix(stream,thread,inside);
  // Keep the outer ends pinned to the viewport during rotation.
  path.x = mix(u,path.x,.46*inside);
  if (dust) {
    float jitter = random(i+48.)-.5;
    path.y += jitter*jitter*jitter*2.7*(1.-.72*inside);
  }
  path = mix(liquid(path),path,smoothstep(.84,1.,distance));
  vec2 pos = path.xy*scale;
  float z = path.z;
  pos /= 1.-.09*z*inside;
  float alpha = mix(.105,.055,inside)+.038*pow(abs(v),9.);
  float glint = pow(.5+.5*cos(17.*x-4.*time+layer*2.+v),12.);
  alpha += .12*glint;
  vec3 color = layer<1. ? vec3(.13,.54,1.) : layer<2. ? vec3(.52,.28,1.) : vec3(1.,.29,.08);
  if (dust) {
    alpha = (.12+.45*random(i+11.))*(1.-.65*inside);
    gl_PointSize = dpi*(1.+1.3*random(i+61.));
  }
  if (pass==2) {
    // Orbit the same moving spine as the solid, with true front/back occlusion.
    float t = random(i+12.)*tau+time*.24;
    vec3 axis = normalize(spine(t+.001)-spine(t-.001));
    vec3 side = normalize(cross(axis,vec3(0,0,1)));
    float a = tau*random(i+54.)+time*.6;
    vec3 radial = cos(a)*side + sin(a)*cross(side,axis);
    float lift = .015+.16*pow(random(i+82.),4.);
    vec3 point = liquid(orient(spine(t)+(radius(t)+lift)*radial));
    pos = point.xy*scale/(1.-point.z*.09);
    z = point.z/(1.-point.z*.09);
    pos += pulse*(.55*pos+vec2(x*.48,v*.42));
    // Let the particles trace the silhouette instead of speckling the front.
    float halo = 1.-smoothstep(.02,.46,orient(radial).z);
    alpha = (.09+random(i+104.)*.19)*halo+pulse*.72;
    gl_PointSize = dpi*(1.+random(i+51.)*1.3+pulse);
    color = mix(color,vec3(.93,.94,1.),.42);
  }
  alpha *= smoothstep(.03,.8,opening.w)*(1.-smoothstep(.78,1.,abs(pos.y)));
  tint = vec4(mix(color,color*.57,light),alpha*(1.+light*.55+wave*.55));
  gl_Position = vec4(pos,-.42*z,1.);
}`;

const currentFragment = `#version 300 es
precision highp float;
in vec4 tint;
uniform highp int pass;
out vec4 pixel;
void main() {
  float mask = pass==0 ? 1. : 1.-smoothstep(.18,.5,length(gl_PointCoord-.5));
  pixel = vec4(tint.rgb,tint.a*mask);
}`;

function programFor(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  return program;
}

export function mountSculpture(canvas, combined) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  const program = gl && programFor(gl,vertex,fragment);
  if (!program) {
    canvas.style.background = 'center / contain no-repeat url(/sculpture.webp)';
    canvas.parentElement.disabled = true;
    return;
  }
  const current = combined ? programFor(gl,currentVertex,currentFragment) : null;
  gl.useProgram(program);
  const uniform = name => gl.getUniformLocation(program, name);
  const angle = uniform('angle'), scale = uniform('scale'), time = uniform('time'), weights = uniform('weights');
  const opening = uniform('opening');
  const pulse = uniform('pulse');
  const pointer = uniform('pointer');
  const sweep = uniform('sweep');
  const flow = {};
  if (current) {
    for (const name of ['opening','angle','time','scale','weights','pulse','pointer','sweep','travel','light','pass','dpi']) {
      flow[name] = gl.getUniformLocation(current,name);
    }
  }
  let scaleX = 1, scaleY = 1, dpi = 1;
  let elapsed = 2;
  let origin;
  function unfold(now) {
    if (!combined || motion.matches) return 1;
    if (!isIntroDone()) return 0;
    const dock = gaugeHandoff();
    if (!dock) return 1;
    const t = Math.max(0, Math.min(1, (now-dock.start-110)/1250));
    if (t < 1 && !origin) {
      const box = canvas.getBoundingClientRect();
      origin = [
        2*(dock.x-box.left)/box.width-1,
        1-2*(dock.y-box.top)/box.height,
        2*dock.radius/(box.height*scaleY),
      ];
    }
    return t*t*(3-2*t);
  }
  let attraction = 0, pressure = 0;
  let targetX = 0, targetY = 0, followX = 0, followY = 0;
  let stretchX = 0, stretchY = 0;
  function track(event) {
    if (!combined || motion.matches) return;
    const bounds = canvas.getBoundingClientRect();
    targetX = 2*(event.clientX-bounds.left)/bounds.width-1;
    targetY = 1-2*(event.clientY-bounds.top)/bounds.height;
    if (!pressure) {
      followX = targetX;
      followY = targetY;
    }
    pressure = drag ? 1.15 : 1;
  }
  const button = canvas.parentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mix = [1, 0, 0];
  let shape = 0, yaw = 0, pitch = 0, velocity = 0, clock = 0;
  let hoverX = 0, hoverY = 0, leanX = 0, leanY = 0;
  let drag = null, moved = false, frame = 0, last = 0, visible = false;
  function request() {
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    const dt = Math.min((now-last)/1000,.05);
    last = now;
    const ease = motion.matches ? 1 : 1-Math.exp(-dt*6);
    if (!motion.matches) {
      clock += dt;
      elapsed += dt;
      yaw += velocity*dt;
      velocity *= Math.exp(-dt*3);
    }
    leanX += (hoverX-leanX)*ease;
    leanY += (hoverY-leanY)*ease;
    const active = combined && !motion.matches ? pressure : 0;
    attraction += (active-attraction)*(1-Math.exp(-dt*15));
    // The slower follower holds the material back during a fast swipe.
    const dx = (targetX-followX)/scaleX;
    const dy = (targetY-followY)/scaleY;
    const gain = active ? .48/(.36+Math.hypot(dx,dy)) : 0;
    const response = 1-Math.exp(-dt*(active ? 32 : 15));
    stretchX += (dx*gain-stretchX)*response;
    stretchY += (dy*gain-stretchY)*response;
    const catchUp = 1-Math.exp(-dt*8);
    followX += (targetX-followX)*catchUp;
    followY += (targetY-followY)*catchUp;
    const focusX = targetX-stretchX*scaleX*.85;
    const focusY = targetY-stretchY*scaleY*.85;
    const morph = combined && elapsed<.18 && !motion.matches ? 0 : ease;
    for (let i=0; i<3; i++) mix[i] += (Number(shape===i)-mix[i])*morph;
    const burst = combined && !motion.matches && elapsed < .93
      ? Math.sin(Math.PI*elapsed/.93)**2 : 0;
    const progress = unfold(now);
    const spin = yaw+leanX+.23*Math.sin(clock*.58);
    const tilt = pitch+leanY+.17*Math.sin(clock*.7);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(time,clock);
    gl.uniform3fv(weights,mix);
    gl.uniform4f(opening,origin?.[0] ?? 0,origin?.[1] ?? 0,origin?.[2] ?? 1,progress);
    gl.uniform3f(pointer,focusX,focusY,attraction*progress);
    gl.uniform2f(sweep,stretchX*progress,stretchY*progress);
    gl.uniform1f(pulse,burst);
    gl.uniform2f(angle,spin*progress,tilt*progress);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,770,64);
    if (current && progress > 0) {
      const light = document.documentElement.classList.contains('light-theme');
      gl.useProgram(current);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.blendFuncSeparate(gl.SRC_ALPHA,light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform4f(flow.opening,0,0,origin?.[2] ?? 1,progress);
      gl.uniform1f(flow.time,clock);
      gl.uniform1f(flow.light,Number(light));
      gl.uniform1f(flow.dpi,dpi);
      gl.uniform1f(flow.pulse,burst);
      gl.uniform1f(flow.travel,motion.matches ? 2 : elapsed*1.5);
      gl.uniform2f(flow.angle,spin*progress,tilt*progress);
      gl.uniform2f(flow.scale,scaleX,scaleY);
      gl.uniform3fv(flow.weights,mix);
      gl.uniform3f(flow.pointer,focusX,focusY,attraction*progress);
      gl.uniform2f(flow.sweep,stretchX*progress,stretchY*progress);
      gl.uniform1i(flow.pass,0);
      gl.drawArraysInstanced(gl.LINE_STRIP,0,401,252);
      gl.uniform1i(flow.pass,1);
      gl.drawArrays(gl.POINTS,0,8000);
      gl.uniform1i(flow.pass,2);
      gl.drawArrays(gl.POINTS,0,10000);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.useProgram(program);
    }
    if (!motion.matches) request();
  }
  const resize = new ResizeObserver(() => {
    dpi = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth*dpi);
    canvas.height = Math.round(canvas.clientHeight*dpi);
    gl.viewport(0,0,canvas.width,canvas.height);
    const size = Math.min(canvas.width,canvas.height)*(combined ? .85 : .81);
    scaleX = size/canvas.width;
    scaleY = size/canvas.height;
    gl.uniform2f(scale,scaleX,scaleY);
    request();
  });
  resize.observe(canvas);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) request();
    else { cancelAnimationFrame(frame); frame = 0; }
  });
  observer.observe(canvas);
  const controller = new AbortController();
  const options = {signal:controller.signal};
  motion.addEventListener('change',request,options);
  const theme = new MutationObserver(request);
  theme.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  button.addEventListener('pointerdown', e => {
    button.setPointerCapture(e.pointerId);
    drag = {x:e.clientX,y:e.clientY,at:e.timeStamp};
    moved = false;
    velocity = 0;
    track(e);
  },options);
  button.addEventListener('pointermove', e => {
    track(e);
    if (drag) {
      const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
      if (!moved && Math.hypot(dx,dy)<4) return;
      moved = true;
      yaw -= dx*.012;
      pitch += dy*.012;
      velocity = Math.max(-5,Math.min(5,-12*dx/Math.max(8,e.timeStamp-drag.at)));
      drag = {x:e.clientX,y:e.clientY,at:e.timeStamp};
    } else if (!motion.matches) {
      const rect = canvas.getBoundingClientRect();
      hoverX = (.5-(e.clientX-rect.left)/rect.width)*.8;
      hoverY = ((e.clientY-rect.top)/rect.height-.5)*.8;
    }
    request();
  },options);
  button.addEventListener('lostpointercapture', e => {
    drag = null;
    pressure = e.pointerType === 'mouse' && button.matches(':hover') ? 1 : 0;
  },options);
  button.addEventListener('pointerleave', () => { pressure = hoverX = hoverY = 0; },options);
  button.addEventListener('click', e => {
    if (moved && e.detail) return;
    shape = (shape+1)%3;
    elapsed = 0;
    request();
  },options);
  button.addEventListener('keydown', e => {
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    yaw += .3*((e.key==='ArrowLeft')-(e.key==='ArrowRight'));
    pitch += .3*((e.key==='ArrowDown')-(e.key==='ArrowUp'));
    request();
  },options);
  return () => {
    controller.abort();
    observer.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    theme.disconnect();
    if (current) gl.deleteProgram(current);
    gl.deleteProgram(program);
  };
}
