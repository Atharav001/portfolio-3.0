// A closed tube swept along a changing knot. Each pair of rows is a triangle strip.
const shared = `#version 300 es
precision highp float;
uniform vec2 angle, scale;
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
  return weights.x*knot + weights.y*bloom + weights.z*loop;
}
vec3 orient(vec3 v) {
  v.xy = rotate(.48 + .13*sin(time*.43))*v.xy;
  v.yz = rotate(angle.y)*v.yz;
  v.xz = rotate(angle.x)*v.xz;
  return v;
}
float radius(float t) {
  return (.21+.025*cos(6.*t-time))*(1.+.32*weights.z);
}
`;

const vertex = shared + `
out vec3 normal, position, tangent;
out vec2 uv;
out float visibility;
void main() {
  float t = tau*float(gl_VertexID/2)/384.;
  float a = tau*float(gl_InstanceID + gl_VertexID%2)/64.;
  vec3 center = spine(t);
  vec3 axis = normalize(spine(t+.001)-spine(t-.001));
  vec3 side = normalize(cross(axis,vec3(0,0,1)));
  vec3 up = cross(side,axis);
  float twist = t*3.+.45*sin(time*.8);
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
  position = orient(pos);
  tangent = orient(axis);
  normal = orient(radial);
  uv=vec2(t,a+twist);
  gl_Position=vec4(position.xy*scale,-position.z*.42,1.-position.z*.09);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 normal, position, tangent;
in vec2 uv;
in float visibility;
uniform float time, pulse;
out vec4 pixel;
float band(float x, float width) { return exp(-x*x/(width*width)); }
void main() {
  // Break into flecks as the surrounding particles lift off the metal.
  if (pulse > 0.) {
    float grain = fract(sin(dot(floor(gl_FragCoord.xy/2.),vec2(12.9898,78.233)))*43758.5453);
    if (grain < pulse*.98) discard;
  }
  vec3 n = normalize(normal);
  vec3 view = normalize(vec3(0,0,9)-position);
  float phase = 118.*uv.x + 3.*sin(uv.y);
  float ribs = cos(phase)*(1.-smoothstep(1.5,4.,fwidth(phase)));
  n = normalize(n + .009*ribs*tangent);
  vec3 r = reflect(-view,n);
  float edge = pow(1.-abs(dot(n,view)),2.);
  float horizon = r.y + .36*r.x + .16*sin(3.*r.z+position.x*2.+time*.3);
  vec3 base = vec3(.045,.054,.11);
  vec3 silver = vec3(.82,.89,1.);
  vec3 blue = vec3(.09,.24,.98);
  vec3 fire = vec3(1.,.29,.085);
  vec3 c = base + silver*.15*(.5+.5*r.y);
  c += blue*band(horizon+.32,.38);
  c += vec3(.43,.36,.82)*band(horizon-.39,.28);
  c += silver*band(horizon-.6,.13);
  c += silver*.69*band(horizon+.51,.048);
  c += silver*.68*band(horizon-.16,.035);
  c += fire*band(r.x+.66+.25*r.z,.15);
  c += fire*.95*band(horizon+.94,.14);
  c = mix(c, silver, .65*edge);
  c *= (.79+.23*position.z)*(.98+.02*ribs)*visibility;
  pixel=vec4(c,1.);
}`;

const currentVertex = shared + `
uniform vec3 pointer;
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
  float phase = 5.*x+time*.51+layer*2.094;
  float depth = cos(phase+v*1.3);
  float y = .42*sin(phase+.86*v)+.17*sin(8.*x-time*.68+layer+v*1.7)+v*.18;
  float distance = abs(x);
  float wave = exp(-40.*pow(abs(distance-travel),2.));
  y += .34*wave*sin(phase*1.7+v);
  y *= .36+.64*smoothstep(.0,.72,distance);
  vec2 pos = vec2(x,y);
  vec2 delta = pointer.xy-pos;
  float pull = pointer.z*exp(-4.*dot(delta*vec2(scale.y/scale.x,1.),delta*vec2(scale.y/scale.x,1.)));
  pos += pull*(delta*.93+vec2(-delta.y*.24,delta.x*.7));
  pos.y += .05*depth*pointer.y*pointer.z;
  float z = -.64+.22*depth;
  float alpha = (.082+.09*pow(abs(v),6.))*(.45+.55*smoothstep(.0,.48,distance));
  vec3 color = layer<1. ? vec3(.13,.54,1.) : layer<2. ? vec3(.52,.28,1.) : vec3(1.,.29,.08);
  if (dust) {
    float jitter = random(i+48.)-.5;
    pos.y += jitter*jitter*jitter*3.;
    alpha = .12+.45*random(i+11.);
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
    vec3 point = orient(spine(t)+(radius(t)+lift)*radial);
    pos = point.xy*scale/(1.-point.z*.09);
    z = point.z;
    pos += pulse*(.55*pos+vec2(x*.48,v*.42));
    alpha = .14+random(i+104.)*.28+pulse*.55;
    gl_PointSize = dpi*(1.+random(i+51.)*1.3+pulse);
    color = mix(color,vec3(.93,.94,1.),.42);
  }
  alpha *= 1.-smoothstep(.78,1.,abs(pos.y));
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
  const pulse = uniform('pulse');
  const flow = {};
  if (current) {
    for (const name of ['angle','time','scale','weights','pulse','pointer','travel','light','pass','dpi']) {
      flow[name] = gl.getUniformLocation(current,name);
    }
  }
  let scaleX, scaleY, dpi;
  let elapsed = 2;
  let attraction = 0, pressure = 0;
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
    attraction += (pressure-attraction)*ease;
    const morph = combined && elapsed<.18 && !motion.matches ? 0 : ease;
    for (let i=0; i<3; i++) mix[i] += (Number(shape===i)-mix[i])*morph;
    const burst = combined && !motion.matches ? Math.sin(Math.PI*Math.min(1,elapsed/.93))**2 : 0;
    const spin = yaw+leanX+.23*Math.sin(clock*.58);
    const tilt = pitch+leanY+.17*Math.sin(clock*.7);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(time,clock);
    gl.uniform3fv(weights,mix);
    gl.uniform1f(pulse,burst);
    gl.uniform2f(angle,spin,tilt);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,770,64);
    if (current) {
      const light = document.documentElement.classList.contains('light-theme');
      gl.useProgram(current);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.blendFuncSeparate(gl.SRC_ALPHA,light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(flow.time,clock);
      gl.uniform1f(flow.light,Number(light));
      gl.uniform1f(flow.dpi,dpi);
      gl.uniform1f(flow.pulse,burst);
      gl.uniform1f(flow.travel,motion.matches ? 2 : elapsed*1.5);
      gl.uniform2f(flow.angle,spin,tilt);
      gl.uniform2f(flow.scale,scaleX,scaleY);
      gl.uniform3fv(flow.weights,mix);
      gl.uniform3f(flow.pointer,-leanX*2.5,-leanY*2.5,attraction);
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
    pressure = 1.3;
  },options);
  button.addEventListener('pointermove', e => {
    if (drag) {
      const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
      if (!moved && Math.hypot(dx,dy)<4) return;
      moved = true;
      yaw -= dx*.012;
      pitch += dy*.012;
      velocity = Math.max(-5,Math.min(5,-12*dx/Math.max(8,e.timeStamp-drag.at)));
      drag = {x:e.clientX,y:e.clientY,at:e.timeStamp};
    } else if (!motion.matches) {
      pressure = 1;
      const rect = canvas.getBoundingClientRect();
      hoverX = (.5-(e.clientX-rect.left)/rect.width)*.8;
      hoverY = ((e.clientY-rect.top)/rect.height-.5)*.8;
    }
    request();
  },options);
  button.addEventListener('lostpointercapture', () => { drag = null; },options);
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
