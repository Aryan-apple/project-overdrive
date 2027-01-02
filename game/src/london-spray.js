// London road spray v012: tyre mist behind the player car on wet streets.
// One instanced billboard mesh, 96 quads, additive with alpha tags preserved
// (same trick as Rainfall), drawn only on the main camera layer (2) so the
// mirror, probe and shadow passes never pay for it.
// Wiring (main.js, London only, after Renderer.prepare):
//   import {LondonSpray} from './london-spray.js'
//   this.spray=new LondonSpray(game.scene,game.u)
//   const draw=game.draw.bind(game)
//   game.draw=(s,time,orbit,still)=>{this.spray.update(s,game.camera,game.car,game.u);return draw(s,time,orbit,still)}
import * as T from 'three'
import {quad} from './weather.js'

const U = v => ({ value: v })
const clamp01 = v => Math.max(0, Math.min(1, v))

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const vertex = /*glsl*/`
  attribute vec4 seed;
  uniform float clock,spraySpeed;
  uniform vec3 playerPos,playerDir;
  varying vec2 vUv;
  varying float vFade;
  void main(){
    float t=fract(clock*(.62+.5*seed.w)+seed.z*7.31);
    vec3 fwd=normalize(vec3(playerDir.x,0.,playerDir.z)+vec3(1.e-5,0.,0.));
    vec3 right=vec3(-fwd.z,0.,fwd.x);
    float speedK=clamp(spraySpeed,0.,1.);
    float back=t*(1.0+4.8*speedK)*(.65+.55*seed.y);
    float lat=(seed.x-.5)*(1.5+1.35*t)+(.35+.55*seed.y)*t*t*(seed.w-.5)*2.4;
    float lift=.07+t*t*(.34+.58*seed.y);
    vec3 center=playerPos-fwd*(1.6+back)+right*lat+vec3(0.,lift,0.);
    vec3 toEye=normalize(cameraPosition-center);
    vec3 side=normalize(cross(vec3(0.,1.,0.),toEye));
    vec3 up=cross(toEye,side);
    float size=(.18+.34*seed.y)*(.40+1.0*t);
    vec3 world=center+(side*position.x+up*position.y)*size;
    vUv=position.xy;
    vFade=(1.-smoothstep(.52,1.,t))*smoothstep(0.,.10,t)*smoothstep(0.,.06,speedK);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
`
const fragment = /*glsl*/`
  uniform vec3 mist,bounce;
  uniform float lampsOn,dusk,spraySpeed;
  varying vec2 vUv;
  varying float vFade;
  void main(){
    float r=length(vUv);
    if(r>1.)discard;
    float a=pow(1.-r,2.2)*.17*vFade*clamp(spraySpeed*3.,0.,1.);
    // Cool grey water mist; a touch of warm sodium only under lamps and at dusk.
    vec3 cool=mix(bounce,mist,.55);
    vec3 warm=vec3(1.,.64,.40);
    vec3 col=cool*.74+warm*(.018+.055*dusk+.05*lampsOn);
    gl_FragColor=vec4(col,a);
  }
`

export class LondonSpray {
  constructor(scene, u) {
    this.capacity = 96
    const g = quad(), r = rng(90210)
    const seeds = new Float32Array(this.capacity * 4)
    for (let i = 0; i < seeds.length; i++) seeds[i] = r()
    g.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
    this.uniforms = { ...u, spraySpeed: U(0) }
    const m = new T.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, uniforms: this.uniforms,
      side: T.DoubleSide, transparent: true, depthWrite: false, depthTest: true,
      blending: T.CustomBlending, blendEquation: T.AddEquation, blendEquationAlpha: T.AddEquation,
      blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    })
    m.forceSinglePass = true
    const mesh = this.mesh = new T.Mesh(g, m)
    mesh.layers.set(2)
    mesh.name = 'London road spray'
    mesh.frustumCulled = false
    mesh.renderOrder = 150
    mesh.visible = false
    scene.add(mesh)
  }
  update(s, cam, car, u) {
    const uniforms = this.uniforms
    const speed = Math.abs(s?.vel || 0)
    const wet = clamp01(u?.damp?.value ?? 0)
    const rain = clamp01(u?.rain?.value ?? 0)
    const mode = u?.londonMode?.value ?? 0
    const wetK = mode < .5 ? 1 : mode < 1.5 ? .55 : .30
    this.speed = clamp01(Math.min(1, speed / 22) * (.42 + .58 * rain) * (.55 + .45 * wet) * wetK)
    uniforms.spraySpeed.value = this.speed
    this.mesh.visible = this.speed > .015
    if (!this.mesh.visible) return
    this.mesh.geometry.instanceCount = Math.max(8, Math.floor(this.capacity * Math.min(1, .35 + .65 * this.speed)))
  }
}
