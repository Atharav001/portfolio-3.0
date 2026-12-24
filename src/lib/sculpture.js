// A closed tube swept along a changing knot. Each pair of rows is a triangle strip.
const vertex = `#version 300 es
precision highp float;
uniform vec2 angle, scale;
uniform float time;
uniform vec3 weights;
out vec3 normal, position, tangent;
out vec2 uv;
out float visibility;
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
void main() {
  float t = tau*float(gl_VertexID/2)/384.;
  float a = tau*float(gl_InstanceID + gl_VertexID%2)/64.;
  vec3 center = spine(t);
  vec3 axis = normalize(spine(t+.001)-spine(t-.001));
  vec3 side = normalize(cross(axis,vec3(0,0,1)));
  vec3 up = cross(side,axis);
  float twist = t*3.+.45*sin(time*.8);
  float breath = .21+.025*cos(6.*t-time);
  float width = breath*(1.+.32*weights.z);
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
  vec3 n = radial;
  vec3 dir = axis;
  float roll = .48 + .13*sin(time*.43);
  pos.xy = rotate(roll)*pos.xy;
  n.xy = rotate(roll)*n.xy;
  dir.xy = rotate(roll)*dir.xy;
  pos.yz = rotate(angle.y)*pos.yz;
  n.yz = rotate(angle.y)*n.yz;
  dir.yz = rotate(angle.y)*dir.yz;
  pos.xz = rotate(angle.x)*pos.xz;
  n.xz = rotate(angle.x)*n.xz;
  dir.xz = rotate(angle.x)*dir.xz;
  position=pos;
  tangent=dir;
  normal=n;
  uv=vec2(t,a+twist);
  gl_Position=vec4(pos.xy*scale,-pos.z*.42,1.-pos.z*.09);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 normal, position, tangent;
in vec2 uv;
in float visibility;
uniform float time;
out vec4 pixel;
float band(float x, float width) { return exp(-x*x/(width*width)); }
void main() {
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

function programFor(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  return program;
}

export function mountSculpture(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) {
    canvas.style.background = 'center / contain no-repeat url(/sculpture.webp)';
    canvas.parentElement.disabled = true;
    return;
  }
  const program = programFor(gl);
  const uniform = name => gl.getUniformLocation(program, name);
  const angle = uniform('angle'), scale = uniform('scale'), time = uniform('time'), weights = uniform('weights');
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
      yaw += velocity*dt;
      velocity *= Math.exp(-dt*3);
    }
    leanX += (hoverX-leanX)*ease;
    leanY += (hoverY-leanY)*ease;
    for (let i=0; i<3; i++) mix[i] += (Number(shape===i)-mix[i])*ease;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(time,clock);
    gl.uniform3fv(weights,mix);
    gl.uniform2f(angle,yaw+leanX+.23*Math.sin(clock*.58),pitch+leanY+.17*Math.sin(clock*.7));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,770,64);
    if (!motion.matches) request();
  }
  const resize = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth*ratio);
    canvas.height = Math.round(canvas.clientHeight*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    const size = Math.min(canvas.width,canvas.height)*.81;
    gl.uniform2f(scale,size/canvas.width,size/canvas.height);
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
  button.addEventListener('pointerdown', e => {
    button.setPointerCapture(e.pointerId);
    drag = {x:e.clientX,y:e.clientY,at:e.timeStamp};
    moved = false;
    velocity = 0;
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
      const rect = canvas.getBoundingClientRect();
      hoverX = (.5-(e.clientX-rect.left)/rect.width)*.8;
      hoverY = ((e.clientY-rect.top)/rect.height-.5)*.8;
    }
    request();
  },options);
  button.addEventListener('lostpointercapture', () => { drag = null; },options);
  button.addEventListener('pointerleave', () => { hoverX = hoverY = 0; },options);
  button.addEventListener('click', e => {
    if (moved && e.detail) return;
    shape = (shape+1)%3;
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
    gl.deleteProgram(program);
  };
}
