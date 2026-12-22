// London traffic signals: UK phase cycle, deterministic offsets, and a small
// instanced overlay for signal heads. New module (Chat 7 lane). No shader or
// shared-file edits. The v002 signal head is merged into chunk trim/glow meshes
// today, so this module cannot swap the baked red lens; it draws its own tiny
// 3-lens overlay at the anchors it is given (head centres on the loop) and keeps
// one lens lit at a time: red, red+amber, green, amber, red. Use it once the
// v007 anchor list or a split head mesh exists. Wiring (once, in renderer.prepare
// inside the CITY block, after this.city=new CityWorld(...)):
//   this.londonSignals=buildLondonSignals(activePack()?.manifest?.signalHeads||[])
// then each frame in draw(): this.londonSignals?.update(time, cameraD)
import * as T from 'three'

// UK fixed-time sequence: red 10 s, red+amber 2 s, green 9 s, amber 3 s.
export const SIGNAL_CYCLE=24
export const SIGNAL_PHASES=[
  {state:'red',from:0,to:10,lens:'red'},
  {state:'redamber',from:10,to:12,lens:'red'},
  {state:'green',from:12,to:21,lens:'green'},
  {state:'amber',from:21,to:24,lens:'amber'},
]
// One lit lens per head; lens positions (local metres, front face +Z) and the
// flat Principled colours. Red 255,48,44; amber 255,168,44; green 52,224,120.
export const SIGNAL_LENS=[
  {lens:'red',y:2.86,z:.26,colour:[1,.032,.024]},
  {lens:'amber',y:2.52,z:.26,colour:[1,.392,.024]},
  {lens:'green',y:2.18,z:.26,colour:[.036,.745,.184]},
]
export const SIGNAL_BACKDROP={w:.62,h:1.12,y:2.18,z:.17,colour:[.015,.017,.02]}
// Offset so a car at about 50 km/h (13.9 m/s) meets green: 24 s x 13.9 = 334 m.
export const GREEN_WAVE=334

const wrap=t=>((t%SIGNAL_CYCLE)+SIGNAL_CYCLE)%SIGNAL_CYCLE
export function signalStateAt(time,offset=0){
  const t=wrap(time+offset)
  for(const p of SIGNAL_PHASES)if(t>=p.from&&t<p.to)return p
  return SIGNAL_PHASES[0]
}
export function signalLit(time,offset=0,override=null){
  if(override&&SIGNAL_PHASES.some(p=>p.state===override))return override
  return signalStateAt(time,offset).state
}
// d in metres along the loop -> seconds of offset for the green wave.
export function signalOffset(d){return -(d/GREEN_WAVE)*SIGNAL_CYCLE||0}

const quad=(w,h,y,z)=>{
  const x0=-w/2,x1=w/2,y0=y-h/2,y1=y+h/2
  return new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([
    x0,y0,z, x1,y0,z, x1,y1,z, x0,y1,z],3))
    .setIndex([0,1,2,0,2,3]).computeVertexNormals()
}

// anchors: [{d, x, z, yaw}] where x/z is the head centre at its base height and
// the head faces along yaw (radians, 0 = -Z front). Returns {group, update}.
export function buildLondonSignals(anchors=[]){
  const group=new T.Group(); group.name='LondonSignals'
  const list=anchors.filter(a=>a&&Number.isFinite(a.d))
  const count=list.length
  const make=(lens,mat,geo)=>{
    const mesh=new T.InstancedMesh(geo,mat,Math.max(1,count))
    mesh.count=count; mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(Math.max(1,count)*3),3)
    mesh.userData.lens=lens
    group.add(mesh); return mesh
  }
  const mats=SIGNAL_LENS.map(l=>new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,transparent:false}))
  const dark=new T.MeshBasicMaterial({color:new T.Color(...SIGNAL_BACKDROP.colour)})
  const backdrop=count?new T.InstancedMesh(quad(SIGNAL_BACKDROP.w,SIGNAL_BACKDROP.h,SIGNAL_BACKDROP.y,SIGNAL_BACKDROP.z),dark,count):null
  if(backdrop){backdrop.count=count;backdrop.frustumCulled=false;group.add(backdrop)}
  const lenses=SIGNAL_LENS.map((l,i)=>count?make(l.lens,mats[i],quad(.20,.20,l.y,l.z)):null)
  const m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),one=new T.Vector3(1,1,1),col=new T.Color()
  const place=list.map(a=>{
    const off=Number.isFinite(a.offset)?a.offset:signalOffset(a.d)
    return {a,off,override:a.override||null}
  })
  function update(time){
    if(!count)return
    for(let i=0;i<count;i++){
      const {a,off,override}=place[i]
      q.setFromAxisAngle(new T.Vector3(0,1,0),a.yaw||0)
      p.set(a.x,0,a.z)
      m.compose(p,q,one)
      backdrop.setMatrixAt(i,m)
      const state=signalLit(time,off,override)
      for(let k=0;k<SIGNAL_LENS.length;k++){
        const L=SIGNAL_LENS[k],lit=state==='redamber'?L.lens==='red'||L.lens==='amber':L.lens===state
        col.setRGB(0,0,0)
        if(lit)col.setRGB(L.colour[0],L.colour[1],L.colour[2])
        lenses[k].setMatrixAt(i,m)
        lenses[k].setColorAt(i,col)
      }
    }
    backdrop.instanceMatrix.needsUpdate=true
    for(const l of lenses){l.instanceMatrix.needsUpdate=true;if(l.instanceColor)l.instanceColor.needsUpdate=true}
    group.userData.states=place.map((_,i)=>signalStateAt(time,place[i].off).state)
  }
  group.userData.count=count
  group.userData.triangles=count*(2+2*3+SIGNAL_LENS.length*2)
  group.userData.update=update
  if(count)update(0)
  return {group,update,count,triangles:group.userData.triangles}
}
