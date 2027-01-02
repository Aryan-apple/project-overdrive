// London building kit v007 (assets/london/v007, original work) at runtime.
// New module, Chat 7 lane. Reads public/london/v007/building-kit.json and
// placements.json, builds chunks 15-41 (d 1,200-3,300 m) as merged geometry
// in the existing four LDN1 families (masonry, trim, glass, glow) per LOD, and
// swaps them in for the grey-box chunks. No new material or instanced set: the
// kit uses the same four LDN1 materials; masonry and unlit glass sample the
// v008 facade pages (public/london/v008, loaded here and passed to
// london-surface.js via setLondonV008) while trim, glow and legacy geometry
// stay on the v001 atlas. fillPlanGap() adds the left-side kit blocks in the
// map gap [2750,2820,-1] at load without changing placements.json.
//
// Wiring for chat 13:
//   main.js, after loadLondonProps(...):
//     try{await loadLondonBuildings(new URL('london/v007/',document.baseURI).href)}catch(e){console.warn('London building kit not loaded, grey-box used',e)}
//   city.js: import {activeBuildings,applyKitCity} from './london-buildings.js'
//   city.js CityWorld constructor, just before this.root.updateMatrixWorld(true):
//     if(activeBuildings())this.kit=applyKitCity(this)
import * as T from 'three'
import {heading,roadPoint,altitude} from './route.js'
import {packChunk,activePack} from './london-pack.js'
import {setLondonV008} from './london-surface.js'
import {buildV007Architecture,buildV001Architecture,mergeArchGeometry,archTriangles} from './london-architecture.js'
import {riverPatches} from './maps/london.js'
import {activeInteriors,roomKey,triInBoxes,subtractRect} from './london-interiors.js'
import {loadAccuCities,mountAccuCitiesBackground} from './london-accucities.js'

const SINK=0.06                       // kit base sits 6 cm under the pavement top
const FAMILIES=['masonry','trim','glass','glow']
let active=null
export function activeBuildings(){return active}

// Keep the parsed kit in memory only; placement JSON is converted to a map.
export function setActiveBuildings(kit,plan){
  if(!kit||!plan)return null
  const byChunk={}
  for(const b of plan.blocks||[]){(byChunk[b.chunk]??=[]).push(b)}
  active={kit,plan,byChunk,v009:null}
  return active
}
export function activeDetails(){return active?.v009||null}
export function setActiveDetails(detailKit,detailPlan){
  if(!active||!detailKit||!detailPlan)return null
  const byChunk={},unplacedByChunk={}
  for(const row of detailPlan.placements||[]){(byChunk[row.chunk]??=[]).push(row)}
  for(const row of detailPlan.unplaced||[]){(unplacedByChunk[row.chunk]??=[]).push(row)}
  active.v009={kit:detailKit,plan:detailPlan,byChunk,unplacedByChunk}
  return active.v009
}

export async function loadLondonBuildings(base){
  const get=async f=>{
    const r=await fetch(base+f)
    if(!r.ok)throw new Error('London v007 '+f+' HTTP '+r.status)
    return r.json()
  }
  const [kit,plan]=await Promise.all([get('building-kit.json'),get('placements.json')])
  fillPlanGap(kit,plan)
  clearPlanGaps(plan)
  const a=setActiveBuildings(kit,plan)
  try{
    const url=new URL('../v008/manifest.json',base)
    const r=await fetch(url)
    if(!r.ok)throw new Error('HTTP '+r.status)
    const vm=await r.json()
    const loader=new T.TextureLoader()
    const load=async(map,cs)=>{
      const page=vm.pages.find(q=>q.mapType===map)
      if(!page)throw new Error('missing '+map+' page')
      const tex=await loader.loadAsync(new URL(page.file,url).href)
      tex.name='London v008 '+map
      tex.wrapS=tex.wrapT=T.RepeatWrapping
      tex.magFilter=T.LinearFilter
      tex.minFilter=T.LinearMipmapLinearFilter
      tex.generateMipmaps=true
      tex.anisotropy=vm.sampler.anisotropy
      tex.flipY=vm.sampler.flipY
      tex.colorSpace=cs
      tex.needsUpdate=true
      return tex
    }
    const [albedo,normal,roughness]=await Promise.all([
      load('albedo',T.SRGBColorSpace),load('normal',T.NoColorSpace),load('roughness',T.NoColorSpace)])
    const tileIndex={}
    for(const [mat,rec] of Object.entries(vm.materials||{}))tileIndex[mat]=rec.cell
    const v8={albedo,normal,roughness,tiles:vm.tiles,tileIndex}
    a.v008=v8
    setLondonV008(v8)
  }catch(e){
    console.warn('London v008 pages not loaded, v001 atlas fallback',e)
    a.v008=null
    setLondonV008(null)
  }
  try{
    const dUrl=new URL('../v009/',base)
    const getD=async f=>{
      const r=await fetch(new URL(f,dUrl))
      if(!r.ok)throw new Error('HTTP '+r.status)
      return r.json()
    }
    const [detailKit,detailPlan]=await Promise.all([getD('detail-kit.json'),getD('placements.json')])
    setActiveDetails(detailKit,detailPlan)
  }catch(e){
    console.warn('London v009 street details not loaded, bare ground floors used',e)
    a.v009=null
  }
  try{
    await loadAccuCities(new URL('../accucities/',base).href)
  }catch(e){
    console.warn('AccuCities background district not loaded',e)
  }
  return a
}

// The map gap [2750,2820,-1] ("yards on the return") skipped the left front
// between the chunk 34 row (ends 2740.916) and the chunk 35 row (starts 2820).
// Fill it at load with the existing v007 kit: two Canary bases and the yard
// shed that fits the leftover, plus a yard shed in the chunk 35 gap. The data
// file public/london/v007/placements.json stays unchanged so the v009 detail
// plan keyed to its block ids stays aligned.
export function fillPlanGap(kit,plan){
  if(!kit||!plan||!Array.isArray(plan.blocks))return plan
  const blocks=plan.blocks,have=new Set(blocks.map(b=>b.id))
  const add=(id,chunk,asset,d0,d1,front,k)=>{
    const meta=kit.assets[asset]
    if(!meta||have.has(id))return
    const a=Number(d0.toFixed(3)),b=Number(d1.toFixed(3))
    blocks.push({id,chunk,kind:'building',asset,district:'canary',d0:a,d1:b,
      w:Number((b-a).toFixed(3)),side:-1,front,depth:meta.depth,H:meta.H,
      tone:(chunk*5+6+k*2)%8})
    have.add(id)
  }
  let d=2741.166
  const c34=blocks.filter(b=>b.chunk===34&&b.side===-1)
  if(c34.length)d=Math.max(...c34.map(b=>b.d1))+0.25
  const seq=[['canary_wharf_base_lobby_v007',10.1,1],['canary_wharf_base_glass_v007',9.0,2],['docklands_yard_shed_v007',9.5,3]]
  for(const [asset,front,k] of seq){
    const w=kit.assets[asset]?.w
    if(!w||d+w>2800-1e-6)break
    add(`c34L${k}`,34,asset,d,d+w,front,k)
    d+=w+0.25
  }
  const c35=blocks.filter(b=>b.chunk===35&&b.side===-1)
  const first=c35.length?Math.min(...c35.map(b=>b.d0)):2820
  const yw=kit.assets.docklands_yard_shed_v007?.w
  if(yw&&first-yw-0.25>=2800-1e-6)add('c35Lf0',35,'docklands_yard_shed_v007',2800,2800+yw,10.1,0)
  return plan
}

// River patch gaps (map riverPatches): drop v007 blocks whose centre lies in
// a patch gap before the kit indexes blocks by chunk. placements.json stays
// unchanged so the v009 detail plan keyed to block ids keeps its alignment;
// shops, props and district lights read the same filtered byChunk.
export function clearPlanGaps(plan,patches=riverPatches){
  if(!plan||!Array.isArray(plan.blocks)||!patches?.length)return plan
  plan.blocks=plan.blocks.filter(b=>{
    if(b.kind&&b.kind!=='building')return true
    const dc=(b.d0+b.d1)/2
    return !patches.some(p=>p.gap&&dc>=p.gap.d0&&dc<=p.gap.d1)
  })
  return plan
}

// Block frame: front wall centre at roadPoint(dc, side*front), local +X along
// the wall (left to right seen from the road), local +Z toward the road
// (glTF front). Same axis rules as import-london-kit.mjs frameFor(), but the
// kit is modelled centred on x so the origin is shifted to the block centre.
function blockFrame(b){
  const dc=(b.d0+b.d1)/2, a=heading(dc), s=b.side||1
  const D=[Math.sin(a),0,-Math.cos(a)], L=[Math.cos(a),0,Math.sin(a)]
  const X=[s>0?-D[0]:D[0],0,s>0?-D[2]:D[2]]
  const Z=[-s*L[0],0,-s*L[2]]
  const p=roadPoint(dc,s*b.front,0)
  const baseY=altitude(dc)+0.12-SINK
  return {T:[p.x,baseY,p.z],X,Z,baseY,dc,halfW:(b.d1-b.d0)/2,depth:b.depth,halfD:b.depth/2,tone:Number.isFinite(b.tone)?b.tone:0}
}
// Facade-aligned metres for the shader: u starts at the left end of the front
// wall (matches the kit UV u = x + W/2), v is height above the kit base.
function frameFor(b){
  const dc=(b.d0+b.d1)/2, a=heading(dc), s=b.side||1
  const c=roadPoint(dc,s*(b.front+b.depth/2),0)
  return {x:c.x,z:c.z,ux:Math.sin(a),uz:-Math.cos(a),lx:Math.cos(a)*s,lz:Math.sin(a)*s,
    halfW:(b.d1-b.d0)/2,halfD:b.depth/2,baseY:altitude(dc)+0.12-SINK,tone:Number.isFinite(b.tone)?b.tone:0}
}
function facadeAt(x,y,z,frames){
  let best=Infinity,u=0,v=0
  for(const f of frames){
    const dx=x-f.x,dz=z-f.z,along=dx*f.ux+dz*f.uz,out=dx*f.lx+dz*f.lz,h=y-f.baseY
    const overU=Math.max(0,Math.abs(along)-f.halfW),overV=Math.max(0,Math.abs(out)-f.halfD)
    let d=Math.abs(out+f.halfD)+overU
    if(d<best){best=d;u=along+f.halfW;v=h}
    d=Math.abs(out-f.halfD)+overU
    if(d<best){best=d;u=f.halfW-along;v=h}
    d=Math.abs(along-f.halfW)+overV
    if(d<best){best=d;u=out+f.halfD;v=h}
    d=Math.abs(along+f.halfW)+overV
    if(d<best){best=d;u=out+f.halfD;v=h}
  }
  return [u,v]
}
function dataCellAt(x,z,frames){
  let best=Infinity,tone=0
  for(const f of frames){
    const dx=x-f.x,dz=z-f.z
    const along=Math.abs(dx*f.ux+dz*f.uz),out=Math.abs(dx*f.lx+dz*f.lz)
    const ax=Math.max(0,along-f.halfW-.6),az=Math.max(0,out-f.halfD-.8)
    const score=ax*ax+az*az
    if(score<best){best=score;tone=f.tone}
  }
  return tone
}
function masonryCell(kit,col){
  const mats=Object.values(kit.materials||{}).filter(m=>m.family==='masonry'&&Number.isFinite(m.cell)&&m.col255)
  let best=0,score=Infinity
  const r=col[0]*255,g=col[1]*255,b=col[2]*255
  for(const m of mats){
    const c=m.col255,d=(r-c[0])**2+(g-c[1])**2+(b-c[2])**2
    if(d<score){score=d;best=m.cell}
  }
  return best
}

// 2027-02 district look codes stored in the unused uv.y: 1 = Mayfair edge
// (city-district mansion/stucco rows), 2 = City office, 3 = Canary Wharf.
// Code 0 keeps every other district on the original shader path.
export function districtSurfaceCode(block){
  const dist=block?.district||'',a=block?.asset||''
  if(dist==='city')return /^(mansion_block|stucco_bay)/.test(a)?1:2
  if(dist==='canary'||/^canary_wharf/.test(a))return 3
  return 0
}
// Reuse existing v001 trim atlas cells and v008 tile cells: no new art.
const TRIM={cream:{cell:15,col:[.839,.800,.690]},portland:{cell:0,col:[.588,.565,.518]},slate:{cell:3,col:[.243,.243,.251]},green:{cell:25,col:[.071,.243,.157]},ironblk:{cell:12,col:[.102,.102,.110]}}
function kitMasonryOverride(code,b,m){
  if(/^M_V008_/.test(m.mat||'')||!Number.isFinite(m.cell))return null
  const a=b.asset||''
  if(code===1){
    const stucco=/^(stucco_bay|mansion_block_brick)/.test(a)
    return {tile:stucco?3:2,col:stucco?[.86,.85,.82]:[.82,.82,.80],cell:m.cell,spec:.07}
  }
  if(code===2)return {tile:2,col:m.mat==='M_Tone_Slate'?[.24,.26,.30]:[.68,.70,.74],cell:m.cell,spec:.07}
  // Canary: cool pale ashlar cladding (v008 Portland) instead of tan slate.
  return {tile:2,col:m.mat==='M_Tone_Slate'?[.64,.68,.74]:[.70,.72,.76],cell:m.cell,spec:.07}
}
function kitTrimOverride(code,m){
  if(code===1){
    if(m.mat==='M_WoodCharcoal')return {...TRIM.cream}
    if(/RedDark|Oxblood|Burgundy/.test(m.mat||''))return {...TRIM.green}
    if(/Terracotta/.test(m.mat||''))return {...TRIM.slate}
  }else{
    if(/Terracotta/.test(m.mat||''))return {...TRIM.slate}
    if(code===2&&/TrimCream|Kit_Cream/.test(m.mat||''))return {...TRIM.portland}
    if(code===3&&/WoodCharcoal/.test(m.mat||''))return {...TRIM.ironblk}
    if(code===3&&/TrimCream|Kit_Cream/.test(m.mat||''))return {cell:0,col:[.86,.88,.90]}
  }
  return null
}
function v9TrimRemap(code,m){
  if(code!==1)return null
  const n=m.mat||''
  if(/RedDark|Oxblood|Burgundy/.test(n))return TRIM.green
  if(/Ochre|Terracotta|PaintYellow/.test(n))return TRIM.cream
  if(/WoodCharcoal/.test(n))return TRIM.cream
  if(/AwningGreen|FasciaGreen|SigGreenOff/.test(n))return TRIM.green
  if(/FasciaNavy|RoofSlate/.test(n))return TRIM.slate
  return null
}

class Acc{
  constructor(family){this.family=family;this.pos=[];this.nor=[];this.uv=[];this.tone=[];this.cell=[];this.data=[];this.fUV=[];this.tile=[];this.idx=[];this.count=0}
  add(mesh,F,xf,frames,force,tile=-1,code=0,tone=0){
    const fam=this.family,base=this.count
    const col=force?.col||mesh.col,cell=force?.cell??mesh.cell,spec=force?.spec??mesh.spec
    const glassOrGlow=fam==='glass'||fam==='glow'
    const pos=mesh.pos,nrm=mesh.nrm
    for(let i=0;i<pos.length;i+=3){
      const x=pos[i],y=pos[i+1],z=pos[i+2]
      const wx=F.T[0]+F.X[0]*x+F.Z[0]*z,wy=F.T[1]+y,wz=F.T[2]+F.X[2]*x+F.Z[2]*z
      let nx=F.X[0]*nrm[i]+F.Z[0]*nrm[i+2],ny=nrm[i+1],nz=F.X[2]*nrm[i]+F.Z[2]*nrm[i+2]
      const l=Math.hypot(nx,ny,nz)||1
      this.pos.push(wx,wy,wz);this.nor.push(nx/l,ny/l,nz/l)
      this.uv.push(spec,code)
      this.tone.push(col[0],col[1],col[2])
      this.cell.push(cell)
      this.data.push(glassOrGlow?dataCellAt(wx,wz,frames):(fam==='masonry'&&code>0?tone:0))
      const uv=facadeAt(wx,wy,wz,frames)
      this.fUV.push(uv[0],uv[1])
      this.tile.push(tile)
      this.count++
    }
    for(const id of mesh.idx)this.idx.push(base+id)
  }
  addDetail(m,F,bayCentreX,W,useV008=true,test=null,code=0,remap=null,tone=0){
    const fam=this.family,base=this.count
    const rm=remap&&fam==='trim'?(typeof remap==='function'?remap(code,m):remap[m.mat]):null
    const col=rm?rm.col:m.col,cell=rm?rm.cell:m.cell,spec=m.spec??0
    const glow=fam==='glow'
    const tile=useV008&&(fam==='masonry'||fam==='glass')&&Number.isFinite(m.tileCell)?m.tileCell:-1
    const pos=m.pos,nrm=m.nrm,xs=F.X,Zs=F.Z
    const put=vi=>{
      const x=pos[vi*3],y=pos[vi*3+1],z=pos[vi*3+2]
      const lx=bayCentreX+x
      const wx=F.T[0]+xs[0]*lx+Zs[0]*z,wy=F.T[1]+y,wz=F.T[2]+xs[2]*lx+Zs[2]*z
      const nx=xs[0]*nrm[vi*3]+Zs[0]*nrm[vi*3+2],ny=nrm[vi*3+1],nz=xs[2]*nrm[vi*3]+Zs[2]*nrm[vi*3+2]
      const l=Math.hypot(nx,ny,nz)||1
      this.pos.push(wx,wy,wz);this.nor.push(nx/l,ny/l,nz/l)
      this.uv.push(spec,code)
      this.tone.push(col[0],col[1],col[2])
      this.cell.push(cell)
      this.data.push(glow?m.dataCell:(fam==='masonry'&&code>0?tone:0))
      if(glow&&m.uv)this.fUV.push(m.uv[vi*2],m.uv[vi*2+1])
      else this.fUV.push(W/2+lx,y)
      this.tile.push(tile)
      return this.count++
    }
    if(!test){
      for(let vi=0;vi<pos.length/3;vi++)put(vi)
      for(const id of m.idx)this.idx.push(base+id)
      return
    }
    for(let t=0;t<m.idx.length;t+=3){
      const ia=m.idx[t],ib=m.idx[t+1],ic=m.idx[t+2]
      if(!test(t/3,ia,ib,ic))continue
      const p0=this.count
      put(ia);put(ib);put(ic)
      this.idx.push(p0,p0+1,p0+2)
    }
  }
  // Flat polygon (already clipped in block-local x,y with plane z) pushed
  // with the same masonry/glass attributes as addDetail.
  pushFlat(m,F,bayCentreX,W,tile,poly,nx,ny,nz,code=0,tone=0){
    const xs=F.X,Zs=F.Z,col=m.col,cell=m.cell,spec=m.spec??0
    const gx=xs[0]*nx+Zs[0]*nz,gy=ny,gz=xs[2]*nx+Zs[2]*nz
    const l=Math.hypot(gx,gy,gz)||1
    const base=this.count
    for(const p of poly){
      const lx=bayCentreX+p[0]
      this.pos.push(F.T[0]+xs[0]*lx+Zs[0]*p[2],F.T[1]+p[1],F.T[2]+xs[2]*lx+Zs[2]*p[2])
      this.nor.push(gx/l,gy/l,gz/l)
      this.uv.push(spec,code)
      this.tone.push(col[0],col[1],col[2])
      this.cell.push(cell)
      this.data.push(this.family==='masonry'&&code>0?tone:0)
      this.fUV.push(W/2+lx,p[1])
      this.tile.push(tile)
      this.count++
    }
    for(let k=1;k<poly.length-1;k++)this.idx.push(base,base+k,base+k+1)
  }
  geometry(){
    if(!this.count)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(this.tone,3))
    g.setAttribute('atlasCell',new T.Float32BufferAttribute(this.cell,1))
    g.setAttribute('dataCell',new T.Float32BufferAttribute(this.data,1))
    g.setAttribute('facadeUV',new T.Float32BufferAttribute(this.fUV,2))
    g.setAttribute('tileCell',new T.Float32BufferAttribute(this.tile,1))
    g.setIndex(this.count>65535?new T.Uint32BufferAttribute(this.idx,1):new T.Uint16BufferAttribute(this.idx,1))
    g.computeBoundingBox();g.computeBoundingSphere()
    return g
  }
}

// Build the nine chunk geometries (LOD0: 4 families, LOD1: 4 families,
// LOD2: one masonry silhouette) for chunk i from the active kit and plan.
export function buildKitChunk(i,kit=active?.kit,blocks=active?.byChunk?.[i]||[]){
  if(!kit||!blocks.length)return null
  const acc=[0,1,2].map(k=>Object.fromEntries((k===2?['masonry']:FAMILIES).map(f=>[f,new Acc(f)])))
  const frames=blocks.map(frameFor)
  const tileMap=active?.kit===kit&&active?.v008?active.v008.tileIndex:null
  let tris0=0,tris1=0,tris2=0
  // v009b interior rooms: only when both the v009 fronts and the rooms are
  // loaded. A room owns one v009 shop bay (blockId:bayIndex) of this chunk.
  const ints=active?.kit===kit&&active?.v009?activeInteriors():null
  const dKit0=active?.v009?.kit
  const interS=ints&&ints.kit
  const rowsV9=active?.v009?.byChunk?.[i]||[]
  const v9Keys=new Set(rowsV9.map(r=>roomKey(r)))
  const blockById=new Map(blocks.map(b=>[b.id,b]))
  const liveRooms=interS?(ints.byChunk?.[i]||[]).filter(r=>v9Keys.has(roomKey(r))&&blockById.has(r.blockId)&&interS.variants?.[r.variant]):[]
  const openingsByBlock=new Map()
  for(const r of liveRooms){
    const op=r.frontCut?.v007WallOpening
    if(!op)continue
    const list=openingsByBlock.get(r.blockId)||[]
    list.push({x0:r.bayCentreX+op.x0,x1:r.bayCentreX+op.x1,y0:op.z0,y1:op.z1,outMin:op.outMin,outMax:op.outMax})
    openingsByBlock.set(r.blockId,list)
  }
  const cutAcc=[0,1].map(()=>Object.fromEntries(FAMILIES.map(f=>[f,new Acc(f)])))
  const wallAcc=[0,1].map(()=>({masonry:new Acc('masonry'),glass:new Acc('glass')}))
  const roomAcc=[0,1].map(()=>Object.fromEntries(['masonry','trim','glass','glow'].map(f=>[f,new Acc(f)])))
  const roomPoints=[]
  let cutWallTris=0,restoreTris=0,roomRows=0
  for(let bi=0;bi<blocks.length;bi++){
    const b=blocks[bi],piece=kit.assets[b.asset]
    if(!piece)throw new Error('v007 placement uses unknown asset: '+b.asset)
    const F=blockFrame(b),fr=frames[bi]
    const openings=openingsByBlock.get(b.id)
    const code=districtSurfaceCode(b),bTone=Number.isFinite(b.tone)?b.tone:0
    for(const lod of [0,1]){
      const L=piece.lods[lod]
      if(!L)continue
      for(const [fam,group] of Object.entries(L.families)){
        const a=acc[lod][fam]
        if(!a)continue
        for(const m of group.meshes){
          let tile=tileMap&&Number.isFinite(tileMap[m.mat])?tileMap[m.mat]:-1
          let force=null,mat=m
          if(code>0){
            if(fam==='masonry'){
              // Without the v008 pages loaded (unit-test legacy path) the kit
              // keeps its legacy -1 tile cells; district tiles need v008.
              if(tileMap){
                const o=kitMasonryOverride(code,b,m)
                if(o){tile=o.tile;force={col:o.col,cell:o.cell,spec:o.spec};mat={...m,col:o.col,cell:o.cell,spec:o.spec}}
                else if((tile===2||tile===3)&&code>1.5){
                  const col=code===2?[.72,.74,.78]:[.76,.78,.81]
                  force={col,spec:m.spec};mat={...m,col,spec:m.spec}
                }
              }
            }else if(fam==='trim'){
              const o=kitTrimOverride(code,m)
              if(o){force={col:o.col,cell:o.cell,spec:m.spec};mat={...m,col:o.col,cell:o.cell,spec:m.spec}}
            }
          }
          if(openings&&(fam==='masonry'||fam==='glass')){
            // Clip the v007 front wall around each room opening: outside pieces
            // stay in the chunk wall, the removed piece waits in the restore
            // overlay so the far view keeps the full original wall.
            const keep=acc[lod][fam],restore=wallAcc[lod][fam]
            const pos=m.pos,nrm=m.nrm
            for(let t=0;t<m.idx.length;t+=3){
              const ia=m.idx[t],ib=m.idx[t+1],ic=m.idx[t+2]
              const A=[pos[ia*3],pos[ia*3+1],pos[ia*3+2]],B=[pos[ib*3],pos[ib*3+1],pos[ib*3+2]],C=[pos[ic*3],pos[ic*3+1],pos[ic*3+2]]
              const zmin=Math.min(A[2],B[2],C[2]),zmax=Math.max(A[2],B[2],C[2])
              const nx=(nrm[ia*3]+nrm[ib*3]+nrm[ic*3])/3,ny=(nrm[ia*3+1]+nrm[ib*3+1]+nrm[ic*3+1])/3,nz=(nrm[ia*3+2]+nrm[ib*3+2]+nrm[ic*3+2])/3
              // The v007 front wall sits at z 0..0.22 on houses and 0.30-0.42 m
              // behind the frame plane on the city office blocks; anything
              // deeper than 0.5 m behind the plane is the interior/back wall.
              const cutOps=openings.filter(op=>zmin>=op.outMin-0.45-1e-6&&zmax<=op.outMax+1e-6)
              const before=keep.idx.length
              if(!cutOps.length)keep.pushFlat(mat,F,0,b.w,tile,[A,B,C],nx,ny,nz,code,bTone)
              else{
                const det=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])
                const zAt=p=>{
                  if(Math.abs(det)<1e-9)return (A[2]+B[2]+C[2])/3
                  const u=((p[0]-A[0])*(C[1]-A[1])-(p[1]-A[1])*(C[0]-A[0]))/det
                  const v=((B[0]-A[0])*(p[1]-A[1])-(B[1]-A[1])*(p[0]-A[0]))/det
                  return A[2]+u*(B[2]-A[2])+v*(C[2]-A[2])
                }
                let pieces=[[[A[0],A[1]],[B[0],B[1]],[C[0],C[1]]]]
                const removed=[]
                for(const op of cutOps){
                  const next=[]
                  for(const pc of pieces){
                    const r=subtractRect(pc,op)
                    for(const o of r.outside)next.push(o)
                    if(r.inside)removed.push(r.inside)
                  }
                  pieces=next
                }
                for(const pc of pieces)keep.pushFlat(mat,F,0,b.w,tile,pc.map(p=>[p[0],p[1],zAt(p)]),nx,ny,nz,code,bTone)
                for(const pc of removed){
                  restore.pushFlat(mat,F,0,b.w,tile,pc.map(p=>[p[0],p[1],zAt(p)]),nx,ny,nz,code,bTone)
                  cutWallTris+=pc.length-2
                }
              }
              const added=(keep.idx.length-before)/3
              if(lod===0)tris0+=added;else tris1+=added
            }
            continue
          }
          a.add(m,F,fr,frames,force,tile,code,bTone)
          if(lod===0)tris0+=m.tris;else tris1+=m.tris
        }
      }
    }
    // LOD2: LOD1 silhouette merged into one masonry mesh with the average tone
    // colour of each mesh (same rule as the LDN1 pack builder).
    const L1=piece.lods[1]||piece.lods[0]
    for(const [fam,group] of Object.entries(L1.families)){
      for(const m of group.meshes){
        acc[2].masonry.add(m,F,fr,frames,{col:m.col,cell:masonryCell(kit,m.col),spec:0.07},-1)
        tris2+=m.tris
      }
    }
  }
  // v009 street-level detail fronts (shopfronts, awnings, entrances, shutters,
  // loading bays): merge into the same 4 LOD0/LOD1 family accumulators so they
  // add zero extra draw calls, materials, or textures.
  let detailRows=0
  if(active?.kit===kit&&active?.v009?.byChunk?.[i]?.length){
    const dKit=active.v009.kit,byId=new Map(blocks.map(b=>[b.id,b]))
    const useV008=!!active.v008
    for(const row of active.v009.byChunk[i]){
      const b=byId.get(row.blockId)
      if(!b)continue
      const piece=dKit.variants?.[row.variant]
      if(!piece)continue
      const F=blockFrame(b),W=b.w
      const blockCode=districtSurfaceCode(b),officeFront=blockCode===2||blockCode===3
      const bTone=Number.isFinite(b.tone)?b.tone:0
      const remap=blockCode===1?v9TrimRemap:null
      const bayKey=roomKey(row)
      const room=interS&&v9Keys.has(bayKey)?ints.byKey.get(bayKey):null
      const boxes=room?.frontCut?.v009Silhouettes?.boxes
      for(const lod of [0,1]){
        const L=piece.lods?.[lod]
        if(!L)continue
        for(const [fam,group] of Object.entries(L.families)){
          const a=acc[lod][fam]
          const c=cutAcc[lod][fam]
          if(!a)continue
          for(const m of group.meshes){
            if(!room||!boxes){
              // City / Canary: the procedural lobby front replaces the v009
              // shopfront/warehouse row; the base asset glass shows instead.
              if(officeFront)continue
              a.addDetail(m,F,row.bayCentreX,W,useV008,null,blockCode,remap,bTone)
              if(lod===0)tris0+=m.tris;else tris1+=m.tris
              continue
            }
            if(officeFront){
              // Keep room geometry and restore overlays intact for the existing
              // room tests, but the base lobby front covers the shopfront bay.
              if(fam==='glow'||fam==='trim'){
                c.addDetail(m,F,row.bayCentreX,W,useV008,null,blockCode,null,bTone)
                restoreTris+=m.tris
                continue
              }
              a.addDetail(m,F,row.bayCentreX,W,useV008,null,blockCode,null,bTone)
              if(lod===0)tris0+=m.tris;else tris1+=m.tris
              continue
            }
            // Room bay front rule: drop the bay glow panes and the flat
            // silhouette trim triangles from the live front; they move to the
            // restore overlay that returns past the room cull distance.
            if(fam==='glow'){
              c.addDetail(m,F,row.bayCentreX,W,useV008,null,blockCode,remap,bTone)
              if(lod===0)restoreTris+=m.tris;else restoreTris+=m.tris
              continue
            }
            if(fam==='trim'){
              const pos=m.pos
              const inBox=(ti,ia,ib,ic)=>triInBoxes(
                [pos[ia*3],pos[ia*3+1],pos[ia*3+2]],
                [pos[ib*3],pos[ib*3+1],pos[ib*3+2]],
                [pos[ic*3],pos[ic*3+1],pos[ic*3+2]],boxes)
              const before0=c.idx.length,before1=a.idx.length
              a.addDetail(m,F,row.bayCentreX,W,useV008,(ti,ia,ib,ic)=>!inBox(ti,ia,ib,ic),blockCode,remap,bTone)
              c.addDetail(m,F,row.bayCentreX,W,useV008,(ti,ia,ib,ic)=>inBox(ti,ia,ib,ic),blockCode,remap,bTone)
              const kept=(a.idx.length-before1)/3,cutT=(c.idx.length-before0)/3
              if(lod===0)tris0+=kept;else tris1+=kept
              restoreTris+=cutT
              continue
            }
            a.addDetail(m,F,row.bayCentreX,W,useV008,null,blockCode,remap,bTone)
            if(lod===0)tris0+=m.tris;else tris1+=m.tris
          }
        }
      }
      detailRows++
      const kitRoom=room?interS.variants?.[room.variant]:null
      if(kitRoom){
        // Room body: LOD0 full room, LOD1 shell only, merged into the same
        // four LDN1 families; same bay transform as the v009 row.
        for(const lod of [0,1]){
          const L=kitRoom.lods?.[String(lod)]||kitRoom.lods?.[lod]
          if(!L)continue
          const target=roomAcc[lod]
          for(const [fam,group] of Object.entries(L.families)){
            const a=target[fam]
            if(!a)continue
            for(const m of group.meshes)a.addDetail(m,F,row.bayCentreX,W,useV008,null,blockCode,null,bTone)
          }
        }
        const lamp=kitRoom.lamp||{x:0,y:1.4}
        const lx=row.bayCentreX+(lamp.x||0)
        const z0=kitRoom.front_y??kitRoom.frontY??-0.1
        roomPoints.push({x:F.T[0]+F.X[0]*lx+F.Z[0]*z0,y:F.T[1]+(lamp.y||1.4),z:F.T[2]+F.X[2]*lx+F.Z[2]*z0})
        roomRows++
      }
    }
  }
  // Procedural architecture overlay (owned lane, src/london-architecture.js):
  // deep window surrounds, balconettes, storey bands, roofline parapets,
  // roof stacks, hanging signs and infill fronts for the empty v009 bays.
  // Merged into the same four family geometries below: zero extra draw calls.
  let arch=null
  if(active?.kit===kit){
    const v9=active.v009
    arch=buildV007Architecture({chunk:i,blocks,kit,
      v009:v9?{placed:v9.byChunk?.[i]||[],unplaced:v9.unplacedByChunk?.[i]||[]}:null,
      useV008:!!active.v008})
  }
  const lods=acc.map((g,k)=>{
    const out={}
    for(const [fam,a] of Object.entries(g)){const geo=a.geometry();if(geo)out[fam]=geo}
    if(arch&&k<2){
      for(const [fam,xg] of Object.entries(arch.lods[k]||{}))out[fam]=mergeArchGeometry(out[fam]||null,xg)
    }
    return out
  })
  const geoMap=arr=>arr.map(g=>{
    const out={}
    for(const [fam,a] of Object.entries(g)){const geo=a.geometry();if(geo)out[fam]=geo}
    return out
  })
  return {chunk:i,blocks:blocks.length,detailRows,roomRows,cutRows:roomRows,lods,
    tris:{lod0:tris0,lod1:tris1,lod2:tris2},
    arch:arch?{tris:arch.tris,infillTris:arch.infillTris}:null,
    interior:{
      room:geoMap(roomAcc),
      cut:geoMap(cutAcc),
      wall:geoMap(wallAcc),
      points:roomPoints,
      restoreTris,
      cutWallTris,
    }}
}

// Merge a family's base, room, cut and wall geometries into one vertex buffer.
// All states share the same vertices; visible() switches the active index list
// (base, restore overlay, room LOD0 or room LOD1) with drawRange, so the rooms
// add zero meshes, zero materials and zero draw calls to the chunk's four
// families. The four family draws already in the chunk carry every state.
function concatIndices(parts){
  const list=parts.filter(Boolean)
  let n=0
  for(const a of list)n+=a.length
  const out=new Uint32Array(n)
  let o=0
  for(const a of list){out.set(a,o);o+=a.length}
  return out
}
function composeInteriorGeo(parts){
  const list=[]
  for(const [name,geo] of Object.entries(parts))if(geo)list.push([name,geo])
  if(!list.length)return null
  const names=Object.keys(list[0][1].attributes)
  let vTotal=0,totalTris=0
  for(const [,g] of list){vTotal+=g.attributes.position.count;totalTris+=g.index.count/3}
  const arr={}
  for(const n of names){const a=list[0][1].attributes[n];arr[n]={data:new Float32Array(vTotal*a.itemSize),itemSize:a.itemSize}}
  const partIdx={}
  let vOff=0
  for(const [name,g] of list){
    for(const n of names){const a=g.attributes[n];arr[n].data.set(a.array,vOff*a.itemSize)}
    const src=g.index.array,idx=new Uint32Array(src.length)
    for(let i=0;i<src.length;i++)idx[i]=Number(src[i])+vOff
    partIdx[name]=idx
    vOff+=g.attributes.position.count
  }
  const states={
    base:partIdx.base||new Uint32Array(0),
    restore:concatIndices([partIdx.wall,partIdx.cut,partIdx.base]),
    room0:concatIndices([partIdx.base,partIdx.room0]),
    room1:concatIndices([partIdx.base,partIdx.room1]),
  }
  // Pack all four states into one index buffer and select them with
  // drawRange. This keeps switching states between the mirror and main passes
  // free of index buffer re-uploads.
  const order=['base','restore','room0','room1']
  let packed=0
  for(const name of order)packed+=states[name].length
  const idxArr=new Uint32Array(packed),ranges={}
  let off=0
  for(const name of order){
    idxArr.set(states[name],off)
    ranges[name]={start:off,count:states[name].length}
    off+=states[name].length
  }
  const geo=new T.BufferGeometry()
  for(const n of names)geo.setAttribute(n,new T.BufferAttribute(arr[n].data,arr[n].itemSize))
  const idxAttr=new T.BufferAttribute(idxArr,1)
  geo.setIndex(idxAttr)
  geo.setDrawRange(ranges.base.start,ranges.base.count)
  geo.computeBoundingBox();geo.computeBoundingSphere()
  return {geo,idxArr,idxAttr,states,ranges,totalTris}
}

// Swap the grey-box chunk meshes of chunks 15-41 for the v007 kit. Returns a
// small summary; safe to call once from the CityWorld constructor.
export function applyKitCity(city){
  const a=active
  if(!a||!city||!city.root||!city.mats)return null
  if(city.kit)return null                      // already applied
  const plan=a.plan
  const first=plan?.range?.firstChunk??15,last=plan?.range?.lastChunk??41
  const summary={chunks:0,blocks:0,detailRows:0,roomRows:0,interiorDraws:0,restoreTris:0,cutWallTris:0,archTris:0,archInfillTris:0,openChunks:[],tris:{lod0:0,lod1:0,lod2:0},draws:0,replacedGrey:0,skipped:[]}
  const ints=activeInteriors()
  if(ints)a.interiorsCull=ints.cull
  for(let i=first;i<=last;i++){
    const blocks=a.byChunk[i]||[]
    const rec=city.chunks?.[i]
    if(!rec)continue
    if(typeof packChunk==='function'&&packChunk(i)){summary.skipped.push(i);continue}
    // Remove only the generated grey-box meshes of this chunk. Chunks with no
    // kit blocks (26 tunnel mouth, 41 loop seam) stay open.
    for(let k=0;k<3;k++){
      const keep=[]
      for(const mesh of rec.groups[k]||[]){
        if(mesh.name&&mesh.name.startsWith('City ')){
          city.root.remove(mesh)
          city.triangles-=mesh.geometry.index?mesh.geometry.index.count/3:0
          city.drawables--
          summary.replacedGrey++
        }else keep.push(mesh)
      }
      rec.groups[k]=keep
    }
    const built=blocks.length?buildKitChunk(i,a.kit,blocks):null
    if(!built){summary.openChunks.push(i);continue}
    const box=new T.Box3()
    for(let k=0;k<3;k++)for(const [fam,g] of Object.entries(built.lods[k])){
      if(k===0&&g.boundingBox)box.union(g.boundingBox)
      summary.tris['lod'+k]+=g.index.count/3
    }
    if(!box.isEmpty())rec.box=box
    const hasRooms=!!(built.interior&&built.interior.points.length)
    // v009b room LOD0/LOD1 + restore overlay are merged into the same four
    // LDN1 family meshes as the chunk. LOD1 only needs the restore overlay and
    // the small room1 masonry shell (room LOD0 is only reachable at <= 18 m).
    const I=hasRooms?{cull:{...(a.interiorsCull||{lod0MaxMetres:18,lod1MaxMetres:45,cullMetres:45})},
      points:built.interior.points,rooms:built.roomRows,states:[new Map(),new Map()],
      lastState:['base','base'],
      setState(lod,state){
        if(this.lastState[lod]===state)return
        const map=this.states[lod]
        if(!map.size)return
        this.lastState[lod]=state
        for(const S of map.values()){
          const r=S.ranges?.[state]||S.ranges?.base
          if(r)S.mesh.geometry.setDrawRange(r.start,r.count)
        }
      }}:null
    for(let k=0;k<3;k++){
      const fams=new Set(Object.keys(built.lods[k]))
      let interiorForLod=null
      if(I&&k<2){
        interiorForLod={
          wall:built.interior.wall[k]||{},cut:built.interior.cut[k]||{},
          room0:k===0?(built.interior.room[0]||{}):{},room1:built.interior.room[1]||{},
        }
        for(const part of Object.values(interiorForLod))for(const fam of Object.keys(part))fams.add(fam)
      }
      for(const fam of fams){
        const base=built.lods[k][fam]||null
        const composed=interiorForLod?composeInteriorGeo({wall:interiorForLod.wall[fam],cut:interiorForLod.cut[fam],base,room0:interiorForLod.room0[fam],room1:interiorForLod.room1[fam]}):null
        const geometry=composed?composed.geo:base
        if(!geometry)continue
        const mesh=new T.Mesh(geometry,city.mats[fam])
        mesh.name=`London v007 ${i} LOD${k} ${fam}`
        mesh.userData.own=true
        mesh.userData.family=fam
        mesh.visible=false
        city.root.add(mesh)
        rec.groups[k].push(mesh)
        city.triangles+=composed?composed.totalTris:(base?base.index.count/3:0)
        city.drawables++
        summary.draws++
        if(composed)I.states[k].set(fam,{mesh,idxArr:composed.idxArr,idxAttr:composed.idxAttr,states:composed.states,ranges:composed.ranges})
      }
    }
    if(I)rec.interior=I
    if(hasRooms){
      summary.roomRows+=built.roomRows
      summary.restoreTris+=built.interior.restoreTris
      summary.cutWallTris+=built.interior.cutWallTris
    }
    summary.chunks++
    summary.blocks+=blocks.length
    summary.detailRows+=built.detailRows||0
    if(built.arch){
      summary.archTris+=(built.arch.tris.lod0||0)+(built.arch.tris.lod1||0)
      summary.archInfillTris+=built.arch.infillTris||0
    }
  }
  applyV001Architecture(city,a,summary)
  mountAccuCitiesBackground(city)
  city.kit=summary
  return summary
}

// v001 terraces (chunks 0-14, including the Half Light benchmark block): add
// stone window surrounds, first-floor balconettes, cornices, dentils, parapet
// piers, dormers, party pilasters, drainpipes, hanging signs and fascia
// ledges. Merge into the existing packed LDN1 mesh per family so the draw
// call count stays the same. No-op when the real pack is not loaded (tests).
function applyV001Architecture(city,a,summary){
  const pack=activePack()
  if(!pack?.chunks)return
  const useV008=!!a.v008
  for(let i=0;i<=14;i++){
    const blocks=(pack.manifest?.chunkTable?.[i]?.blocks||[]).filter(b=>b.kind==='terrace')
    if(!blocks.length)continue
    const rec=city.chunks?.[i]
    if(!rec)continue
    // Replace the old v005 ground-floor card mesh with the merged real
    // shopfront geometry. v005 spill/halo glow stays (it still lights the
    // pavement in front of the same bays).
    for(let k=0;k<2;k++){
      const arr=rec.extras?.[k]
      if(!arr)continue
      for(let n=arr.length-1;n>=0;n--){
        const m=arr[n]
        if(m.userData?.family!=='shop_opaque')continue
        const g=m.geometry
        const tris=g?.index?g.index.count/3:(g?.attributes?.position?g.attributes.position.count/3:0)
        if(m.parent)m.parent.remove(m)
        if(g?.dispose)g.dispose()
        arr.splice(n,1)
        city.triangles-=tris
        city.drawables=Math.max(0,city.drawables-1)
        summary.v005ShopCardsRemoved=(summary.v005ShopCardsRemoved||0)+1
      }
    }
    const built=buildV001Architecture({chunk:i,blocks,useV008})
    for(const lod of [0,1]){
      for(const [fam,xg] of Object.entries(built.lods[lod]||{})){
        const mesh=(rec.groups?.[lod]||[]).find(m=>m.userData?.family===fam&&!String(m.name||'').startsWith('London v007 '))
        if(!mesh)continue
        const old=mesh.geometry
        const merged=mergeArchGeometry(old,xg)
        mesh.geometry=merged
        if(old&&old!==merged&&old.dispose)old.dispose()
        if(rec.box&&merged.boundingBox)rec.box.union(merged.boundingBox)
        const added=archTriangles(xg)
        city.triangles+=added
        summary.archTris+=added
      }
    }
  }
}
