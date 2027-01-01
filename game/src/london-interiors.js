// London shop interior rooms v009b (assets/london/v009b_interiors, original
// work) at runtime. Reads public/london/v009b_interiors/interiors-kit.json and
// placements.json and exposes the canon room rows keyed by the v009 shop bay
// they sit behind (blockId:bayIndex). The chunk geometry builder in
// src/london-buildings.js merges each room into the same four LDN1 families
// (masonry, trim, glow) of its owning chunk, cuts the v007 front wall opening
// with polygon subtraction and moves the bay's v009 glow panes and flat
// silhouette trim triangles into a restore overlay that returns when the room
// is dropped past the cull distance.
//
// Cull rule (from the kit): room LOD0 <= 18 m, room LOD1 18-45 m, room dropped
// past 45 m with the full v009 overlay restored. London path only; Passo Sera
// never loads this module and no new material, texture, shader or draw family
// is added.
let active=null
export function activeInteriors(){return active}
export function setActiveInteriors(kit,plan){
  if(!kit||!plan){active=null;return null}
  const byChunk={},byKey=new Map(),byBlock=new Map()
  for(const row of plan.placements||[]){
    ;(byChunk[row.chunk]??=[]).push(row)
    const key=roomKey(row)
    byKey.set(key,row)
    ;(byBlock.get(row.blockId)??byBlock.set(row.blockId,[]).get(row.blockId)).push(row)
  }
  const cull={...(kit.cull||{lod0MaxMetres:18,lod1MaxMetres:45,cullMetres:45})}
  active={kit,plan,byChunk,byKey,byBlock,cull}
  return active
}
export async function loadLondonInteriors(base){
  const get=async f=>{
    const r=await fetch(base+f)
    if(!r.ok)throw new Error('London v009b '+f+' HTTP '+r.status)
    return r.json()
  }
  const [kit,plan]=await Promise.all([get('interiors-kit.json'),get('placements.json')])
  return setActiveInteriors(kit,plan)
}
export function roomKey(row){return row.blockId+':'+row.bayIndex}
export function interiorCull(kit=active?.kit){return kit?.cull||{lod0MaxMetres:18,lod1MaxMetres:45,cullMetres:45}}
export function chooseRoomLod(distance,cull=active?.cull||{lod0MaxMetres:18,lod1MaxMetres:45,cullMetres:45}){
  if(typeof distance!=='number'||!Number.isFinite(distance)||distance<0)return null
  if(distance<=cull.lod0MaxMetres)return 0
  if(distance<=cull.cullMetres)return 1
  return null
}

// A v009 trim triangle is flat-card silhouette furniture when all 3 of its
// vertices lie inside one of the row's frontCut.v009Silhouettes.boxes.
export function pointInBox(p,b,eps=1e-3){
  return p[0]>=b.x0-eps&&p[0]<=b.x1+eps&&p[1]>=b.y0-eps&&p[1]<=b.y1+eps&&p[2]>=b.o0-eps&&p[2]<=b.o1+eps
}
export function triInBoxes(a,b,c,boxes){
  for(const box of boxes){
    if(pointInBox(a,box)&&pointInBox(b,box)&&pointInBox(c,box))return true
  }
  return false
}

// Polygon (list of [x,y]) clipped against one axis half-plane. Points on the
// boundary belong to both sides so neighbouring pieces share the cut edge.
function clipHalf(poly,axis,val,greater){
  const out=[],n=poly.length
  if(n<3)return null
  const inside=p=>greater?p[axis]>=val-1e-9:p[axis]<=val+1e-9
  for(let i=0;i<n;i++){
    const A=poly[i],B=poly[(i+1)%n],ia=inside(A),ib=inside(B)
    if(ia)out.push(A)
    if(ia!==ib){
      const t=(val-A[axis])/(B[axis]-A[axis])
      const q=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]
      q[axis]=val
      out.push(q)
    }
  }
  return out.length>=3?out:null
}
function polyArea(poly){
  let a=0
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length]
    a+=p[0]*q[1]-q[0]*p[1]
  }
  return Math.abs(a)*0.5
}
function clean(poly){
  if(!poly||poly.length<3)return null
  const eps=1e-7
  return polyArea(poly)>eps?poly:null
}
// Exact polygon minus axis-aligned rectangle: returns the outside pieces (kept
// in the normal chunk wall) and the inside piece (moved to the restore
// overlay so the far view keeps the full original wall).
export function subtractRect(poly,rect){
  const outside=[]
  let p=poly
  const steps=[
    [0,rect.x0,false],[0,rect.x0,true],
    [0,rect.x1,true],[0,rect.x1,false],
    [1,rect.y0,false],[1,rect.y0,true],
    [1,rect.y1,true],[1,rect.y1,false],
  ]
  for(let s=0;s<steps.length;s+=2){
    const [ax,v0,ge0]=steps[s],[,v1,ge1]=steps[s+1]
    const part=clean(clipHalf(p,ax,v0,ge0))
    if(part)outside.push(part)
    p=clipHalf(p,ax,v1,ge1)
    if(!p)return {inside:null,outside}
  }
  return {inside:clean(p),outside}
}
export function polyCentroid(poly){
  let x=0,y=0
  for(const q of poly){x+=q[0];y+=q[1]}
  return [x/poly.length,y/poly.length]
}
