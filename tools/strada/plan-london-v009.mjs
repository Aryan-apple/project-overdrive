// London street-level detail kit v009 placement planner (Chat 7 lane).
// Reads public/london/v007/{building-kit,placements}.json and
// public/london/v009/detail-kit.json, then writes public/london/v009/
// placements.json (and a copy in assets/london/v009/placements.json).
// Every row says which chunk, side of the road, block, bay (index, centre X
// from the block front-wall centre, along-wall u0/u1 from the block left end)
// and which variant. Chunk budget: new LOD0 tris per chunk capped at 10,000
// and the chunk total kept at or under 50,000 LOD0 tris (v007 kit max 39,476,
// 80,000 cap). Bays that do not fit stay in `unplaced` for chat 13 to fill.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE=path.dirname(fileURLToPath(import.meta.url))
const GAME=path.resolve(HERE,'../..')
const PUB=path.join(GAME,'public/london/v009')
const KIT=JSON.parse(fs.readFileSync(path.join(PUB,'detail-kit.json'),'utf8'))
const V7KIT=JSON.parse(fs.readFileSync(path.join(GAME,'public/london/v007/building-kit.json'),'utf8'))
const V7PLAN=JSON.parse(fs.readFileSync(path.join(GAME,'public/london/v007/placements.json'),'utf8'))
const V9MAN=JSON.parse(fs.readFileSync(path.join(PUB,'manifest.json'),'utf8'))

const ADDED_CAP=10000, CHUNK_SOFT=50000, CHUNK_CAP=80000
const KIND_POOLS={
  shopW:['shop_wide_awning_shelf_v009','shop_wide_counter_cafe_v009','shop_wide_bookshop_dark_awning_v009','shop_wide_double_window_v009'],
  shopN:['shop_narrow_lit_door_v009','shop_narrow_awning_florist_v009','shop_narrow_bakery_awning_v009'],
  whW:['warehouse_roller_shutter_v009','warehouse_goods_door_v009','warehouse_loading_bay_v009'],
  whP:['warehouse_pier_band_v009'],
}
const PATTERNS={
  mansionA:{asset:['mansion_block_stone_6s_v007','mansion_block_brick_5s_v007'],kinds:['W','N','W','E','W','N','W'],width:24.402},
  mansionB:{asset:['mansion_block_stone_6s_v007','mansion_block_brick_5s_v007'],kinds:['W','E','W','N','W','E','W'],width:24.402},
  mansionC:{asset:['mansion_block_stone_6s_v007','mansion_block_brick_5s_v007'],kinds:['N','W','W','E','W','W','N'],width:24.402},
  stuccoA:{asset:['stucco_bay_stone_v007','stucco_bay_cream_v007'],kinds:['W','E','N','W'],width:12.0},
  stuccoB:{asset:['stucco_bay_stone_v007','stucco_bay_cream_v007'],kinds:['W','N','E','W'],width:12.0},
  officeStone:{asset:['city_office_stone_6s_v007'],bays:[[-6.6,3.6,'W'],[-3.6,2.4,'N'],[3.6,2.4,'N'],[6.6,3.6,'W']],width:17.43},
  officeGlass:{asset:['city_office_glass_8s_v007'],bays:[[-8.3,3.6,'W'],[-5.2,2.4,'N'],[5.6,2.4,'N'],[8.6,3.6,'W']],width:20.916},
  canary:{asset:['canary_wharf_base_lobby_v007','canary_wharf_base_glass_v007'],bays:[[-7.0,3.6,'W'],[7.0,3.6,'W']],width:20.916},
  wh7:{asset:['docklands_warehouse_brick_v007','docklands_rail_shed_v007'],kinds:['W','W','W','P','W','W','W'],width:24.402},
  yard:{asset:['docklands_yard_shed_v007'],kinds:['W','W','W'],width:13.944},
}
const WIDTHS={W:3.6,N:2.4,E:2.4,P:2.4}

function patternFor(block){
  const a=block.asset
  const isM=/(mansion_block)/.test(a)
  const isS=/stucco_bay/.test(a)
  if(isM){
    const arr=['mansionA','mansionB','mansionC']
    return arr[block.ord%arr.length]
  }
  if(isS)return block.ord%2===0?'stuccoA':'stuccoB'
  if(a==='city_office_stone_6s_v007')return 'officeStone'
  if(a==='city_office_glass_8s_v007')return 'officeGlass'
  if(/canary_wharf_base/.test(a))return 'canary'
  if(a==='docklands_warehouse_brick_v007'||a==='docklands_rail_shed_v007')return 'wh7'
  if(a==='docklands_yard_shed_v007')return 'yard'
  throw new Error('no v009 pattern for block asset '+a)
}

function baysOf(pname,blockOrd,blockAsset){
  const P=PATTERNS[pname]
  const W=P.width
  if(P.bays){
    return P.bays.map(([c,w,k],i)=>({bayIndex:i,bayCentreX:c,width:w,kind:k,x0:c-w/2,x1:c+w/2}))
  }
  const ws=P.kinds.map(k=>WIDTHS[k])
  const total=ws.reduce((a,b)=>a+b,0)
  const margin=(W-total)/2
  let x=-W/2+margin
  const bays=[]
  P.kinds.forEach((k,i)=>{
    const w=WIDTHS[k], c=Math.round((x+w/2)*10)/10
    bays.push({bayIndex:i,bayCentreX:c,width:w,kind:k,x0:Math.round((x)*10)/10,x1:Math.round((x+w)*10)/10})
    x+=w
  })
  return bays
}

function variantFor(pname,kind,bay,block,state){
  const v=KIT.variants
  const pick=(pool,idx)=>{const p=KIND_POOLS[pool];return p[((idx%p.length)+p.length)%p.length]}
  if(kind==='W'){
    let pool='shopW'
    if(['wh7','yard','canary'].includes(pname))pool='whW'
    // avoid a repeat of the previous placed variant of this pool anywhere in the chunk
    const prev=state.lastByPool[pool]
    let idx=(block.ord*3 + bay.bayIndex + (pool==='whW'?1:0))%KIND_POOLS[pool].length
    let name=KIND_POOLS[pool][idx]
    if(name===prev){idx=(idx+1)%KIND_POOLS[pool].length;name=KIND_POOLS[pool][idx]}
    return {name,pool}
  }
  if(kind==='N'){
    const pool='shopN';const prev=state.lastByPool[pool]
    let idx=(block.ord*2+bay.bayIndex)%KIND_POOLS[pool].length
    let name=KIND_POOLS[pool][idx]
    if(name===prev){idx=(idx+1)%KIND_POOLS[pool].length;name=KIND_POOLS[pool][idx]}
    return {name,pool}
  }
  if(kind==='P')return {name:KIND_POOLS.whP[0],pool:'whP'}
  if(kind==='E'){
    const isStucco=/stucco_bay/.test(block.asset)
    let name
    if(isStucco){
      const n=state.stuccoEntrance=(state.stuccoEntrance||0)+1
      name=(n%3===0)?'entrance_plain_backstreet_v009':'entrance_terrace_camden_v009'
    }else{
      name='entrance_porch_stone_v009'
    }
    return {name,pool:'entrance'}
  }
  throw new Error('unknown kind '+kind)
}
const winfo=name=>{
  const m=V9MAN.variants[name]
  return {tris0:m.triangles.lod0,tris1:m.triangles.lod1,lit:m.litPanels,
    height:Math.round(m.height*10)/10,
    depth:Math.round(m.depth*100)/100,
    awning:/awning/.test(name)}
}

// blocks in placements order with ordinal
const blocks=[...V7PLAN.blocks].sort((a,b)=>a.chunk-b.chunk||a.d0-b.d0||a.side-b.side||a.id.localeCompare(b.id))
blocks.forEach((b,i)=>b.ord=i)
const byChunk={}
for(const b of blocks)(byChunk[b.chunk]??=[]).push(b)
const v7tris={}
for(const [n,a] of Object.entries(V7KIT.assets))v7tris[n]=a.lods[0].triangles
const chunkExisting={}
for(const b of blocks)chunkExisting[b.chunk]=(chunkExisting[b.chunk]||0)+v7tris[b.asset]

const placements=[],unplaced=[],chunks={}
const state={lastByPool:{},stuccoEntrance:0}
const variantCounts={},unplacedByKind={}
const stOrder=Object.keys(byChunk).map(Number).sort((a,b)=>a-b)
for(const c of stOrder){
  const cblocks=byChunk[c]
  const existing=chunkExisting[c]||0
  const budget=Math.max(0,Math.min(ADDED_CAP,CHUNK_SOFT-existing,CHUNK_CAP-existing))
  let added0=0,added1=0,placed=0,unplacedC=0
  // candidate lists in priority order (centre bay first, then alternate sides)
  const cands=cblocks.map(b=>{
    const pname=patternFor(b)
    const bays=baysOf(pname,b,b.asset)
    const order=[...bays].sort((x,y)=>Math.abs(x.bayCentreX)-Math.abs(y.bayCentreX)||x.bayCentreX-y.bayCentreX)
    return {b,pname,bays,order}
  })
  const used=new Set()
  // round robin passes over blocks so every block gets its share
  for(let pass=0;pass<8;pass++){
    let progressed=false
    for(const cb of cands){
      const bay=cb.order[pass]
      if(!bay)continue
      const v=variantFor(cb.pname,bay.kind,bay,cb.b,state)
      // no same variant on a touching bay of this block
      if(v.pool==='shopW'||v.pool==='shopN'||v.pool==='whW'){
        const touch=placements.filter(p=>p.blockId===cb.b.id&&(Math.abs(p.x1-bay.x0)<1e-9||Math.abs(p.x0-bay.x1)<1e-9)).map(p=>p.variant)
        if(touch.includes(v.name)){
          const pool=KIND_POOLS[v.pool]
          let idx=pool.indexOf(v.name)
          for(let k=1;k<pool.length;k++){
            const cand=pool[(idx+k)%pool.length]
            if(!touch.includes(cand)){v.name=cand;break}
          }
        }
      }
      const wi=winfo(v.name)
      if(added0+wi.tris0>budget)continue
      // place
      const b=cb.b, W=PATTERNS[cb.pname].width
      const sideName=b.side<0?'left':'right'
      const row={chunk:c,side:b.side,sideName,blockId:b.id,blockAsset:b.asset,district:b.district,
        variant:v.name,pool:v.pool,kind:bay.kind,bayPattern:cb.pname,bayIndex:bay.bayIndex,
        width:bay.width,bayCentreX:bay.bayCentreX,x0:bay.x0,x1:bay.x1,
        u0:Math.round((bay.bayCentreX+W/2-bay.width/2)*1000)/1000,
        u1:Math.round((bay.bayCentreX+W/2+bay.width/2)*1000)/1000,
        y0:0,height:wi.height,depthMax:wi.depth,wall:'front',
        trisLod0:wi.tris0,trisLod1:wi.tris1,litPanels:wi.lit,awning:wi.awning,
        attach:'blockFrame T + X*(bayCentreX) + asset local transforms; base at block kit base (SINK 0.06 below pavement)'}
      placements.push(row)
      used.add(bay.bayIndex)
      added0+=wi.tris0;added1+=wi.tris1;placed++;progressed=true
      state.lastByPool[v.pool]=v.name
      variantCounts[v.name]=(variantCounts[v.name]||0)+1
    }
    if(!progressed&&pass>0)break
  }
  // every unplaced candidate goes to the remaining list
  for(const cb of cands){
    for(const bay of cb.bays){
      if(used.has(bay.bayIndex))continue
      // suggested variant from the block's own cycle without touching chunk state
      const sv=variantFor(cb.pname,bay.kind,bay,cb.b,{lastByPool:{}})
      const wi=winfo(sv.name)
      const b=cb.b, W=PATTERNS[cb.pname].width
      unplaced.push({chunk:c,side:b.side,sideName:b.side<0?'left':'right',blockId:b.id,blockAsset:b.asset,district:b.district,
        bayPattern:cb.pname,bayIndex:bay.bayIndex,kind:bay.kind,width:bay.width,bayCentreX:bay.bayCentreX,
        x0:bay.x0,x1:bay.x1,
        u0:Math.round((bay.bayCentreX+W/2-bay.width/2)*1000)/1000,
        u1:Math.round((bay.bayCentreX+W/2+bay.width/2)*1000)/1000,
        suggestedVariant:sv.name,trisLod0:wi.tris0,trisLod1:wi.tris1,
        reason:'chunk v009 placement budget (added cap '+ADDED_CAP+' tris, chunk soft cap '+CHUNK_SOFT+')'})
      unplacedC++
      unplacedByKind[bay.kind]=(unplacedByKind[bay.kind]||0)+1
    }
  }
  chunks[c]={existingLod0:existing,existingLod1:0,addedLod0:added0,addedLod1:added1,
    afterLod0:existing+added0,afterLod1:added1,chunkCap:CHUNK_CAP,chunkSoftCap:CHUNK_SOFT,
    addedCap:ADDED_CAP,headroomToCap:CHUNK_CAP-(existing+added0),
    blocks:cblocks.length,placed,unplaced:unplacedC,budgetRemaining:budget-added0}
}
const sum=(a,f)=>a.reduce((x,y)=>x+f(y),0)
const maxAfter=Math.max(...Object.values(chunks).map(x=>x.afterLod0))
const out={
  version:'v009',
  source:'assets/london/v009 (original work, Blender 5.3.1) + game/tools/strada/plan-london-v009.mjs',
  licence:'Original PROJECT OVERDRIVE asset',
  grid:0.1,
  frame:{x:'local X across bay, centred on 0; bayCentreX is offset from the block front-wall centre along blockFrame X',
    y:'base at 0 = block kit base (altitude+0.12-SINK, SINK 0.06)',z:'asset +Z out from wall toward road; wall plane at block front (blockFrame T, Z 0)',
    u:'u0/u1 = metres along the block front wall from its left end (= bayCentreX + blockW/2 -/+ width/2)'},
  conventions:{
    runtime:'Read public/london/v009/detail-kit.json + this file. For each row build the v009 asset with blockFrame(b) (london-buildings.js) translated by F.X*bayCentreX (same axes as v007 kit).',
    families:'masonry/glass meshes: v008 page tileCell + facadeUV from world position projected on the block front wall (facade metres); trim: v001 trim cell, facadeUV projected metres; glow: M_GlassLit trim cell 8, facadeUV = mesh uv (already snapped: u = baySlot*1.45+0.725+offset, v = height), dataCell = mesh.dataCell.',
    lod:'lod0 at d <= ~55 m, lod1 beyond (LOD1 < 17 % of LOD0); both per variant in detail-kit.json.',
    drawGroups:'Same four LDN1 families (masonry, trim, glass, glow) per chunk and LOD: no new draws beyond the existing 4-family chunk packets.',
    coverage:'v009 fronts protrude 0.4-1.0 m from the wall plane so they sit over the old flat ground-floor wall; city office and Canary central entrances are kept clear.',
  },
  pools:KIND_POOLS,
  patterns:Object.fromEntries(Object.entries(PATTERNS).map(([k,p])=>[k,{assets:p.asset,width:p.width,kinds:p.kinds||p.bays.map(b=>b[2])}])),
  budget:{addedCapPerChunk:ADDED_CAP,chunkSoftCapLod0:CHUNK_SOFT,chunkCapLod0:CHUNK_CAP,
    note:'v007 kit chunk max 39,476 LOD0 tris (80,000 cap). Planner adds at most 10,000 LOD0 tris per chunk and keeps chunk total <= 50,000. Remaining bays are in unplaced (also listed in the README).'},
  chunks,
  placements,
  unplaced,
  summary:{
    chunks:stOrder.length,chunksWithPlacements:stOrder.filter(c=>chunks[c].placed>0).length,
    placements:placements.length,unplaced:unplaced.length,
    addedLod0:sum(placements,p=>p.trisLod0),addedLod1:sum(placements,p=>p.trisLod1),
    maxChunkAfterLod0:maxAfter,maxChunkAddedLod0:Math.max(...Object.values(chunks).map(x=>x.addedLod0)),
    minHeadroomToCap:Math.min(...Object.values(chunks).map(x=>x.headroomToCap)),
    placedByVariant:Object.fromEntries(Object.keys(KIT.variants).map(n=>[n,variantCounts[n]||0])),
    unplacedByKind,
    unplacedTrisLod0:sum(unplaced,u=>u.trisLod0),
  },
}
fs.writeFileSync(path.join(PUB,'placements.json'),JSON.stringify(out,null,1))
fs.writeFileSync(path.resolve(GAME,'../assets/london/v009/placements.json'),JSON.stringify(out,null,1))
console.log('PLAN v009',JSON.stringify(out.summary,null,0).replace(/\n\s*/g,' '))
console.log('CHUNKS',stOrder.map(c=>`${c}:${chunks[c].existingLod0}+${chunks[c].addedLod0}=${chunks[c].afterLod0}(${chunks[c].placed}p/${chunks[c].unplaced}u)`).join(' '))
