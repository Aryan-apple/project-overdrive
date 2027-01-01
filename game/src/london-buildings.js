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
  active={kit,plan,byChunk}
  return active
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

class Acc{
  constructor(family){this.family=family;this.pos=[];this.nor=[];this.uv=[];this.tone=[];this.cell=[];this.data=[];this.fUV=[];this.tile=[];this.idx=[];this.count=0}
  add(mesh,F,xf,frames,force,tile=-1){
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
      this.uv.push(spec,0)
      this.tone.push(col[0],col[1],col[2])
      this.cell.push(cell)
      this.data.push(glassOrGlow?dataCellAt(wx,wz,frames):0)
      const uv=facadeAt(wx,wy,wz,frames)
      this.fUV.push(uv[0],uv[1])
      this.tile.push(tile)
      this.count++
    }
    for(const id of mesh.idx)this.idx.push(base+id)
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
  for(let bi=0;bi<blocks.length;bi++){
    const b=blocks[bi],piece=kit.assets[b.asset]
    if(!piece)throw new Error('v007 placement uses unknown asset: '+b.asset)
    const F=blockFrame(b),fr=frames[bi]
    for(const lod of [0,1]){
      const L=piece.lods[lod]
      if(!L)continue
      for(const [fam,group] of Object.entries(L.families)){
        const a=acc[lod][fam]
        if(!a)continue
        for(const m of group.meshes){
          const tile=tileMap&&Number.isFinite(tileMap[m.mat])?tileMap[m.mat]:-1
          a.add(m,F,fr,frames,null,tile)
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
  // Procedural architecture overlay (owned lane, src/london-architecture.js):
  // deep window surrounds, balconettes, storey bands, roofline parapets,
  // roof stacks, hanging signs and infill fronts. Merged into the same four
  // family geometries below: zero extra draw calls.
  let arch=null
  if(active?.kit===kit){
    arch=buildV007Architecture({chunk:i,blocks,kit,v009:null,useV008:!!active.v008})
  }
  const lods=acc.map((g,k)=>{
    const out={}
    for(const [fam,a] of Object.entries(g)){const geo=a.geometry();if(geo)out[fam]=geo}
    if(arch&&k<2){
      for(const [fam,xg] of Object.entries(arch.lods[k]||{}))out[fam]=mergeArchGeometry(out[fam]||null,xg)
    }
    return out
  })
  return {chunk:i,blocks:blocks.length,lods,tris:{lod0:tris0,lod1:tris1,lod2:tris2},
    arch:arch?{tris:arch.tris,infillTris:arch.infillTris}:null}
}

// Swap the grey-box chunk meshes of chunks 15-41 for the v007 kit. Returns a
// small summary; safe to call once from the CityWorld constructor.
export function applyKitCity(city){
  const a=active
  if(!a||!city||!city.root||!city.mats)return null
  if(city.kit)return null                      // already applied
  const plan=a.plan
  const first=plan?.range?.firstChunk??15,last=plan?.range?.lastChunk??41
  const summary={chunks:0,blocks:0,archTris:0,archInfillTris:0,openChunks:[],tris:{lod0:0,lod1:0,lod2:0},draws:0,replacedGrey:0,skipped:[]}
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
      const mesh=new T.Mesh(g,city.mats[fam])
      mesh.name=`London v007 ${i} LOD${k} ${fam}`
      mesh.userData.own=true
      mesh.userData.family=fam
      mesh.visible=false
      city.root.add(mesh)
      rec.groups[k].push(mesh)
      if(k===0&&g.boundingBox)box.union(g.boundingBox)
      city.triangles+=g.index.count/3
      city.drawables++
      summary.draws++
      summary.tris['lod'+k]+=g.index.count/3
    }
    if(!box.isEmpty())rec.box=box
    summary.chunks++
    summary.blocks+=blocks.length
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
