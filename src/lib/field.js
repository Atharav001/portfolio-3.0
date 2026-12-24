// Strands and particles share a surface, so the result assembles out of the waves.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec2 target;
uniform float clock, progress, dpi, light, aspect, burst;
uniform vec3 pointer;
uniform bool particles;
out vec4 tint;

float random(float i) { return fract(sin(i*13.43+9.3)*1758.67); }
void main() {
  float i = float(gl_VertexID);
  float id = particles ? random(i)*3. : float(gl_InstanceID)/110.;
  float layer = floor(id);
  float v = fract(id)*2.-1.;
  float x = particles ? random(i+782.)*2.-1. : i/200.-1.;
  float t = clock*.53;
  float phase = x*5.1 + t + layer*2.094;
  float z = cos(phase+v*1.3);
  float y = .41*sin(phase+v*.92) + .16*sin(x*8.1-t*1.2+layer+v*1.7);
  y += v*.17 + .085*sin(x*13.+v*3.+t*2.);
  // Perspective and parallax separate the folds as the visitor moves.
  float depth = .5+.5*z;
  y = y*(.77+.24*depth) + pointer.z*pointer.y*(depth-.5)*.21;
  x += (1.-x*x)*(depth-.5)*.18*(1.+pointer.z*pointer.x);
  vec2 pos = vec2(x,y);
  vec2 delta = pointer.xy-pos;
  float d = length(delta*vec2(min(2.4,aspect),1.));
  float magnet = pointer.z*exp(-3.8*d*d);
  pos += magnet*(delta*.92+vec2(-delta.y,delta.x)*.57);
  pos.y += pointer.z*.078*sin(15.*d-clock*5.)*exp(-d*2.);
  float gather = smoothstep(0.,1.,progress);
  float fade = 1.;
  if (particles) {
    float jitter = random(i+48.)-.5;
    pos.y += jitter*jitter*jitter*3.;
    pos = mix(pos,target,gather);
    pos.y += sin(gather*3.14159)*.3*sin(7.*x+v);
    pos.x += burst*.22*sin(v*5.+clock);
    gl_PointSize = dpi*mix(.9+random(i+61.)*1.6,2.3,gather);
  } else {
    float edge = smoothstep(.23,.94,abs(x));
    pos.y = mix(pos.y, .21+pos.y*.81+sign(x)*.2*sin(x*6.-t),gather);
    fade = mix(1.,edge*.65,gather);
    pos.y += burst*.22*sin(8.*x-t*3.);
  }
  gl_Position=vec4(pos,0.,1.);
  vec3 ice = vec3(.16,.55,1.);
  vec3 violet = vec3(.49,.26,1.);
  vec3 ember = vec3(1.,.28,.09);
  vec3 color = layer<1. ? ice : layer<2. ? violet : ember;
  float shine = pow(.5+.5*cos(phase+v*3.6),6.);
  color = mix(color,vec3(.98,.92,1.),shine*.65);
  float alpha = .115+.09*shine+.09*pow(abs(v),9.);
  if (particles) {
    color = mix(color,mix(ice,ember,smoothstep(-.45,.45,target.x)),gather);
    alpha = mix(.13+.35*random(i+11.),.97,gather);
  }
  alpha *= mix(1.,1.65,light);
  alpha *= 1.-smoothstep(.68,.94,abs(pos.y));
  tint = vec4(mix(color,color*.63,light),alpha*fade);
}`;

const fragment = `#version 300 es
precision highp float;
in vec4 tint;
uniform bool particles;
out vec4 pixel;
void main() {
  float mask = particles ? 1.-smoothstep(.24,.5,length(gl_PointCoord-.5)) : 1.;
  pixel=vec4(tint.rgb,tint.a*mask);
}`;

const COUNT = 12000;

// Sample filled glyphs once per result. Keep the same particle ordering between results.
function glyph(value) {
  const mask = document.createElement('canvas');
  mask.width = 640;
  mask.height = 180;
  const ctx = mask.getContext('2d');
  ctx.font = 'bold 190px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(value,320,158);
  const pixels = ctx.getImageData(0,0,640,180).data;
  const filled = [];
  for (let i=0; i<pixels.length; i+=4) {
    if (pixels[i+3]>128) filled.push(i/4);
  }
  const points = new Float32Array(COUNT*2);
  for (let i=0; i<COUNT; i++) {
    const p = filled[Math.floor(i*filled.length/COUNT)];
    points[i*2] = p%640-320;
    points[i*2+1] = 90-Math.floor(p/640);
  }
  return points;
}

export function mountField(canvas) {
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true});
  const host = canvas.closest('.signal-field');
  if (!gl) {
    host.classList.add('static');
    return;
  }
  const program = gl.createProgram();
  for (const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    host.classList.add('static');
    return;
  }
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  const locations = {};
  for (const key of ['pointer','clock','light','dpi','particles','aspect','progress','burst']) {
    locations[key] = gl.getUniformLocation(program,key);
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = [0,0,0], actual = [0,0,0];
  let frame = 0, visible = false, last = 0, time = 0;
  let points, progress = 0, desired = 0, burst = 0;

  function upload() {
    const data = new Float32Array(COUNT*2);
    if (points) {
      const scale = Math.min(canvas.height*.0032,canvas.width*.00295);
      for (let i=0; i<data.length; i+=2) {
        data[i] = points[i]*scale/canvas.width;
        data[i+1] = points[i+1]*scale/canvas.height+.28;
      }
    }
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
  }
  function request() {
    if (!frame && visible) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    const dt = Math.min(.05,(now-last)/1000);
    last = now;
    if (!reduced.matches) time += dt;
    const step = reduced.matches ? 1 : 1-Math.exp(-dt*4.5);
    progress += (desired-progress)*step;
    burst *= 1-step;
    for (let i=0; i<3; i++) actual[i] += (mouse[i]-actual[i])*Math.min(1,dt*12);
    const light = document.documentElement.classList.contains('light-theme');
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendFuncSeparate(gl.SRC_ALPHA,light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(locations.clock,time);
    gl.uniform1f(locations.light,Number(light));
    gl.uniform1f(locations.progress,progress);
    gl.uniform1f(locations.burst,burst);
    gl.uniform3fv(locations.pointer,actual);
    gl.uniform1i(locations.particles,0);
    gl.disableVertexAttribArray(0);
    gl.drawArraysInstanced(gl.LINE_STRIP,0,401,330);
    gl.uniform1i(locations.particles,1);
    gl.enableVertexAttribArray(0);
    gl.drawArrays(gl.POINTS,0,COUNT);
    if (!reduced.matches) request();
  }
  const size = new ResizeObserver(() => {
    const dpi = Math.min(devicePixelRatio,2);
    canvas.width = Math.max(1,Math.round(canvas.clientWidth*dpi));
    canvas.height = Math.max(1,Math.round(canvas.clientHeight*dpi));
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform1f(locations.dpi,dpi);
    gl.uniform1f(locations.aspect,canvas.width/canvas.height);
    upload();
    request();
  });
  size.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) request();
    else { cancelAnimationFrame(frame); frame=0; }
  });
  visibility.observe(canvas);
  const theme = new MutationObserver(request);
  theme.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  const events = new AbortController();
  const options = {signal:events.signal};
  reduced.addEventListener('change',request,options);
  const hero = host.closest('.hero');
  function attract(e) {
    if (!visible || reduced.matches) return;
    const rect = canvas.getBoundingClientRect();
    mouse[0] = (e.clientX-rect.left)*2/rect.width-1;
    mouse[1] = 1-(e.clientY-rect.top)*2/rect.height;
    mouse[2] = e.buttons ? 1.6 : 1;
  }
  hero.addEventListener('pointermove',attract,options);
  hero.addEventListener('pointerdown',attract,options);
  hero.addEventListener('pointerleave',()=>{ mouse[2]=0; },options);
  hero.addEventListener('pointerup',()=>{ mouse[2]=0; },options);
  return {
    show(value) {
      desired = value ? 1 : 0;
      if (value) {
        points = glyph(value);
        upload();
        if (progress>.5) progress=.25;
        burst=1;
      }
      request();
    },
    dispose() {
      events.abort();
      cancelAnimationFrame(frame);
      size.disconnect();
      visibility.disconnect();
      theme.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
