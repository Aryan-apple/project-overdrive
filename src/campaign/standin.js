// Stand-in character figures for Milestone 2 (M2-T4).
// Low-poly human built from simple parts (head, torso, arms, legs, boots) on
// a small bone rig. One SkinnedMesh with vertex colours: 1 draw call and about
// 2-3k triangles, inside the character budget in OVERDRIVE_PERF_BASELINE.md
// (<= 6 draw calls, <= 60k triangles per named character).
// Clips (looping): Idle_Loop, Walk_Loop, Idle_Talking_Loop. A real .glb model
// replaces the stand-in through CharacterManager and must keep these names.
import * as T from 'three'

export const ANIMATIONS=['Idle_Loop','Walk_Loop','Idle_Talking_Loop']
export const FIGURE_LAYER=1

const hexNumber=(s,fallback=0x4a525a)=>{
  if(typeof s==='number'&&Number.isFinite(s))return s
  if(typeof s==='string'){
    const m=/^#?([0-9a-f]{6})$/i.exec(s.trim())
    if(m)return parseInt(m[1],16)
  }
  return fallback
}

// Rest bone layout. Bone index = skin index used by the merged geometry.
export function buildSkeleton(){
  const mk=(name,x,y,z,parent)=>{
    const b=new T.Bone();b.name=name;b.position.set(x,y,z)
    if(parent)parent.add(b)
    return b
  }
  const root=mk('root',0,0,0,null)
  const hips=mk('hips',0,0.92,0,root)
  const torso=mk('torso',0,0.28,0,hips)
  const head=mk('head',0,0.38,0,torso)
  const armL=mk('armL',-0.255,0.22,0,torso)
  const armR=mk('armR',0.255,0.22,0,torso)
  const forearmL=mk('forearmL',0,-0.28,0,armL)
  const forearmR=mk('forearmR',0,-0.28,0,armR)
  const legL=mk('legL',-0.105,0,0,hips)
  const legR=mk('legR',0.105,0,0,hips)
  const bones=[root,hips,torso,head,armL,armR,forearmL,forearmR,legL,legR]
  const index=Object.fromEntries(bones.map((b,i)=>[b.name,i]))
  return {root,bones,index,parts:{hips,torso,head,armL,armR,forearmL,forearmR,legL,legR}}
}

class GeoMerge{
  constructor(){this.pos=[];this.norm=[];this.col=[];this.si=[];this.sw=[];this.tris=0}
  add(geo,color,{x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1}={},boneIndex){
    const g=geo.index?geo.toNonIndexed():geo.clone()
    const m=new T.Matrix4().compose(
      new T.Vector3(x,y,z),
      new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),
      new T.Vector3(sx,sy,sz)
    )
    g.applyMatrix4(m)
    if(!g.attributes.normal)g.computeVertexNormals()
    const p=g.attributes.position.array,n=g.attributes.normal.array
    const c=new T.Color(color)
    for(let i=0;i<p.length;i+=3){
      this.pos.push(p[i],p[i+1],p[i+2])
      this.norm.push(n[i],n[i+1],n[i+2])
      this.col.push(c.r,c.g,c.b)
      this.si.push(boneIndex,0,0,0)
      this.sw.push(1,0,0,0)
    }
    this.tris+=p.length/9
    g.dispose()
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.si,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.sw,4))
    g.computeBoundingSphere()
    return g
  }
}

// Build one stand-in figure for a canon character record (id, colour, look).
export function buildStandIn(character={}){
  const look=character.look||{}
  const skin=hexNumber(look.skin,0xb98a6c)
  const hair=hexNumber(look.hair,0x1c1a18)
  const coat=hexNumber(look.coat,hexNumber(character.colour,0x4a525a))
  const shirt=hexNumber(look.shirt,0x15181c)
  const trousers=hexNumber(look.trousers,0x23272d)
  const boots=hexNumber(look.boots,0x17150f)
  const {root:rootBone,bones,index,parts}=buildSkeleton()
  const M=new GeoMerge()
  const B=index

  // Hips, belt and torso.
  M.add(new T.CylinderGeometry(0.175,0.17,0.22,14,2),trousers,{y:0.92},B.hips)
  M.add(new T.CylinderGeometry(0.182,0.182,0.05,14,1),boots,{y:1.05},B.hips)
  M.add(new T.CylinderGeometry(0.205,0.165,0.56,14,4),coat,{y:1.25},B.torso)
  M.add(new T.BoxGeometry(0.12,0.42,0.06),shirt,{y:1.27,z:0.168},B.torso)
  M.add(new T.CylinderGeometry(0.225,0.26,0.32,16,2,true),coat,{y:0.90},B.hips)
  M.add(new T.CylinderGeometry(0.09,0.11,0.08,12,1),coat,{y:1.53},B.torso)
  M.add(new T.CylinderGeometry(0.055,0.06,0.10,10,1),skin,{y:1.55},B.torso)

  // Head, hair, face marks.
  M.add(new T.SphereGeometry(0.115,16,12),skin,{y:1.67,sx:0.95,sy:1.12,sz:1.0},B.head)
  M.add(new T.SphereGeometry(0.122,16,8,0,Math.PI*2,0,Math.PI*0.55),hair,{y:1.675,z:-0.012,sx:1.0,sy:1.1,sz:1.02},B.head)
  if(look.longHair)M.add(new T.BoxGeometry(0.19,0.30,0.07),hair,{y:1.53,z:-0.095},B.head)
  for(const sx of [-0.042,0.042]){
    M.add(new T.BoxGeometry(0.026,0.014,0.02),hair,{x:sx,y:1.70,z:0.102},B.head)
  }
  M.add(new T.BoxGeometry(0.02,0.035,0.025),skin,{y:1.665,z:0.112},B.head)
  if(look.pencil)M.add(new T.BoxGeometry(0.012,0.11,0.012),0xd9c27a,{x:0.085,y:1.69,z:0.02,rx:0.2,rz:-0.35},B.head)

  // Arms: upper arm, forearm and hand on each side.
  for(const side of [-1,1]){
    const x=0.255*side
    const arm=side<0?B.armL:B.armR
    const fore=side<0?B.forearmL:B.forearmR
    M.add(new T.CylinderGeometry(0.06,0.052,0.28,12,3),coat,{x,y:1.28},arm)
    M.add(new T.CylinderGeometry(0.05,0.044,0.28,12,3),coat,{x,y:1.00},fore)
    M.add(new T.SphereGeometry(0.052,12,8),skin,{x,y:0.84},fore)
  }

  // Legs and boots.
  for(const side of [-1,1]){
    const x=0.105*side
    const leg=side<0?B.legL:B.legR
    M.add(new T.CylinderGeometry(0.095,0.072,0.80,14,4),trousers,{x,y:0.50},leg)
    M.add(new T.BoxGeometry(0.15,0.13,0.27),boots,{x,y:0.065,z:0.045},leg)
  }

  const geo=M.geometry()
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:0.86,metalness:0.02})
  const skeleton=new T.Skeleton(bones)
  const mesh=new T.SkinnedMesh(geo,mat)
  mesh.name='figure:'+(character.id||'unknown')
  mesh.frustumCulled=false
  const root=new T.Group()
  root.name='character:'+(character.id||'unknown')
  root.userData={characterId:character.id||null,source:'stand-in'}
  root.add(mesh)
  mesh.add(rootBone)
  root.updateMatrixWorld(true)
  mesh.bind(skeleton)
  prepareFigure(root)

  const clips=buildClips()
  const figure={
    root,mesh,skeleton,bones,clips,
    animations:clips.map(c=>c.name),
    tris:M.tris,
    drawCalls:1,
    dispose(){
      try{geo.dispose()}catch{}
      try{mat.dispose()}catch{}
      try{skeleton.dispose()}catch{}
    }
  }
  return figure
}

// Put a figure (stand-in or glb) on the sharp foreground camera layer.
export function prepareFigure(root){
  if(!root?.traverse)return root
  root.traverse(o=>{if(o.layers)o.layers.set(FIGURE_LAYER)})
  return root
}

const euler=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
function qTrack(name,times,poses){
  const v=[]
  for(const [x,y,z] of poses){const q=euler(x,y,z);v.push(q.x,q.y,q.z,q.w)}
  return new T.QuaternionKeyframeTrack(name+'.quaternion',times,v)
}
function clip(name,duration,tracks){return new T.AnimationClip(name,duration,tracks)}

export function buildClips(){
  const idle=clip('Idle_Loop',2.4,[
    qTrack('torso',[0,1.2,2.4],[[0.012,0,0],[-0.012,0,0],[0.012,0,0]]),
    qTrack('head',[0,1.2,2.4],[[0.02,0.03,0],[0,0,0],[0.02,0.03,0]]),
    qTrack('armL',[0,1.2,2.4],[[0.02,0,0.05],[-0.01,0,0.06],[0.02,0,0.05]]),
    qTrack('armR',[0,1.2,2.4],[[0.02,0,-0.05],[-0.01,0,-0.06],[0.02,0,-0.05]]),
    qTrack('forearmL',[0,1.2,2.4],[[-0.08,0,0],[-0.04,0,0],[-0.08,0,0]]),
    qTrack('forearmR',[0,1.2,2.4],[[-0.08,0,0],[-0.04,0,0],[-0.08,0,0]])
  ])
  const walk=clip('Walk_Loop',0.9,[
    qTrack('legL',[0,0.225,0.45,0.675,0.9],[[0.5,0,0],[0,0,0],[-0.5,0,0],[0,0,0],[0.5,0,0]]),
    qTrack('legR',[0,0.225,0.45,0.675,0.9],[[-0.5,0,0],[0,0,0],[0.5,0,0],[0,0,0],[-0.5,0,0]]),
    qTrack('armL',[0,0.225,0.45,0.675,0.9],[[-0.38,0,0.04],[0,0,0.05],[0.38,0,0.04],[0,0,0.05],[-0.38,0,0.04]]),
    qTrack('armR',[0,0.225,0.45,0.675,0.9],[[0.38,0,-0.04],[0,0,-0.05],[-0.38,0,-0.04],[0,0,-0.05],[0.38,0,-0.04]]),
    qTrack('forearmL',[0,0.45,0.9],[[-0.24,0,0],[-0.32,0,0],[-0.24,0,0]]),
    qTrack('forearmR',[0,0.45,0.9],[[-0.24,0,0],[-0.32,0,0],[-0.24,0,0]]),
    qTrack('torso',[0,0.225,0.45,0.675,0.9],[[0,0.08,0],[0,0,0],[0,-0.08,0],[0,0,0],[0,0.08,0]])
  ])
  const talk=clip('Idle_Talking_Loop',1.6,[
    qTrack('head',[0,0.4,0.8,1.2,1.6],[[0.03,0.10,0],[0.06,-0.06,0],[-0.02,0.04,0],[0.04,0.02,0],[0.03,0.10,0]]),
    qTrack('armL',[0,0.4,0.8,1.2,1.6],[[-0.35,0,0.07],[-0.55,0,0.09],[-0.30,0,0.08],[-0.45,0,0.09],[-0.35,0,0.07]]),
    qTrack('forearmL',[0,0.4,0.8,1.2,1.6],[[-0.90,0,0],[-1.25,0,0],[-0.70,0,0],[-1.00,0,0],[-0.90,0,0]]),
    qTrack('armR',[0,0.8,1.6],[[0.04,0,-0.05],[0.02,0,-0.06],[0.04,0,-0.05]]),
    qTrack('forearmR',[0,0.8,1.6],[[-0.10,0,0],[-0.06,0,0],[-0.10,0,0]]),
    qTrack('torso',[0,0.4,0.8,1.2,1.6],[[0.01,0.04,0],[0.02,-0.04,0],[0,0.02,0],[0.01,0.05,0],[0.01,0.04,0]])
  ])
  return [idle,walk,talk]
}

// Count triangles and draw calls (visible meshes) for a figure or glb scene.
export function figureStats(root){
  let tris=0,drawCalls=0
  root?.traverse?.(o=>{
    if(!o.isMesh&&!o.isSkinnedMesh)return
    drawCalls++
    const g=o.geometry
    if(g) tris+=g.index?g.index.count/3:(g.attributes?.position?.count||0)/3
  })
  return {tris:Math.round(tris),drawCalls}
}

export function disposeFigure(root){
  if(!root?.traverse)return
  root.traverse(o=>{
    if(o.geometry)try{o.geometry.dispose()}catch{}
    const mats=Array.isArray(o.material)?o.material:(o.material?[o.material]:[])
    for(const m of mats){
      if(!m)continue
      for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap']){
        if(m[k]&&m[k].dispose)try{m[k].dispose()}catch{}
      }
      try{m.dispose()}catch{}
    }
  })
}

export {hexNumber}
