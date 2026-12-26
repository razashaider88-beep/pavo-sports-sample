// Live 3D jersey. Model: "t-shirt-configurator" from pmndrs/examples (MIT licence).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MODEL = 'https://cdn.jsdelivr.net/gh/pmndrs/examples@8cbb7f6d04bdd844221af4ebef55b75ccb8b6184/examples/t-shirt-configurator/src/shirt_baked_collapsed.glb';
export const PATTERNS = ['Solid', 'Sash', 'Hoops', 'Stripes', 'Fade', 'Chevron'];

// Name, number and badge are drawn on one sheet: left half is the front, right half the back.
function sheet() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  const face = (px, w = 900) => `${w} ${px}px "Mona Sans","Arial Black",sans-serif`;
  const fit = (s, px, max, y, cx) => { x.font = face(px); const w = x.measureText(s).width; if (w > max) x.font = face(px * max / w); x.fillText(s, cx, y); };
  const draw = (name, number) => {
    x.clearRect(0, 0, 2048, 1024); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fontStretch = 'expanded';
    fit('PAVO', 104, 330, 468, 512); if (number) fit(number, 92, 110, 306, 416);
    x.lineWidth = 6; x.beginPath(); x.arc(612, 276, 42, 0, 7); x.stroke(); x.font = face(19, 700); x.fillText('Your', 612, 272); x.fillText('badge', 612, 292);
    if (name) fit(name.toUpperCase(), 78, 380, 262, 1536);
    if (number) { x.fontStretch = 'normal'; fit(number, 400, 390, 610, 1536); }
    t.needsUpdate = true;
  };
  return { t, draw };
}

export async function makeKit(canvas, first) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20);
  const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .42;
  const key = new THREE.DirectionalLight('#fff6ee', 2.6); key.position.set(-2.2, 2.4, 2.6);
  const rim = new THREE.DirectionalLight('#ffffff', 2.2); rim.position.set(2.8, 1.2, -2.2);
  const fill = new THREE.DirectionalLight('#eaf0ff', .5); fill.position.set(2.5, 0, 2.5);
  scene.add(key, rim, fill);

  const ink = sheet();
  const u = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uSheet: { value: ink.t }, uPat: { value: 0 }, uWas: { value: 0 }, uMix: { value: 1 }, uMin: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector3() } };
  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/'));
  const { scene: g } = await loader.loadAsync(MODEL);
  let mesh; g.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const geo = mesh.geometry; geo.computeBoundingBox(); const b = geo.boundingBox;
  u.uMin.value.copy(b.min); b.getSize(u.uSize.value);
  const mat = mesh.material; mat.roughness = .72; mat.metalness = 0; mat.side = THREE.DoubleSide;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vN0=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP;varying vec3 vN0;uniform vec3 uA,uB,uC,uMin,uSize;uniform sampler2D uSheet;uniform float uPat,uWas,uMix;
float edge(float d,float w){return smoothstep(-w,w,d);}
float cut(float k,vec3 q){float w=fwidth(q.y)*1.2+.0008,v=fwidth(q.x)*1.2+.0008;
 if(k<.5)return 0.;
 if(k<1.5){float d=q.y-.56-(q.x-.5)*.95;return edge(.085-abs(d),w*1.4);}
 if(k<2.5){float r=abs(fract(q.y*4.5+.12)-.5);return edge(r-.25,w*4.5);}
 if(k<3.5){float r=abs(fract((q.x-.5)*7.+.5)-.5);return edge(r-.27,v*7.);}
 if(k<4.5)return smoothstep(.62,.02,q.y+.06*sin(q.x*9.));
 return edge(abs(q.x-.5)*.80-(q.y-.6)*.62-.352,w*1.2);}`)
    .replace('#include <map_fragment>', `
vec3 q=(vP-uMin)/uSize;
float m=mix(cut(uWas,q),cut(uPat,q),smoothstep(0.,1.,uMix));
// plain side panels, collar and cuffs, as on a sewn jersey
vec3 d3=q-.5;float low=1.-edge(q.y-.70,.004);
float side=(1.-edge(abs(d3.z+.02)-.115,.006))*low*(1.-edge(abs(d3.x)-.305,.004));
float neck=(1.-edge(length(vec2(d3.x/.165,(d3.z+.03)/.36))-1.,.02))*edge(q.y-.86,.004);
float arm=abs(d3.x)*.80-(q.y-.6)*.62;float cuff=edge(arm-.352,.0025)*step(.5,q.y)*step(.36,abs(d3.x));
m=mix(m,0.,side);
vec3 dye=mix(uA,uB,m);dye=mix(dye,uB,max(neck,cuff));
vec4 baked=vec4(1.);
#ifdef USE_MAP
baked=texture2D(map,vMapUv);
#endif
// lettering, projected flat on to front and back
float fr=step(0.,vP.z);vec2 f=vec2(q.x-.5,q.y);f.x*=uSize.x/uSize.y;
vec2 s2=fr>.5?vec2((f.x+.5)*.5,f.y):vec2((-f.x+.5)*.5+.5,f.y);
float ink=texture2D(uSheet,s2).a*edge(abs(vN0.z)-.15,.05);
dye=mix(dye,uC,ink);
// eyelet mesh, only visible close up
vec2 kn=vP.xy*vec2(330.,400.);kn.x+=.5*mod(floor(kn.y),2.);float px=max(fwidth(vP.x)*330.,fwidth(vP.y)*400.);
vec2 cell=fract(kn)-.5;float r0=length(cell*vec2(1.,1.25));
float hole=1.-smoothstep(.17,.30,r0),lip=smoothstep(.26,.36,r0)*(1.-smoothstep(.36,.52,r0))*step(cell.y,.0);
float rib=.5+.5*sin(vP.x*330.*6.2832*2.);
dye*=mix(1.,(1.-.62*hole+.10*lip)*(.93+.07*rib),clamp(1.25-px*3.2,0.,1.));
diffuseColor.rgb=dye*baked.rgb;`);
  };
  mat.needsUpdate = true;
  const bump = mat.normalScale.x || 1;
  const pivot = new THREE.Group(), mid = b.getCenter(new THREE.Vector3());
  mesh.position.copy(mid).negate(); mesh.rotation.set(0, 0, 0); mesh.scale.setScalar(1);
  pivot.add(mesh); pivot.scale.setScalar(1 / u.uSize.value.y); scene.add(pivot);

  const goal = { a: new THREE.Color(first.a), b: new THREE.Color(first.b), c: new THREE.Color(first.c) };
  u.uA.value.copy(goal.a); u.uB.value.copy(goal.b); u.uC.value.copy(goal.c); u.uPat.value = u.uWas.value = first.pattern;
  await document.fonts.load('900 100px "Mona Sans"').catch(() => {});
  ink.draw(first.name, first.number);
  const info = { verts: geo.attributes.position.count, size: u.uSize.value.toArray(), map: !!mat.map };

  return {
    info, pivot, cam,
    set(k) {
      goal.a.set(k.a); goal.b.set(k.b); goal.c.set(k.c); ink.draw(k.name, k.number);
      if (k.pattern !== u.uPat.value) { u.uWas.value = u.uPat.value; u.uPat.value = k.pattern; u.uMix.value = 0; }
    },
    size(w, h, dpr) { gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    // pose: x,y in screen fractions from centre, h = jersey height as a fraction of the screen, turn/tilt in radians
    draw(p, dt) {
      const e = 1 - Math.exp(-dt * 7);
      u.uA.value.lerp(goal.a, e); u.uB.value.lerp(goal.b, e); u.uC.value.lerp(goal.c, e); u.uMix.value = Math.min(1, u.uMix.value + dt * 2.2);
      const see = 1 / p.h, dist = see / (2 * Math.tan(cam.fov * Math.PI / 360));
      cam.position.set(-p.x * see * cam.aspect, p.y * see, dist); cam.rotation.set(0, 0, 0);
      pivot.rotation.set(p.tilt || 0, p.turn, 0);
      mat.normalScale.setScalar(bump * Math.max(.12, Math.min(.6, .75 / p.h))); gl.render(scene, cam);
    },
    // small transparent picture of the current kit, front view
    photo() {
      const w = gl.domElement.width, h = gl.domElement.height, asp = cam.aspect;
      u.uA.value.copy(goal.a); u.uB.value.copy(goal.b); u.uC.value.copy(goal.c); u.uMix.value = 1;
      const d = gl.getPixelRatio(); gl.setPixelRatio(1); gl.setSize(450, 510, false); cam.aspect = 450 / 510; cam.updateProjectionMatrix();
      cam.position.set(0, 0, 1.06 / (2 * Math.tan(cam.fov * Math.PI / 360))); pivot.rotation.set(0, -.3, 0); gl.render(scene, cam);
      const url = gl.domElement.toDataURL('image/png');
      gl.setPixelRatio(d); gl.setSize(w / d, h / d, false); cam.aspect = asp; cam.updateProjectionMatrix(); return url;
    },
  };
}
