/* Finishing pass: soft bloom, vignette and a little dither against banding. */
import { uT } from '../util.js';

export function createPost(R, S, cam) {
  const HF = { type: THREE.HalfFloatType }, rtA = new THREE.WebGLRenderTarget(4, 4, { ...HF, samples: 4 }), rtB = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: false }));
  const fs = new THREE.Scene(), fc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; fs.add(quad);
  const pass = (u, f) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + f });
  /* one direction of a blur; th > 0 keeps only the bright parts */
  const mB = pass({ t: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } }, `uniform sampler2D t;uniform vec2 d;uniform float th;vec3 g(vec2 p){vec3 c=clamp(texture2D(t,p).rgb,vec3(0.),vec3(4.));float l=max(c.r,max(c.g,c.b));return th>0.?c*smoothstep(th,th+.6,l):c;}
 void main(){vec3 c=g(u)*.227;c+=(g(u+d*1.385)+g(u-d*1.385))*.316;c+=(g(u+d*3.231)+g(u-d*3.231))*.0703;gl_FragColor=vec4(c,1.);}`);
  const mC = pass({ t: { value: rtA.texture }, p: { value: rtB[1].texture }, q: { value: rtB[3].texture }, uT }, `uniform sampler2D t,p,q;uniform float uT;float h(vec2 a){return fract(sin(dot(a,vec2(12.99,78.23)))*43758.5);}
 void main(){vec3 c=texture2D(t,u).rgb+texture2D(p,u).rgb*.28+texture2D(q,u).rgb*.42;float v=length((u-.5)*vec2(.95,1.05));c*=1.-.42*smoothstep(.32,.8,v);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/200.;}`);
  const draw = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(fs, fc); };
  const go = (src, dst, x, y, th) => { mB.uniforms.t.value = src.texture; mB.uniforms.d.value.set(x / dst.width, y / dst.height); mB.uniforms.th.value = th; draw(mB, dst); };

  return {
    paint() {
      R.setRenderTarget(rtA); R.render(S, cam);
      go(rtA, rtB[0], 1, 0, .95); go(rtB[0], rtB[1], 0, 1, 0); go(rtB[1], rtB[2], 1.6, 0, 0); go(rtB[2], rtB[3], 0, 1.6, 0); draw(mC, null);
    },
    /* W, Y: the drawing size in device pixels. The blur runs at a quarter and a tenth of it. */
    resize(W, Y) { rtA.setSize(W, Y); rtB.forEach((b, i) => { const q = i < 2 ? 4 : 10; b.setSize(Math.ceil(W / q), Math.ceil(Y / q)); }); }
  };
}
