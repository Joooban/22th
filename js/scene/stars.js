/* Stars: they drift and twinkle, each opened tulip adds one, and at the end they write the words. */
import { N, rnd, uT } from '../util.js';

/* where the star for tulip i settles, in sky units (-1..1 across, 0..1 up) */
export const wishAt = i => [((i * .618 + .13) % 1) * 1.76 - .88, .76 + ((i * .377 + .4) % 1) * .2];

export function createStars(S, SKY_TEXT) {
  const SN = 4600, sg = new THREE.BufferGeometry(), A = new Float32Array(SN * 3), B = new Float32Array(SN * 3), W = new Float32Array(SN), WI = new Float32Array(SN).fill(-1);
  let half = .2;

  const sm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT, uM: { value: 0 }, uN: { value: 0 }, uK: { value: 1 }, uH: { value: .2 }, uV: { value: new THREE.Vector2() }, uP: { value: 1 } },
    /* uM: 0 free sky, 1 words formed. uN: how many tulip stars are lit. uK: 1 keeps the sky quiet behind the title.
       uV: half the view size at the star plane. uP: pixel ratio. */
    vertexShader: `attribute vec3 aB;attribute float aW,aI;uniform float uT,uM,uP,uN,uK,uH;uniform vec2 uV;varying float vA,vS;
 void main(){bool txt=aB.z>.5,wish=aI>-.5;float dl=aB.z>1.5?.5+aW*.14:aW*.3,m=smoothstep(dl,dl+.36,uM);
 vec2 a0=position.xy;if(!wish)a0.x=mod(a0.x+uT*.0035+1.,2.)-1.;float w=min(uV.x*.86,uV.y*.56);
 float cy=uV.y*(uV.x<uV.y?.83:.94)-uH*w;vec2 a=a0*uV,b=txt?vec2(aB.x*w,cy+aB.y*w):a;vec2 p=mix(a,b,m);float k=sin(m*3.1416);p+=k*vec2(cos(aW*40.+m*7.),sin(aW*40.+m*7.))*uV.y*.2;
 float tw=.5+.5*sin(uT*(1.2+aW*2.6)+aW*90.);bool big=!wish&&aW>.988;
 float calm=1.-uK*smoothstep(.62,.7,a0.y)*.88;                                   /* quiet sky behind the title */
 float free=(wish?step(aI+.5,uN)*(.75+.25*tw):step(.9,aW)*(.25+.75*tw*tw))*calm;
 float swp=(aB.x+1.7)-mod(uT*.42,5.);                                            /* light passing along the words */
 float done=txt?.62+.28*tw+.8*exp(-swp*swp*22.):step(.9,aW)*tw*.5*(1.-smoothstep(cy-uH*w*1.25,cy-uH*w*1.05,p.y)*step(abs(p.x),w*1.1));
 vA=mix(free,done,m)+k*.3;vS=(wish||big)?1.-m:0.;
 float sz=mix(max(.5,1.4+(aW-.9)*14.),txt?1.25+aW*1.1:1.6,m)+k;sz=mix(sz,wish?15.+4.*tw:13.*(.6+.4*tw),vS);
 gl_PointSize=uP*sz;gl_Position=projectionMatrix*vec4(p,-40.,1.);}`,
    fragmentShader: `varying float vA,vS;void main(){vec2 q=gl_PointCoord-.5;float d=length(q),dot_=smoothstep(.5,.1,d);
 float fl=exp(-abs(q.x)*42.)*exp(-abs(q.y)*9.)+exp(-abs(q.y)*42.)*exp(-abs(q.x)*9.);fl=fl*smoothstep(.5,.2,d)+smoothstep(.12,.0,d);
 gl_FragColor=vec4(1.,.91,1.,clamp(vA,0.,1.4)*mix(dot_,fl,step(.5,vS)));}`
  });

  /* draw the words on a canvas and give each star a spot on a letter */
  function spell() {
    const c = document.createElement('canvas'), LH = 190; c.width = 900; c.height = LH * SKY_TEXT.length + 30;
    const x = c.getContext('2d', { willReadFrequently: true }), F = '"Gilda Display",Georgia,serif'; let fs = 175;
    x.font = fs + 'px ' + F; fs = Math.min(fs, fs * 870 / Math.max(...SKY_TEXT.map(t => x.measureText(t).width)));
    x.font = fs + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 2.5;
    const lh = fs * 1.12, top = c.height / 2 - lh * (SKY_TEXT.length - 1) / 2, mid = top + lh / 2;
    SKY_TEXT.forEach((t, i) => { x.fillText(t, 450, top + i * lh); x.strokeText(t, 450, top + i * lh); });
    half = (lh * SKY_TEXT.length / 2) / 450;
    const d = x.getImageData(0, 0, 900, c.height).data, pt = [];
    for (let y = 0; y < c.height; y++) for (let q = 0; q < 900; q++) if (d[(y * 900 + q) * 4 + 3] > 140) pt.push([q / 450 - 1, (c.height / 2 - y) / 450, y > mid && SKY_TEXT.length > 1 ? 2 : 1]);
    for (let i = 0; i < SN; i++) {
      A.set(i < N ? [...wishAt(i), 0] : [rnd(-1, 1), rnd(-.05, 1), 0], i * 3);
      const p = pt.length ? pt[Math.floor(rnd() * pt.length)] : [0, 0, 1];
      B.set(i < SN * .86 ? p : [A[i * 3], A[i * 3 + 1], 0], i * 3); W[i] = rnd(); WI[i] = i < N ? i : -1;
    }
    for (const k in sg.attributes) sg.attributes[k].needsUpdate = true;
    sm.uniforms.uH.value = half;
  }

  sg.setAttribute('position', new THREE.BufferAttribute(A, 3)); sg.setAttribute('aB', new THREE.BufferAttribute(B, 3)); sg.setAttribute('aW', new THREE.BufferAttribute(W, 1)); sg.setAttribute('aI', new THREE.BufferAttribute(WI, 1));
  spell(); document.fonts?.load('170px "Gilda Display"', SKY_TEXT.join('')).then(() => spell()).catch(() => {});
  const stars = new THREE.Points(sg, sm); stars.frustumCulled = false; S.add(stars);

  return {
    sm,
    /* the lowest point of the star words on screen, from -1 (bottom) to 1 (top) */
    wordsBottom() {
      const v = sm.uniforms.uV.value, h = sm.uniforms.uH.value, w = Math.min(v.x * .86, v.y * .56), cy = v.y * (v.x < v.y ? .83 : .94) - h * w;
      return (cy - h * w * 1.25) / v.y;
    }
  };
}
