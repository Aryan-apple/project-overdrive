// London street-level detail kit v009 importer (Chat 7 lane).
// Reads the geometry-only GLBs in assets/london/v009/exports (original work,
// built by assets/london/v009/src/build_v009.py) and writes:
//   public/london/v009/detail-kit.json   runtime kit (same mesh shape as v007
//                                        building-kit.json, plus glow pane tone)
//   public/london/v009/manifest.json     runtime material map + variant table
//   public/london/v009/exports/*.glb     the 28 source GLBs, copied beside it
// No src/ edits. The runtime (chat 13) reads detail-kit.json + placements.json.
//
// Material map: every GLB material name resolves to one runtime family:
//   masonry -> v008 page tile cell (0..5), tileCell = cell
//   glass   -> v008 page tile cell (4 = glass_grid, unused by v009 for now)
//   trim    -> v001 trim atlas cell; new M_V009_* names map to an existing v001
//              trim material so the runtime colour matches the rest of the kit
//   glow    -> M_GlassLit, trim cell 8; each lit pane gets dataCell = tone
// Mesh shape per variant/LOD:
//   {family, tris, meshes:[{mat, runtimeMat, family, cell, spec, col, col255,
//    tileCell, tris, pos, nrm, idx, uv? (glow only), dataCell? (glow), baySlot?}]}
// Non-glow meshes are grouped per (family, material); glow meshes are split per
// connected face island (one island = one lit pane card / fanlight / lamp pane)
// so every pane can carry its own shader bay slot UV and dataCell tone.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE=path.dirname(fileURLToPath(import.meta.url))
const GAME=path.resolve(HERE,'../..')
const ASSETS=path.resolve(GAME,'../assets/london/v009')
const PUB=path.join(GAME,'public/london/v009')
const OUT=path.join(PUB,'exports')
const BAY=1.45

const man=JSON.parse(fs.readFileSync(path.join(ASSETS,'manifest.json'),'utf8'))
const v008=JSON.parse(fs.readFileSync(path.join(GAME,'public/london/v008/manifest.json'),'utf8'))
const v001=JSON.parse(fs.readFileSync(path.join(GAME,'public/london/v001/manifest.json'),'utf8'))
fs.mkdirSync(OUT,{recursive:true})

// ---------------------------------------------------------------- material map
const r4=x=>Math.round(x*10000)/10000
const materials={}
const errors=[]
for(const [name,rec] of Object.entries(man.materials)){
  const rgb=rec.colour, col=rgb.map(c=>r4(c/255))
  if(name.startsWith('M_V008_')){
    const vm=v008.materials[name]
    if(!vm){errors.push('no v008 manifest material '+name);continue}
    const fam=vm.family==='glass'?'glass':'masonry'
    materials[name]={family:fam,cell:vm.cell,spec:.07,col,col255:rgb,
      runtimeMat:name,tileCell:vm.cell,v008:true,
      page:{set:'v008',tile:vm.tile,tileMetres:vm.tileMetres},
      roughness:rec.roughness}
  }else if(name==='M_GlassLit'){
    materials[name]={family:'glow',cell:8,spec:0,col,col255:rgb,runtimeMat:name,tileCell:-1,
      glow:{hash:'london-surface storey<1.05 ? .58 : .37',bayMetres:BAY},
      roughness:rec.roughness}
  }else{
    const rt=man.runtime_trim_from[name]||name
    const tm=v001.materials[rt]
    if(!tm||!Number.isFinite(tm.trimCell)){
      errors.push('no v001 trim material '+rt+' for '+name);continue
    }
    const tc=tm.colour||rgb
    materials[name]={family:'trim',cell:tm.trimCell,spec:tm.spec??.2,
      col:tc.map(c=>r4(c/255)),col255:tc,runtimeMat:rt,tileCell:-1,
      newV009:!!man.runtime_trim_from[name],roughness:rec.roughness}
  }
}
if(errors.length)throw new Error('material map errors: '+errors.join(' | '))

// ---------------------------------------------------------------- GLB reader
function readGLB(file){
  const buf=fs.readFileSync(file)
  if(buf.toString('ascii',0,4)!=='glTF')throw new Error('not GLB: '+file)
  const total=buf.readUInt32LE(8)
  let off=12,json=null,bin=null
  while(off<total){
    const len=buf.readUInt32LE(off),typ=buf.readUInt32LE(off+4)
    const data=buf.subarray(off+8,off+8+len)
    if(typ===0x4E4F534A)json=JSON.parse(data.toString('utf8').replace(/\0+$/,''))
    else if(typ===0x004E4942)bin=data
    off+=8+len
  }
  if(!json||!bin)throw new Error('missing JSON/BIN chunk: '+file)
  const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
  const NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
  const acc=i=>{
    const a=json.accessors[i],bv=json.bufferViews[a.bufferView]
    const T=CT[a.componentType],n=NC[a.type]
    const start=(bv.byteOffset||0)+(a.byteOffset||0)
    const stride=bv.byteStride||0
    if(stride&&stride!==n*T.BYTES_PER_ELEMENT){
      const out=new Float64Array(a.count*n)
      for(let k=0;k<a.count;k++){
        const s=start+k*stride
        for(let c=0;c<n;c++)out[k*n+c]=bin[s+c*T.BYTES_PER_ELEMENT]!==undefined?new T(bin.buffer,bin.byteOffset+s,c*T.BYTES_PER_ELEMENT,1)[0]:0
      }
      return {arr:out,count:a.count,n}
    }
    return {arr:new T(bin.buffer,bin.byteOffset+start,a.count*n),count:a.count,n}
  }
  const prims=[]
  for(const node of json.nodes||[]){
    if(node.mesh===undefined)continue
    const mesh=json.meshes[node.mesh]
    const mat4=node.matrix
    for(const p of mesh.primitives){
      if(p.mode!==undefined&&p.mode!==4)throw new Error('non-triangle primitive in '+file)
      const P=acc(p.attributes.POSITION),N=acc(p.attributes.NORMAL),UV=acc(p.attributes.TEXCOORD_0)
      const idx=p.indices!==undefined?acc(p.indices).arr:null
      const matName=json.materials[p.material].name
      prims.push({P,N,UV,idx,matName})
    }
  }
  return {json,prims}
}

// ------------------------------------------------- glow islands per face
function splitIslands(tris){
  // tris: [{p:[3][3], n:[3][3], uv:[3][2]}]
  // weld vertices by rounded (pos,uv) so triangles of one flat face share ids
  const key=([p,n,uv])=>p.map(v=>Math.round(v*1000)).join(',')+'|'+uv.map(v=>Math.round(v*1000)).join(',')
  const parent=new Map()
  const find=a=>{while(parent.get(a)!==a){parent.set(a,parent.get(parent.get(a)));a=parent.get(a)}return a}
  const union=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent.set(a,b)}
  const tkeys=[]
  for(const t of tris){
    const ks=[0,1,2].map(i=>key([t.p[i],t.n[i],t.uv[i]]))
    for(const k of ks)if(!parent.has(k))parent.set(k,k)
    union(ks[0],ks[1]);union(ks[1],ks[2])
    tkeys.push(ks)
  }
  const groups=new Map()
  tris.forEach((t,i)=>{
    const root=find(tkeys[i][0])
    if(!groups.has(root))groups.set(root,[])
    groups.get(root).push(t)
  })
  return [...groups.values()]
}

function buildMesh(tris,base,uv){
  // dedupe vertices inside one mesh (pos/nrm/uv 3 decimals)
  const map=new Map(),pos=[],nrm=[],uvs=[],idx=[]
  for(const t of tris){
    for(let i=0;i<3;i++){
      const k=[t.p[i],t.n[i],t.uv[i]].flat().map(v=>Math.round(v*1000)).join(',')
      let id=map.get(k)
      if(id===undefined){
        id=pos.length/3;map.set(k,id)
        pos.push(...t.p[i].map(v=>Math.round(v*1000)/1000))
        nrm.push(...t.n[i].map(v=>Math.round(v*1000)/1000))
        if(uv)uvs.push(...t.uv[i].map(v=>Math.round(v*1000)/1000))
      }
      idx.push(id)
    }
  }
  const m={...base,tris:tris.length,pos,nrm,idx}
  if(uv)m.uv=uvs
  return m
}

// ---------------------------------------------------------------- import
const kit={version:'v009',source:'assets/london/v009 (original work, Blender 5.3.1)',
  licence:'Original PROJECT OVERDRIVE asset',bay:BAY,grid:0.1,units:'metres',
  frame:{x:'across bay, centred on 0',y:'up, base at 0 (glTF +Y)',z:'out from wall toward road, wall plane z=0 (glTF +Z)',
    blender:'x across, y=-z_gltf (front -Y), z=y_gltf'},
  materials,variants:{},totals:{}}
let tot0=0,tot1=0,glowPanels=0,lit0=0,lit1=0
const rtMan={version:'v009',materials,variants:{},totals:{}}

for(const V of man.variants){
  const rec={name:V.name,kind:V.kind,width:V.width,tag:V.tag,lods:[]}
  for(const L of V.lods){
    const glb=readGLB(path.join(ASSETS,'exports',L.file))
    const byMat=new Map()
    for(const pr of glb.prims){
      const cnt=(pr.idx?pr.idx.length:pr.P.count)/3
      const tris=[]
      for(let k=0;k<cnt;k++){
        const ia=[0,1,2].map(j=>pr.idx?pr.idx[k*3+j]:k*3+j)
        const g=i=>({p:[pr.P.arr[i*3],pr.P.arr[i*3+1],pr.P.arr[i*3+2]],
          n:[pr.N.arr[i*3],pr.N.arr[i*3+1],pr.N.arr[i*3+2]],
          uv:[pr.UV.arr[i*2],1-pr.UV.arr[i*2+1]]})   // glTF UV v is top-down; shader facadeUV.y = height (Blender z)
        // glTF triangle winding is CCW front face; positions are already glTF +Y up
        tris.push({p:ia.map(i=>g(i).p),n:ia.map(i=>g(i).n),uv:ia.map(i=>g(i).uv)})
      }
      if(!byMat.has(pr.matName))byMat.set(pr.matName,[])
      byMat.get(pr.matName).push(...tris)
    }
    const families={}
    const addMesh=(fam,m)=>{
      if(!families[fam])families[fam]={family:fam,tris:0,meshes:[]}
      families[fam].meshes.push(m);families[fam].tris+=m.tris
    }
    let triangles=0
    for(const [matName,tris] of byMat){
      const mm=materials[matName]
      if(!mm)throw new Error('unmapped material '+matName+' in '+L.file)
      const base={mat:matName,runtimeMat:mm.runtimeMat,family:mm.family,cell:mm.cell,
        spec:mm.spec,col:mm.col,col255:mm.col255,tileCell:mm.tileCell}
      if(mm.family==='glow'){
        const islands=splitIslands(tris).map(ts=>{
          const top=ts[0]
          // slot from GLB UV.x bay cell; storey from centre height
          const us=ts.flatMap(t=>t.uv.map(u=>u[0]))
          const ys=ts.flatMap(t=>t.p.map(p=>p[1]))
          const slot=Math.floor(Math.min(...us)/BAY)
          const storey=((Math.min(...ys)+Math.max(...ys))/2)>=2.9?1:0
          const tone=(storey?man.lit_tone_map.storey1:man.lit_tone_map.storey0)[String(slot)]
          if(tone===undefined)throw new Error('no tone for storey '+storey+' slot '+slot+' in '+L.file)
          if(Math.min(...us)<slot*BAY-1e-3||Math.max(...us)>(slot+1)*BAY+1e-3)
            throw new Error('glow pane crosses bay cell in '+L.file)
          return {ts,slot,storey,tone,cy:(Math.min(...ys)+Math.max(...ys))/2,cx:us.reduce((a,b)=>a+b,0)/us.length}
        }).sort((a,b)=>a.storey-b.storey||a.slot-b.slot||a.cx-b.cx)
        for(const isl of islands){
          const m=buildMesh(isl.ts,{...base,dataCell:isl.tone,baySlot:isl.slot,storey:isl.storey,lit:true},true)
          addMesh('glow',m)
          glowPanels++
        }
      }else{
        const m=buildMesh(tris,base,false)
        addMesh(mm.family,m)
      }
      triangles+=tris.length
    }
    // order families masonry, trim, glass, glow
    const ordered={}
    for(const f of ['masonry','trim','glass','glow'])if(families[f])ordered[f]=families[f]
    const tris=Object.values(families).reduce((a,g)=>a+g.tris,0)
    if(tris!==L.triangles)throw new Error(`tri mismatch ${L.file}: ${tris} vs ${L.triangles}`)
    triangles=tris
    rec.lods.push({triangles,lod:L.lod,source:L.file,bytes:L.bytes,families:ordered})
    const litCount=ordered.glow?ordered.glow.meshes.length:0
    if(L.lod===0){tot0+=triangles;tot1+=V.lods[1].triangles;lit0+=litCount}else lit1+=litCount
  }
  kit.variants[V.name]=rec
  const l0=rec.lods[0],l1=rec.lods[1]
  rtMan.variants[V.name]={kind:V.kind,width:V.width,tag:V.tag,height:V.lods[0].bounds_blender_xyz[5],
    depth:Math.round(-V.lods[0].bounds_blender_xyz[1]*100)/100,
    triangles:{lod0:l0.triangles,lod1:l1.triangles,lod1Ratio:Math.round(l1.triangles/l0.triangles*1000)/1000},
    litPanels:(rec.lods[0].families.glow?rec.lods[0].families.glow.meshes.length:0)}
  rtMan.variants[V.name].litTones=(rec.lods[0].families.glow?rec.lods[0].families.glow.meshes.map(m=>({slot:m.baySlot,storey:m.storey,tone:m.dataCell})):[])
}
kit.totals={variants:man.totals.variants,glbs:man.totals.glbs,
  triangles_lod0:man.totals.triangles_lod0,triangles_lod1:man.totals.triangles_lod1,
  lod1_ratio_total:man.totals.lod1_ratio_total,glb_bytes:man.totals.glb_bytes,
  lit_panels_lod0:lit0,lit_panels_lod1:lit1,lit_panels_all_lods:glowPanels}
rtMan.totals={...kit.totals,materials:Object.keys(materials).length}

const tmp=path.join(PUB,'detail-kit.json.tmp')
fs.writeFileSync(tmp,JSON.stringify(kit))
fs.renameSync(tmp,path.join(PUB,'detail-kit.json'))
fs.writeFileSync(path.join(PUB,'manifest.json'),JSON.stringify(rtMan,null,1))
// copy GLBs beside the runtime JSON
for(const f of fs.readdirSync(OUT))if(f.endsWith('.glb'))fs.unlinkSync(path.join(OUT,f))
for(const V of man.variants)for(const L of V.lods){
  fs.copyFileSync(path.join(ASSETS,'exports',L.file),path.join(OUT,L.file))
}
const bytes=fs.statSync(path.join(PUB,'detail-kit.json')).size
console.log('IMPORT v009',JSON.stringify({variants:Object.keys(kit.variants).length,
  lod0:kit.totals.triangles_lod0,lod1:kit.totals.triangles_lod1,
  glbs:fs.readdirSync(OUT).filter(f=>f.endsWith('.glb')).length,
  detailKitBytes:bytes,litPanels:kit.totals.lit_panels_all_lods,materials:Object.keys(materials).length}))
