import * as T from 'three'
import {creekMesh,joinCreek} from './creek.js'
import {railKind} from './rails.js'
import {railEye,railEnds,vergeItems,finishWorks} from './roadworks.js'
import {beamProfile} from './road-hardware.js'
import {nearestJoint} from './bays.js'
import {markers} from './alpine.js'
import {signAt} from './sign-sites.js'
import {erect,finishKit} from './placards.js'
import {cuts} from './scatter.js'
import {tunnelLampColors} from './tunnels-light.js'
import {CHUNK,LENGTH,STAGE,drift,RAIL,PAVE,sidePoint,groundPoint,roadPoint,bank,heading,curve,grade,tunnels,ranges,bridges,towns,noise,random,mix,smooth,clamp} from './route.js'
import {CITY} from './maps/index.js'
import {cuts as cityCuts,riverPatches,groundSurfaceCode} from './maps/london.js'
const APRON_COL=[.155,.165,.18]

const V=T.Vector3
const zinc=[.302,.314,.322], black=[.071,.068,.064], concrete=[.507,.478,.421], dark=[.137,.148,.157]
const shoulder=[.291,.253,.207]
export class Batch {
  pos=[]; idx=[]; uv=[]; tone=[]
  vertex(p,u=0,v=0,t=null){
    const i=this.pos.length/3
    this.pos.push(p.x,p.y,p.z)
    this.uv.push(u,v)
    if(t)this.tone.push(t[0],t[1],t[2])
    return i
  }
  quad(a,b,c,d,reverse=false){
    if(reverse)this.idx.push(d,c,a,c,b,a)
    else this.idx.push(a,b,d,b,c,d)
  }
  face(a,b,c,d,t,s=0,e=0){
    const j=this.vertex(a,s,e,t)
    this.vertex(b,s,e,t);this.vertex(c,s,e,t);this.vertex(d,s,e,t)
    this.quad(j,j+1,j+2,j+3)
  }
  box(p,w,h,len,a,t,s=0,e=0){
    const x=Math.cos(a),z=Math.sin(a)
    const v=(u,y,r)=>new V(p.x+x*u*w*.5+z*r*len*.5,p.y+h*.5*y,p.z+z*u*w*.5-x*r*len*.5)
    const b0=v(-1,-1,-1),b1=v(1,-1,-1),b2=v(1,-1,1),b3=v(-1,-1,1)
    const t0=v(-1,1,-1),t1=v(1,1,-1),t2=v(1,1,1),t3=v(-1,1,1)
    this.face(b0,b1,t1,t0,t,s,e);this.face(b1,b2,t2,t1,t,s,e)
    this.face(b2,b3,t3,t2,t,s,e);this.face(b3,b0,t0,t3,t,s,e)
    this.face(t0,t1,t2,t3,t,s,e);this.face(b3,b2,b1,b0,t,s,e)
  }
  packet(){
    if(!this.pos.length)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    if(this.tone.length)g.setAttribute('tone',new T.Float32BufferAttribute(this.tone,3))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const sphere=g.boundingSphere
    return {position:g.attributes.position.array,normal:g.attributes.normal.array,
      uv:g.attributes.uv.array,tone:g.attributes.tone?.array,index:g.index.array,
      center:sphere.center.toArray(),radius:sphere.radius}
  }
}
function strip(b,xs,start,end,step,point){
  const n=xs.length
  for(let d=start;d<=end;d+=step){
    for(let i=0;i<n;i++){
      const index=b.vertex(point(d,xs[i]),xs[i],d)
      if(i&&d>start)b.quad(index-n-1,index-n,index,index-1)
    }
  }
}
function ribbon(b,d,l,h,l2,h2,t,metal=0,glow=0,n=2){
  const course=metal>.8?1:metal===0?-1:0
  if(course){
    const j=b.vertex(roadPoint(d,l,h),course*(2048+d),h,t)
    b.vertex(roadPoint(d,l2,h2),course*(2048+d),h2,t)
    b.vertex(roadPoint(d+n,l2,h2),course*(2048+d+n),h2,t)
    b.vertex(roadPoint(d+n,l,h),course*(2048+d+n),h,t)
    b.quad(j,j+1,j+2,j+3)
  }else b.face(roadPoint(d,l,h),roadPoint(d,l2,h2),roadPoint(d+n,l2,h2),roadPoint(d+n,l,h),t,metal,glow)
}
// A distant barrier still follows every 2 m bend and keeps every post
// and beacon. Reuse its exact top and bottom vertices and welded seams
// when the W-profile ridges occupy less than one pixel.
function span(b,a,bottom,top){
  const j=a+4*bottom,k=a+4*top
  b.contour.push(j,k+1,j+3,k+1,k+2,j+3)
}
function silhouettePost(b){
  const j=b.pos.length/3-24
  // Back and side faces remain double sided from either direction.
  b.contour.push(j,j+1,j+3,j+1,j+2,j+3,j+4,j+5,j+7,j+5,j+6,j+7)
}
function guardrail(b,d,s){
  const start=b.pos.length/3
  const x=s*RAIL
  const p=beamProfile
  for(let i=1;i<p.length;i++){
    const [l,h]=p[i-1],[k,z]=p[i]
    ribbon(b,d,x+s*l,h,x+s*k,z,i===6?[.178,.177,.167]:i===11?[.436,.438,.433]:zinc,.89)
  }
  span(b,start,1,3)
  span(b,start,4,7)
  span(b,start,8,10)
  if(d%4===0){
    const a=heading(d)
    b.box(roadPoint(d,x+s*.134,.344),.128,.971,.096,a,zinc,.31)
    silhouettePost(b)
    b.box(roadPoint(d,x+s*.108,.792),.192,.042,.125,a,zinc,.74)
    for(const z of [.512,.748]){
      b.box(roadPoint(d,x-s*.014,z),.022,.031,.039,a,zinc,.88)
    }
    if(d%12===0)railEye(b,d,s)
  }
}
function handrail(b,d){
  const start=b.pos.length/3
  const wood=[.337,.243,.164],x=4.675
  // A low larch parapet, with split planks and overlapping iron shoes.
  ribbon(b,d,x-.07,.384,x-.07,.519,wood,-1)
  ribbon(b,d,x-.07,.519,x-.057,.533,wood,-1)
  ribbon(b,d,x-.057,.533,x+.059,.533,wood,-1)
  ribbon(b,d,x+.059,.533,x+.066,.381,wood,-1)
  span(b,start,0,0)
  span(b,start,1,2)
  if(d%4===0&&railKind(d-2,1)===2){
    const a=heading(d)
    const p=(u,y,v=0)=>roadPoint(d+v,x+u,y)
    b.box(p(.118,.283),.141,.674,.143,a,wood,-1)
    silhouettePost(b)
    b.box(p(.118,.138),.16,.104,.167,a,dark,.587)
    b.box(p(.118,.616),.152,.026,.153,a,zinc,.88)
    b.box(p(-.08,.46),.018,.034,.034,a,zinc,.7)
    if(d%8===0){
      b.box(p(.117,.635,-.089),.091,.191,.025,a,black,.186)
      silhouettePost(b)
      b.box(p(.117,.656,-.109),.066,.117,.012,a,[.86,.072,.044],.4,.603)
      silhouettePost(b)
    }
  }
}
function fixtures(b,g,d){

  const tunnel=ranges(d,tunnels,4)
  const bridge=ranges(d,bridges,3)
  const village=ranges(d,towns)
  if(!tunnel){
    const pins=b.idx.length
    markers(b,d)
    for(let i=pins;i<b.idx.length;i++)b.contour.push(b.idx[i])
    for(const side of [-1,1]){
      const kind=railKind(d,side)
      if(!kind)continue
      const first=b.pos.length/3
      if(kind===2)handrail(b,d)
      else guardrail(b,d,side)
      b.rails??=[]
      b.endNodes??=[]
      b.endNodes.push(railEnds(b,d,side,kind))
      b.rails.push(d,kind===2?2:side,first,b.pos.length/3)
    }
    if(!bridge){
      const edge=b.pos.length/3
      ribbon(b,d,4.35,-.061,4.35,.086,concrete)
      ribbon(b,d,4.35,.086,4.368,.107,concrete)
      ribbon(b,d,4.368,.107,4.616,.124,concrete)
      ribbon(b,d,4.616,.124,4.625,-.05,shoulder)
      span(b,edge,0,0)
      span(b,edge,1,2)
    }
    const marker=signAt(d)
    if(marker)erect(g,marker)
    if(!village&&!bridge)vergeItems(b,d)
  }
}

// Match the wet specular lobe across chunk boundaries. At a join the
// tangent must be computed from the same survey on both sides, rather
// than from one triangle ending there or one beginning there.
function crownNormals(packet){
  const p=new V(),q=new V(),edge=new V()
  const {uv,normal}=packet
  for(let i=0;i<uv.length;i+=2){
    const l=uv[i],d=uv[i+1],a=heading(d)
    roadPoint(d-1,l,0,p)
    roadPoint(d+1,l,0,q)
    q.sub(p)
    edge.set(Math.cos(a),bank(d)-.00234*l,Math.sin(a))
    edge.cross(q).normalize().toArray(normal,i*1.5)
  }
}
function vergePoint(d,l){
  const p=groundPoint(d,l)
  if(Math.abs(l)<=6.25&&ranges(d,tunnels,4))p.y=Math.min(p.y,roadPoint(d,l,-.068).y)
  return p
}

// The shoulder continues through the streaming cuts. Use a central
// difference at each open edge so diffuse and wet highlights match too.
function joinBanks(packet,start,end){
  const across=new V(),along=new V()
  const n=cuts.length,m=(1+CHUNK/2)*n
  for(const s of [-1,1])for(const d of [start,end]){
    const row=(s<0?0:m)+(d===start?0:m-n)
    const points=cuts.map(l=>vergePoint(d,s*l))
    for(let i=0;i<n;i++){
      const lo=Math.max(0,i-1),hi=Math.min(n-1,i+1)
      const l=s*cuts[i]
      across.subVectors(points[hi],points[lo]).multiplyScalar(s)
      along.subVectors(vergePoint(d+2,l),vergePoint(d-2,l))
      across.cross(along).normalize().toArray(packet.normal,3*(row+(s<0?n-1-i:i)))
    }
  }
}

// London grey-box roadway and city ground. Same road ribbon and wet-road
// shader; the ground is the 10-cut city profile (camber, kerb, pavement,
// flat yard). No rails, signs, markers, creek or bridge joints.
const cityCol=(r,g,b)=>[r/255,g/255,b/255]
const KERB_COL=cityCol(164,162,154), PAVE_COL=cityCol(146,144,138), YARD_COL=cityCol(136,134,128)
// District raised-surface palettes (2027-02): Mayfair warm York stone, City
// dark cool granite, Canary pale clean plaza slabs. Kerb gets its own slightly
// lighter granite tone per district.
const CODE_PAVE=[null,cityCol(176,166,146),cityCol(92,96,102),cityCol(178,180,184)]
const CODE_KERB=[null,cityCol(210,204,188),cityCol(116,120,128),cityCol(192,194,196)]
const LAMP_TONE=[.42,.33,.21]
// Lateral rows for the coded chunks: duplicate the kerb/pavement and
// pavement/yard seams so every vertex of a triangle shares one code.
const CODE_OFFSETS=[4.585,4.605,4.785,4.785,6.0,7.5,9.0,9.0,12,20,40,60]
function cityGround(l,code=0){
  const a=Math.abs(l)
  if(code>0){
    const kerb=code>=10,pc=kerb?code-10:code
    const col=(kerb?CODE_KERB:CODE_PAVE)[pc]||PAVE_COL
    return [col,kerb?.18:.16]
  }
  if(a<=4.605)return [KERB_COL,.14]
  if(a<=4.785)return [KERB_COL,.18]
  if(a<=9.0)return [PAVE_COL,.16]
  return [YARD_COL,.10]
}
function cityNormals(packet,start,end,offsets=null){
  const n=offsets?offsets.length:cityCuts.length,normal=packet.normal
  const a=new V(),b=new V(),c=new V()
  let vi=0
  for(let d=start;d<=end;d+=2){
    const d0=Math.max(start,d-2),d1=Math.min(end,d+2)
    for(const s of [-1,1]){
      for(let j=0;j<n;j++){
        const v=offsets?(s>0?offsets[j]:offsets[n-1-j]):(s>0?cityCuts[j]:cityCuts[n-1-j]),l=s*v
        a.subVectors(groundPoint(d1,l),groundPoint(d0,l))
        b.subVectors(groundPoint(d,l+.04),groundPoint(d,l-.04))
        c.crossVectors(b,a).normalize()
        if(c.y<0)c.negate()
        c.toArray(normal,vi*3)
        vi++
      }
    }
  }
}
// River patches cut the London yard ground outside the road corridor; the
// road ribbon and pavements (|l| <= 9 m) stay as they are. Water and quay
// meshes are built from the same map data in london-river.js.
function riverCut(d,la,lb){
  for(const p of riverPatches){
    const w=p.water
    if(!w)continue
    if(d-2>=w.d0-1e-6&&d<=w.d1+1e-6&&Math.min(Math.abs(la),Math.abs(lb))>=9-1e-6)return true
  }
  return false
}
function cityRoadData(start){
  const end=Math.min(start+CHUNK,LENGTH)
  const road=new Batch(),hill=new Batch()
  strip(road,[-4.585,-3.96,-2.36,0,2.36,3.96,4.585],start,end,2,(d,l)=>roadPoint(d,l,-.00117*l*l))
  // Periodic warm road tint feeds the road shader's existing lamp-pool term
  // so the wet street shows soft pools of light even in the grey-box.
  for(let d=start;d<=end;d+=2)for(let i=0;i<7;i++)road.tone.push(LAMP_TONE[0],LAMP_TONE[1],LAMP_TONE[2])
  const touched=(start<2150&&start+CHUNK>1650)||(start<2830&&start+CHUNK>2630)||(start<2841&&start+CHUNK>2820)
  for(const s of [-1,1]){
    const src=touched?CODE_OFFSETS:cityCuts
    const offsets=src.slice()
    if(s<0)offsets.reverse()
    const n=offsets.length
    for(let d=start;d<=end;d+=2){
      for(let j=0;j<n;j++){
        const l=s*offsets[j]
        let code=0
        if(touched){
          const pj=s>0?j:n-1-j
          if(pj<=6){
            const base=groundSurfaceCode(d,s*6.0)
            code=base?(pj<=2?base+10:base):0
          }
        }
        const [col,spec]=cityGround(l,code)
        const index=code>0?hill.vertex(groundPoint(d,l),d,code,col):hill.vertex(groundPoint(d,l),spec,0,col)
        if(j&&d>start&&offsets[j]!==offsets[j-1]&&!riverCut(d,l,s*offsets[j-1]))hill.quad(index-n-1,index-n,index,index-1)
      }
    }
  }
  // Flat apron beyond the 60 m yard so the sky's lake layer never shows
  // through the city in overhead views. Fog closes it long before its edge.
  const apron=new Batch()
  for(const s of [-1,1]){
    const n=2
    for(let d=start;d<=end;d+=2){
      for(let j=0;j<n;j++){
        const l=s*(j===0?60:300)
        const index=apron.vertex(groundPoint(d,l),.04,0,APRON_COL)
        if(j&&d>start)apron.quad(index-n,index-n-1,index-1,index)
      }
    }
  }
  const data=[]
  const rp=road.packet(),hp=hill.packet(),ap=apron.packet()
  if(rp){crownNormals(rp);data.push({name:'road',packet:rp})}
  if(hp){cityNormals(hp,start,end,touched?CODE_OFFSETS:null);data.push({name:'hill',packet:hp})}
  if(ap){data.push({name:'apron',packet:ap})}
  return data
}

export function roadData(start){
  if(CITY)return cityRoadData(start)
  const end=start+CHUNK
  const data=[]
  const b=new Batch(),hill=new Batch(),road=new Batch(),sig=new Batch()
  b.contour=[]
  strip(road,[-4.585,-3.96,-2.36,0,2.36,3.96,4.585],start,end,2,(d,l)=>roadPoint(d,l,-.00117*l*l))
  // Paint lamp tint into the vertices across each tunnel threshold. The
  // road ahead already has its own exposure when viewed through a portal.
  for(let d=start;d<=end;d+=2){
    const t=ranges(d,tunnels,3)
    const span=ranges(d,bridges)
    const seam=span&&nearestJoint(span,d)===d
    const rgb=t?tunnelLampColors[tunnels.indexOf(t)]:black
    const weight=t?smooth(-3,4,Math.min(d-t[0],t[1]-d)):0
    for(let i=0;i<7;i++)road.tone.push(seam?-1:rgb[0]*weight,rgb[1]*weight,rgb[2]*weight)
  }
  for(const s of [-1,1]){
    const offsets=cuts.slice()
    if(s<0)offsets.reverse()
    strip(hill,offsets.map(v=>s*v),start,end,2,(d,l)=>{
      hill.tone.push(drift(d,l)*3.2258,0,0)
      return vergePoint(d,l)
    })
  }
  for(let i=start;i<end;i+=2)fixtures(b,sig,i)
  if(start<5296&&end>3688){
    const stream=new Batch()
    creekMesh(stream,start,end)
    const packet=stream.packet()
    if(packet)data.push({name:'stream',packet:joinCreek(packet,start,end)})
  }
  for(const [batch,name] of [[road,'road'],[hill,'hill'],[b,'hard'],[sig,'sign']]){
    const packet=name==='sign'?finishKit(batch):name==='hard'?finishWorks(batch):batch.packet()
    if(name==='road')crownNormals(packet)
    if(name==='hill')joinBanks(packet,start,end)
    if(packet)data.push({name,packet})
  }
  return data
}

export function corridor(start,materials,data=roadData(start)){
  const g=new T.Group()
  g.name='Strada • '+start+' m'
  for(const {name,packet} of data){
    const geometry=new T.BufferGeometry()
    for(const key of ['position','normal','uv','tone']){
      if(packet[key])geometry.setAttribute(key,new T.BufferAttribute(packet[key],key==='uv'?2:3))
    }
    if(name==='hard'||(name==='hill'||name==='apron')&&materials[name]?.userData?.enamel){
      geometry.setAttribute('enamel',new T.BufferAttribute(new Uint8Array(4*geometry.attributes.position.count),4,true))
    }
    if(name==='hard'){
      if(packet.rails){
        g.userData.rails=packet.rails
        g.userData.endNodes=packet.endNodes
      }
      g.userData.works=geometry
      g.userData.worksCount=packet.far
      g.userData.worksFull=packet.index.length
    }
    if(packet.contour){
      const index=new packet.index.constructor(packet.index.length+packet.contour.length)
      index.set(packet.index);index.set(packet.contour,packet.index.length)
      g.userData.contour=packet.contour.length
      geometry.setIndex(new T.BufferAttribute(index,1))
      geometry.setDrawRange(0,packet.index.length)
    }else geometry.setIndex(new T.BufferAttribute(packet.index,1))
    geometry.boundingSphere=new T.Sphere(new V().fromArray(packet.center),packet.radius)
    const mesh=new T.Mesh(geometry,materials[name])
    mesh.name=name
    if(name==='road')g.userData.asphalt=packet.position
    if(name==='sign'){
      mesh.userData.far=packet.far
      g.userData.panel=mesh.geometry
      g.userData.farCount=packet.far
    }
    mesh.userData.own=true
    mesh.layers.set(name==='road'?1:name==='stream'?4:0)
    mesh.renderOrder=name==='road'?-3:name==='hill'?8:name==='apron'?9:0
    g.add(mesh)
    if(name==='hill'&&materials.bankDepth){
      // Geometry and transforms are shared. Its single owner is mesh.
      const z=new T.Mesh(geometry,materials.bankDepth)
      z.name='Near bank depth'
      z.layers.set(9);z.renderOrder=-5
      z.visible=false
      g.userData.bankDepth=z
      g.add(z)
    }
  }
  return g
}
