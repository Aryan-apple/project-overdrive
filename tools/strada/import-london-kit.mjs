// London kit importer (Chat 7 exporter). Reads the Blender slice GLBs
// (v001-v003), packs the textures into atlases (max 2,048 px), writes the
// LDN1 geometry packets and the manifest, and runs the section 6.2 asserts.
// Design: docs/pipeline/OVERDRIVE_LONDON_RENDERING.md section 6.2.
// Doc:    docs/pipeline/LONDON_IMPORT.md
//
// No npm dependencies. Node built-ins only (fs, path, zlib, crypto and the
// game's own src/maps/london.js + src/london-pack.js).
//
// Usage:
//   node tools/strada/import-london-kit.mjs            (build + assert + publish)
//   node tools/strada/import-london-kit.mjs --no-publish
//   node tools/strada/import-london-kit.mjs --slice=E:/path/to/assets/london/slice
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {execSync} from 'node:child_process'
import {LDN_MAGIC,LDN_FAMILIES,LDN_FLAG_EMISSIVE,LDN_FLAG_HERO,LDN_DIR} from '../../src/london-pack.js'
import {LENGTH,CHUNK,chunks as CHUNKS,altitude,heading,roadPoint,terrainHeight,chunkIndex,gaps,districts,wrap} from '../../src/maps/london.js'

const HERE=path.dirname(fileURLToPath(import.meta.url))
const GAME=path.resolve(HERE,'../..')
const WEB=path.resolve(GAME,'..')
const args=process.argv.slice(2)
const arg=(name,def)=>{const a=args.find(x=>x.startsWith('--'+name+'='));return a?a.slice(name.length+3):def}
const SLICE=path.resolve(arg('slice',path.join(WEB,'assets/london/slice')))
const OUT=path.resolve(arg('out',path.join(WEB,'assets/london/import/v001')))
const PUBLISH=!args.includes('--no-publish')
const PUB=path.join(GAME,'public/london/v001')
const PACK_ID='london-slice-v001'
const SLICE_END=1100            // slice packet covers d 0-1,100 m (chunks 0-13)
const LAST_CHUNK=14             // chunk 14 holds only the Elizabeth Tower (d 1140)
const YEAR='2026-12-21'
const RESULT={checks:[],errors:[]}

// =====================================================================
// 1. PNG (8-bit, non-interlaced, colour type 0/2/4/6)
// =====================================================================
function decodePNG(buf){
  let p=8,w=0,h=0,depth=0,ct=0
  const idat=[]
  while(p<buf.length){
    const len=buf.readUInt32BE(p),type=buf.toString('latin1',p+4,p+8),d=buf.subarray(p+8,p+8+len)
    if(type==='IHDR'){
      w=d.readUInt32BE(0);h=d.readUInt32BE(4);depth=d[8];ct=d[9]
      if(d[12])throw new Error('interlaced PNG not supported')
    }else if(type==='IDAT')idat.push(d)
    p+=12+len
  }
  if(depth!==8)throw new Error('PNG bit depth '+depth+' not supported')
  const ch={0:1,2:3,4:2,6:4}[ct]
  if(!ch)throw new Error('PNG colour type '+ct+' not supported')
  const raw=zlib.inflateSync(Buffer.concat(idat))
  const stride=w*ch,out=new Uint8Array(w*h*4),cur=new Uint8Array(stride),prev=new Uint8Array(stride)
  let q=0
  for(let y=0;y<h;y++){
    const f=raw[q++]
    for(let x=0;x<stride;x++){
      const v=raw[q++],a=x>=ch?cur[x-ch]:0,b=prev[x],c=x>=ch?prev[x-ch]:0
      let r
      if(f===0)r=v
      else if(f===1)r=v+a
      else if(f===2)r=v+b
      else if(f===3)r=v+((a+b)>>1)
      else{const pa=Math.abs(b-c),pb=Math.abs(a-c),pc=Math.abs(a+b-2*c);r=v+(pa<=pb&&pa<=pc?a:pb<=pc?b:c)}
      cur[x]=r&255
    }
    for(let x=0;x<w;x++){
      const o=(y*w+x)*4
      if(ch===3){out[o]=cur[x*3];out[o+1]=cur[x*3+1];out[o+2]=cur[x*3+2];out[o+3]=255}
      else if(ch===4){out[o]=cur[x*4];out[o+1]=cur[x*4+1];out[o+2]=cur[x*4+2];out[o+3]=cur[x*4+3]}
      else if(ch===1){const g=cur[x];out[o]=out[o+1]=out[o+2]=g;out[o+3]=255}
      else{out[o]=out[o+1]=out[o+2]=cur[x*2];out[o+3]=cur[x*2+1]}
    }
    prev.set(cur)
  }
  return {width:w,height:h,data:out}
}
function encodePNG(w,h,rgba){
  const stride=w*4,raw=Buffer.alloc((stride+1)*h)
  for(let y=0;y<h;y++){raw[y*(stride+1)]=0;Buffer.from(rgba.buffer,rgba.byteOffset+y*stride,stride).copy(raw,y*(stride+1)+1)}
  const chunk=(type,data)=>{
    const len=Buffer.alloc(4);len.writeUInt32BE(data.length,0)
    const t=Buffer.from(type,'latin1'),crc=Buffer.alloc(4)
    crc.writeUInt32BE(zlib.crc32(Buffer.concat([t,data]))>>>0,0)
    return Buffer.concat([len,t,data,crc])
  }
  const ihdr=Buffer.alloc(13)
  ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
}
function pngSize(buf){return {width:buf.readUInt32BE(16),height:buf.readUInt32BE(20)}}
// Box downsample to dst x dst (source square or not; integer or fractional box).
function downsample(img,dw,dh){
  const {width:w,height:h,data}=img,out=new Uint8Array(dw*dh*4)
  for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
    const x0=Math.floor(x*w/dw),x1=Math.max(x0+1,Math.floor((x+1)*w/dw))
    const y0=Math.floor(y*h/dh),y1=Math.max(y0+1,Math.floor((y+1)*h/dh))
    const s=[0,0,0,0]
    for(let yy=y0;yy<y1;yy++)for(let xx=x0;xx<x1;xx++){const o=(yy*w+xx)*4;s[0]+=data[o];s[1]+=data[o+1];s[2]+=data[o+2];s[3]+=data[o+3]}
    const n=(x1-x0)*(y1-y0),o=(y*dw+x)*4
    out[o]=Math.round(s[0]/n);out[o+1]=Math.round(s[1]/n);out[o+2]=Math.round(s[2]/n);out[o+3]=Math.round(s[3]/n)
  }
  return {width:dw,height:dh,data:out}
}
function averageRGB(img){
  const d=img.data,n=img.width*img.height,s=[0,0,0]
  for(let i=0;i<n;i++){s[0]+=d[i*4];s[1]+=d[i*4+1];s[2]+=d[i*4+2]}
  return s.map(v=>Math.round(v/n))
}

// =====================================================================
// 2. GLB reader (glTF 2.0 binary, embedded PNG; no external deps)
// =====================================================================
const lin2srgb=v=>v<=0.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-0.055
const srgb255=v=>Math.round(Math.max(0,Math.min(1,lin2srgb(v)))*255)
const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
const NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}
function readGLB(file){
  const b=fs.readFileSync(file)
  if(b.toString('latin1',0,4)!=='glTF')throw new Error('not a GLB: '+file)
  let p=12,json=null,bin=null
  while(p<b.length){
    const len=b.readUInt32LE(p),type=b.readUInt32LE(p+4),d=b.subarray(p+8,p+8+len)
    if(type===0x4e4f534a)json=JSON.parse(d.toString('utf8'))
    else if(type===0x004e4942)bin=d
    p+=8+len
  }
  const j=json,dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength)
  const BIN0=0 // dv starts at the BIN chunk
  const accessor=i=>{
    const a=j.accessors[i],bv=j.bufferViews[a.bufferView],T=CT[a.componentType],n=NC[a.type]
    const cnt=a.count*n,out=new Float64Array(cnt)
    const stride=bv.byteStride||n*T.BYTES_PER_ELEMENT,off=BIN0+(bv.byteOffset||0)+(a.byteOffset||0)
    for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){
      const o=off+k*stride+c*T.BYTES_PER_ELEMENT
      let v
      if(T===Float32Array)v=dv.getFloat32(o,true)
      else if(T===Uint16Array)v=dv.getUint16(o,true)
      else if(T===Uint32Array)v=dv.getUint32(o,true)
      else if(T===Uint8Array)v=dv.getUint8(o)
      else if(T===Int8Array)v=dv.getInt8(o)
      else if(T===Int16Array)v=dv.getInt16(o,true)
      out[k*n+c]=v
    }
    return {data:out,count:a.count,n}
  }
  const images=(j.images||[]).map((im,k)=>{
    if(im.bufferView===undefined)return {name:im.name||('image'+k),bytes:null}
    const bv=j.bufferViews[im.bufferView]
    return {name:im.name||('image'+k),bytes:bin.subarray(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength)}
  })
  const textureImage=i=>{
    const t=j.textures?.[i];return t&&t.source!==undefined?images[t.source]:null
  }
  const materials=(j.materials||[]).map(m=>{
    const pbr=m.pbrMetallicRoughness||{}
    const em=m.emissiveFactor||[0,0,0]
    const strength=m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1
    return {
      name:m.name,
      base:pbr.baseColorFactor||[1,1,1,1],
      baseTex:pbr.baseColorTexture?.index,
      rough:pbr.roughnessFactor??1,
      metal:pbr.metallicFactor??1,
      emissive:em,
      strength,
      doubleSided:!!m.doubleSided,
    }
  })
  const nodes=(j.nodes||[]).map(n=>({name:n.name||'',mesh:n.mesh,t:n.translation||[0,0,0]}))
  const meshPrims=mi=>{
    const m=j.meshes[mi]
    return m.primitives.map(p=>{
      const pos=accessor(p.attributes.POSITION),nor=p.attributes.NORMAL!==undefined?accessor(p.attributes.NORMAL):null
      const uv=p.attributes.TEXCOORD_0!==undefined?accessor(p.attributes.TEXCOORD_0):null
      const idx=p.indices!==undefined?accessor(p.indices):null
      return {material:p.material??0,pos:pos.data,nor:nor?nor.data:null,uv:uv?uv.data:null,indices:idx?idx.data:null,count:pos.count}
    })
  }
  return {file:(path.basename(file)),json:j,materials,textures:j.textures||[],images,nodes,meshPrims,textureImage}
}

// =====================================================================
// 3. Material table (GLB material name -> family, tone, colour, spec)
// =====================================================================
// Families: masonry / trim / glass / glow. toneId 0-6 = the v001 facade tones.
// spec = hard-shader uv.x scalar (gloss weight) for the chunk packet.
// colour = sRGB 0-255. Textured materials take the sheet average unless set.
const TONE_NAMES=['dark brick','stock brick','render','stone','portland','concrete','slate']
const TONE_COLOURS=[[88,62,54],[132,102,76],[204,196,180],[118,114,106],[198,190,170],[148,148,146],[80,78,76]]
const MATERIALS={
  // v001 terrace tones -> masonry tint 255 in future atlas pass (masonry 0.07)
  M_Tone_DarkBrick:{family:'masonry',tone:0,spec:0.07,tex:'masonry',cell:0},
  M_Tone_StockBrick:{family:'masonry',tone:1,spec:0.07,tex:'masonry',cell:1},
  M_Tone_Render:{family:'masonry',tone:2,spec:0.07,tex:'masonry',cell:2},
  M_Tone_Stone:{family:'masonry',tone:3,spec:0.07,tex:'masonry',cell:3},
  M_Tone_Portland:{family:'masonry',tone:4,spec:0.07,tex:'masonry',cell:4},
  M_Tone_Concrete:{family:'masonry',tone:5,spec:0.07,tex:'masonry',cell:5},
  M_Tone_Slate:{family:'masonry',tone:6,spec:0.07,tex:'masonry',cell:6},
  // v001 trim / glass / glow
  M_TrimPortland:{family:'trim',colour:[150,144,132],spec:0.09},
  M_TrimCream:{family:'trim',colour:[214,204,176],spec:0.09},
  M_WoodCharcoal:{family:'trim',colour:[52,46,42],spec:0.07},
  M_RoofSlate:{family:'trim',colour:[62,62,64],spec:0.09},
  M_DoorOxblood:{family:'trim',colour:[94,26,32],spec:0.16},
  M_Terracotta:{family:'trim',colour:[150,84,62],spec:0.07},
  M_Iron:{family:'trim',colour:[48,50,54],spec:0.35},
  M_GlassUnlit:{family:'glass',colour:[24,32,40],spec:0.9},
  M_GlassLit:{family:'glow',colour:[255,214,170],spec:0.0,emissive:'windowWarm'},
  // v001 Half Light hero front
  'M_London_London_Half_Light_Frontage_V001':{family:'masonry',tone:null,colour:[96,52,44],spec:0.07,tex:'half_light_color',hero:true},
  'M_glow_FFE6B8_1.6':{family:'glow',colour:[255,230,184],spec:0.0,emissive:'halfLightSign'},
  'M_glow_FFC078_3.2':{family:'glow',colour:[255,192,120],spec:0.0,emissive:'halfLightLamp'},
  // v002 street kit flat colours
  M_Kit_Iron:{family:'trim',colour:[48,50,54],spec:0.35},
  M_Kit_Ironblk:{family:'trim',colour:[26,26,28],spec:0.3},
  M_Kit_Steel:{family:'trim',colour:[120,124,128],spec:0.5},
  M_Kit_Plastic:{family:'trim',colour:[22,22,24],spec:0.18},
  M_Kit_Cream:{family:'trim',colour:[214,204,176],spec:0.12},
  M_Kit_RedPaint:{family:'trim',colour:[176,32,36],spec:0.3},
  M_Kit_RedDark:{family:'trim',colour:[122,24,28],spec:0.2},
  M_Kit_Dark:{family:'trim',colour:[18,18,20],spec:0.1},
  M_Kit_WhiteBoard:{family:'trim',colour:[232,232,224],spec:0.2},
  M_Kit_Kerb:{family:'masonry',tone:3,colour:[164,162,154],spec:0.07},
  M_Kit_Flag:{family:'masonry',tone:3,colour:[146,144,138],spec:0.07},
  M_Kit_Flag2:{family:'masonry',tone:3,colour:[136,134,128],spec:0.07},
  M_Kit_Joint:{family:'trim',colour:[72,70,66],spec:0.07},
  M_Kit_Tactile:{family:'trim',colour:[152,42,38],spec:0.1},
  M_Kit_PaintWhite:{family:'trim',colour:[235,232,224],spec:0.55},
  M_Kit_PaintYellow:{family:'trim',colour:[214,168,42],spec:0.5},
  M_Kit_SigAmberOff:{family:'trim',colour:[92,62,22],spec:0.6},
  M_Kit_SigGreenOff:{family:'trim',colour:[18,62,40],spec:0.6},
  M_Kit_SigRed:{family:'glow',colour:[255,48,44],spec:0.0,emissive:'signalRed'},
  M_Kit_Lampglass:{family:'glow',colour:[255,196,120],spec:0.0,emissive:'lampGlass'},
  M_Kit_Glass:{family:'glass',colour:[28,36,44],spec:0.9},
  M_Kit_BusFlag:{family:'trim',colour:[236,236,228],spec:0.2,tex:'bus_flag'},
  M_Kit_PhoneText:{family:'trim',colour:[236,232,220],spec:0.2,tex:'phone_strip'},
  M_Kit_SignSheet:{family:'trim',colour:[232,232,224],spec:0.2,tex:'signs'},
  // v003 city ground
  M_Ground_Asphalt:{family:'masonry',tone:6,colour:[28,29,33],spec:0.55},
  M_Ground_Pave:{family:'masonry',tone:3,spec:0.07,tex:'city_pave'},
  M_Ground_Kerb:{family:'masonry',tone:3,colour:[164,162,154],spec:0.07},
  M_Ground_Yard:{family:'masonry',tone:3,colour:[118,116,112],spec:0.07},
  M_Ground_Joint:{family:'trim',colour:[72,70,66],spec:0.07},
  // v003 landmarks and skyline
  M_V3_Stone:{family:'masonry',tone:3,colour:[198,188,166],spec:0.07},
  M_V3_StoneDark:{family:'masonry',tone:3,colour:[150,140,120],spec:0.07},
  M_V3_Roof:{family:'trim',colour:[66,66,70],spec:0.09},
  M_V3_Glass:{family:'glass',colour:[26,36,46],spec:0.9},
  M_V3_Gold:{family:'trim',colour:[176,146,88],spec:0.5},
  M_V3_Iron:{family:'trim',colour:[40,42,46],spec:0.35},
  M_V3_Clock:{family:'trim',colour:[222,214,192],spec:0.2,tex:'clock_face'},
  M_V3_SkyAtlas:{family:'masonry',tone:6,colour:[48,54,64],spec:0.12,tex:'skyline_atlas',sky:true},
  M_V3_SkyTop:{family:'masonry',tone:6,colour:[32,34,40],spec:0.08,sky:true},
  // v008 facade texture set for the v007 building kit (assets/london/v008, own
  // set: 1,024 px seamless basecolor + normal + roughness; 2.0 m world tile,
  // glass_grid 2.9 m = 2 x 2 panels). Appended last so existing trim atlas cell
  // ids do not move; pages are not packed into the masonry/trim atlases yet.
  M_V008_Tone_BrickDark:{family:'masonry',tone:0,colour:[88,62,54],spec:0.07,cell:0,facade:'v008/brick_dark'},
  M_V008_Tone_BrickStock:{family:'masonry',tone:1,colour:[132,102,76],spec:0.07,cell:1,facade:'v008/brick_stock'},
  M_V008_Tone_Portland:{family:'masonry',tone:4,colour:[198,190,170],spec:0.07,cell:4,facade:'v008/portland'},
  M_V008_Tone_Stucco:{family:'masonry',tone:2,colour:[204,196,180],spec:0.07,cell:2,facade:'v008/stucco'},
  M_V008_Tone_WarehousePainted:{family:'masonry',tone:6,colour:[152,148,136],spec:0.07,cell:6,facade:'v008/warehouse_painted'},
  M_V008_Tone_GlassGrid:{family:'glass',colour:[34,42,52],spec:0.9,facade:'v008/glass_grid'},
}
const EMISSIVE_LABELS={
  windowWarm:'Window lit pane (terrace M_GlassLit)',
  halfLightSign:'Half Light main and hanging sign (M_glow_FFE6B8_1.6)',
  halfLightLamp:'Half Light wall lamps (M_glow_FFC078_3.2)',
  lampGlass:'Street lamp lantern glass (M_Kit_Lampglass)',
  signalRed:'Traffic signal red lens, lit (M_Kit_SigRed)',
}

// =====================================================================
// 4. Asset table (kit pieces) and required LODs
// =====================================================================
// group: v001 / v002 / v003. kind: building / landmark / prop / sign / paint /
// skyline / ground / kit. req: LODs that must exist in the packet.
// lodFiles: source GLB per LOD. derivedLod2: chunk LOD2 uses LOD1 silhouette.
const ASSETS=[
  {id:'half_light_front',group:'v001',kind:'building',name:'The Half Light bar front',nodes:['london_half_light_frontage_v001','london_half_light_frontage_v001_glow_sign','london_half_light_frontage_v001_glow_hanging','london_half_light_frontage_v001_glow_lamp_l','london_half_light_frontage_v001_glow_lamp_r'],lodFiles:{0:'v001/half_light_bar_front/half_light_bar_front_v001.glb'},req:[0],lodNote:'Hero front at 1,882 tris; no LOD chain (too small to need one).',hero:true},
  {id:'terrace_block',group:'v001',kind:'building',name:'Terrace block (7-house parade)',lodFiles:{0:'v001/terrace_block/terrace_block_v001.glb',1:'v001/terrace_block/terrace_block_v001_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'street_lamp',group:'v002',kind:'prop',name:'Victorian street lamp',lodFiles:{0:'v002/street_lamp/street_lamp_london_v001.glb',1:'v002/street_lamp/street_lamp_london_v001_lod1.glb'},req:[0,1],lampPoint:true},
  {id:'bollard',group:'v002',kind:'prop',name:'Cast-iron bollard',lodFiles:{0:'v002/furniture/bollard_v001.glb',1:'v002/furniture/bollard_v001_lod1.glb'},req:[0,1]},
  {id:'litter_bin',group:'v002',kind:'prop',name:'Litter bin',lodFiles:{0:'v002/furniture/litter_bin_v001.glb',1:'v002/furniture/litter_bin_v001_lod1.glb'},req:[0,1]},
  {id:'post_box',group:'v002',kind:'prop',name:'Pillar post box',lodFiles:{0:'v002/furniture/post_box_v001.glb',1:'v002/furniture/post_box_v001_lod1.glb'},req:[0,1]},
  {id:'traffic_light',group:'v002',kind:'prop',name:'Traffic signal (red lit)',lodFiles:{0:'v002/furniture/traffic_light_v001.glb',1:'v002/furniture/traffic_light_v001_lod1.glb'},req:[0,1],lenses:['M_Kit_SigRed','M_Kit_SigAmberOff','M_Kit_SigGreenOff']},
  {id:'bus_stop',group:'v002',kind:'prop',name:'Bus stop flag',lodFiles:{0:'v002/furniture/bus_stop_v001.glb',1:'v002/furniture/bus_stop_v001_lod1.glb'},req:[0,1],tex:'bus_flag'},
  {id:'phone_box',group:'v002',kind:'prop',name:'Red phone kiosk',lodFiles:{0:'v002/furniture/phone_box_v001.glb',1:'v002/furniture/phone_box_v001_lod1.glb'},req:[0,1],tex:'phone_strip'},
  {id:'pavement_kit',group:'v002',kind:'kit',name:'Pavement and kerb kit',nodes:['Pave_Section_Straight','Pave_Section_DroppedKerb','Pave_Section_Tactile','Drain_Grating'],lodFiles:{0:'v002/pavement_kit/pavement_kit_v001.glb'},req:[0],lodNote:'Static ground kit, merged into the chunk hard mesh later (not instanced).'},
  {id:'road_paint',group:'v002',kind:'paint',name:'UK road paint (7 marks, 15 m strip)',nodes:['Paint_EdgeLines','Paint_DoubleYellow','Paint_CentreDashes','Paint_Zebra','Paint_StopLine','Paint_GiveWay','Paint_LaneArrow'],lodFiles:{0:'v002/road_paint_signs/uk_road_paint_set_v001.glb'},req:[0]},
  {id:'uk_signs',group:'v002',kind:'sign',name:'UK signs (6 plates)',nodes:['Sign_20mph','Sign_30mph','Sign_BendLeft','Sign_BendRight','Sign_OneWay','Sign_KeepLeft'],lodFiles:{0:'v002/road_paint_signs/uk_signs_v001.glb'},req:[0],tex:'signs'},
  {id:'elizabeth_tower',group:'v003',kind:'landmark',name:'Elizabeth Tower',lodFiles:{0:'v003/elizabeth_tower/elizabeth_tower_v001.glb',1:'v003/elizabeth_tower/elizabeth_tower_v001_lod1.glb',2:'v003/elizabeth_tower/elizabeth_tower_v001_lod2.glb'},req:[0,1,2],tex:'clock_face'},
  {id:'parliament_riverside',group:'v003',kind:'landmark',name:'Parliament riverside frontage',nodes:['Parliament_Riverside'],repeatNodes:['Parliament_Bay_3p2m'],lodFiles:{0:'v003/parliament/parliament_riverside_v001.glb',1:'v003/parliament/parliament_riverside_v001_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh. Bay module 3.2 m repeats from the LOD0 GLB.'},
  {id:'skyline',group:'v003',kind:'skyline',name:'Skyline layer (9 towers, LOD1 only)',nodes:['Sky_Canary_Pyramid','Sky_Canary_Round','Sky_City_Gherkin','Sky_City_Shard','Sky_City_Tower42','Sky_City_Wedge','Sky_Block_Office_A','Sky_Block_Office_B','Sky_Block_Office_C'],lodFiles:{1:'v003/skyline/skyline_towers_v001.glb'},req:[1],tex:'skyline_atlas'},
  {id:'city_ground',group:'v003',kind:'ground',name:'City ground tiles (40 m A/B)',nodes:['Ground_Tile_40m_A','Ground_Tile_40m_B'],lodFiles:{0:'v003/city_ground/city_ground_tiles_v001.glb'},req:[0],tex:'city_pave',lodNote:'Static ground kit; the London road profile already draws the ground.'},
  // v007 building kit for chunks 15-41 (assets/london/v007, original work).
  // The GLBs sit beside the slice folder, so the paths step up one level.
  // Placement for these assets is public/london/v007/placements.json (not yet
  // wired into buildPlacements/buildChunks in this importer).
  {id:'stucco_bay_cream_v007',group:'v007',kind:'building',name:'Stucco bay, cream render',lodFiles:{0:'../v007/exports/stucco_bay_cream_v007.glb',1:'../v007/exports/stucco_bay_cream_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'stucco_bay_stone_v007',group:'v007',kind:'building',name:'Stucco bay, Portland stone',lodFiles:{0:'../v007/exports/stucco_bay_stone_v007.glb',1:'../v007/exports/stucco_bay_stone_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'mansion_block_brick_5s_v007',group:'v007',kind:'building',name:'Mansion block, brick 5 storeys',lodFiles:{0:'../v007/exports/mansion_block_brick_5s_v007.glb',1:'../v007/exports/mansion_block_brick_5s_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'mansion_block_stone_6s_v007',group:'v007',kind:'building',name:'Mansion block, stone 6 storeys',lodFiles:{0:'../v007/exports/mansion_block_stone_6s_v007.glb',1:'../v007/exports/mansion_block_stone_6s_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'city_office_stone_6s_v007',group:'v007',kind:'building',name:'City office, stone grid',lodFiles:{0:'../v007/exports/city_office_stone_6s_v007.glb',1:'../v007/exports/city_office_stone_6s_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'city_office_glass_8s_v007',group:'v007',kind:'building',name:'City office, dark glass',lodFiles:{0:'../v007/exports/city_office_glass_8s_v007.glb',1:'../v007/exports/city_office_glass_8s_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'canary_wharf_base_glass_v007',group:'v007',kind:'building',name:'Canary Wharf base, glass',lodFiles:{0:'../v007/exports/canary_wharf_base_glass_v007.glb',1:'../v007/exports/canary_wharf_base_glass_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'canary_wharf_base_lobby_v007',group:'v007',kind:'building',name:'Canary Wharf base, stone lobby',lodFiles:{0:'../v007/exports/canary_wharf_base_lobby_v007.glb',1:'../v007/exports/canary_wharf_base_lobby_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'docklands_warehouse_brick_v007',group:'v007',kind:'building',name:'Docklands brick warehouse',lodFiles:{0:'../v007/exports/docklands_warehouse_brick_v007.glb',1:'../v007/exports/docklands_warehouse_brick_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'docklands_rail_shed_v007',group:'v007',kind:'building',name:'Docklands rail shed',lodFiles:{0:'../v007/exports/docklands_rail_shed_v007.glb',1:'../v007/exports/docklands_rail_shed_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
  {id:'docklands_yard_shed_v007',group:'v007',kind:'building',name:'Docklands yard shed',lodFiles:{0:'../v007/exports/docklands_yard_shed_v007.glb',1:'../v007/exports/docklands_yard_shed_v007_lod1.glb'},req:[0,1],derivedLod2:true,lodNote:'LOD2 = LOD1 silhouette merged into the chunk masonry mesh.'},
]
const GROUP_CAP=80000

// =====================================================================
// 5. Load every GLB, classify materials, build emissive table
// =====================================================================
const glbs=new Map()
const loadGLB=rel=>{if(!glbs.has(rel))glbs.set(rel,readGLB(path.join(SLICE,rel)));return glbs.get(rel)}
const table={}
for(const [name,m] of Object.entries(MATERIALS))table[name]={...m,firstSeen:new Set()}
const emissive={}
const matErrors=[]

function classify(glb){
  for(const m of glb.materials){
    const row=table[m.name]
    if(!row){matErrors.push(`${glb.file}: material ${m.name} not in the pack material table`);continue}
    row.firstSeen.add(glb.file)
    row.glb={base:m.base,rough:m.rough,metal:m.metal,emissive:m.emissive,strength:m.strength,baseTex:m.baseTex}
    if(m.emissive.some(v=>v>0)){
      const colour=m.emissive.map(srgb255)
      const strength=Math.round(m.strength*100)/100
      const key=row.emissive||(m.name.startsWith('M_glow')?'halfLightSign':'emissive')
      if(!emissive[key])emissive[key]={id:key,label:EMISSIVE_LABELS[key]||key,colour,strength,noShadow:true,materials:[]}
      if(!emissive[key].materials.includes(m.name))emissive[key].materials.push(m.name)
    }
  }
}

// =====================================================================
// 6. Texture pages: masonry atlas (2048x1024), data atlas (2048x1024),
//    trim kit atlas (1024x1024), small pages copied from the slice
// =====================================================================
const TEX={}
function putTexture(id,buf,info){
  TEX[id]={id,buf,...info}
}
function buildTextures(){
  // --- masonry atlas: 4 x 2 cells of 512 px, cells 0-6 = the 7 tone tiles ---
  const M=2048,MH=1024,CELL=512
  const atlas=new Uint8Array(M*MH*4)
  const regions={}
  for(let t=0;t<7;t++){
    const f=path.join(SLICE,'textures/terrace',`tone_${TONE_NAMES[t].replace(/ /,'_')}_basecolor_1024.png`)
    const img=decodePNG(fs.readFileSync(f))
    const small=downsample(img,CELL,CELL)
    const cx=(t%4)*CELL,cy=Math.floor(t/4)*CELL
    for(let y=0;y<CELL;y++)small.data.subarray(y*CELL*4,(y+1)*CELL*4).forEach((v,k)=>atlas[((cy+y)*M+cx)*4+k]=v)
    regions['tone'+t]={cell:t,x:cx,y:cy,w:CELL,h:CELL,u0:cx/M,v0:1-(cy+CELL)/MH,u1:(cx+CELL)/M,v1:1-cy/MH,worldTile:2.0}
    const avg=averageRGB(small)
    const mat=Object.values(table).find(r=>r.tex==='masonry'&&r.cell===t)
    if(mat)mat.colour=avg
    TONE_COLOURS[t]=avg
  }
  // cell 7: spare, filled with the first tone so the page has no black hole
  for(let y=0;y<CELL;y++)for(let x=0;x<CELL;x++){
    const s=((y)*M+x)*4,d=((y+0)*M+1536+x)*4
    atlas[d]=atlas[s];atlas[d+1]=atlas[s+1];atlas[d+2]=atlas[s+2];atlas[d+3]=255
  }
  regions.spare={cell:7,x:1536,y:0,w:CELL,h:CELL,u0:1536/M,v0:1-CELL/MH,u1:1,v1:1}
  putTexture('masonry_atlas',encodePNG(M,MH,atlas),{file:'masonry_atlas_2048.png',w:M,h:MH,role:'Masonry atlas, 7 facade tone regions, 2.0 m world tile',linear:false,decoded:M*MH*4})
  // --- data atlas: same grid; R pane mask, G lit mask (~30 %), B dirt, A flat id ---
  const DA=new Uint8Array(M*MH*4)
  const lit={}
  let seed=0x51ed270b>>>0
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let t=0;t<8;t++){
    const cx=(t%4)*CELL,cy=Math.floor(t/4)*CELL
    const cols=4,rows=4,pw=CELL/cols,ph=CELL/rows
    const patterns=[]
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)patterns.push(rnd()<0.30?1:0)
    lit['tone'+t]={cell:t,cols,rows,litFractions:patterns}
    for(let y=0;y<CELL;y++)for(let x=0;x<CELL;x++){
      const c=Math.floor(x/pw),r=Math.floor(y/ph),px=x-c*pw,py=y-r*ph
      const mx=px/pw,my=py/ph
      const pane=(mx>0.16&&mx<0.84&&my>0.22&&my<0.80)?255:0
      const g=pane&&patterns[r*cols+c]?255:0
      const dirt=Math.max(0,Math.min(255,Math.round(120+40*Math.sin(x*0.021+t)*Math.cos(y*0.017)+24*(rnd()-0.5))))
      const o=((cy+y)*M+cx+x)*4
      DA[o]=pane;DA[o+1]=g;DA[o+2]=dirt;DA[o+3]=0
    }
  }
  putTexture('data_atlas',encodePNG(M,MH,DA),{file:'data_atlas_2048.png',w:M,h:MH,role:'Data atlas (linear): R pane mask, G lit-pane mask, B dirt/roughness, A metal/flat id',linear:true,decoded:M*MH*4})
  // --- trim kit atlas: 8 x 8 cells of 128 px, flat colours; alpha = emissive id+1 ---
  const T=1024,TC=128
  const TA=new Uint8Array(T*T*4)
  const emIds=Object.keys(emissive)
  const cells=[]
  for(const [name,row] of Object.entries(table)){
    if(row.family==='masonry'&&row.tex&&row.tex!=='masonry')continue
    if(row.family==='masonry')continue
    cells.push([name,row])
  }
  if(cells.length>64)throw new Error('trim atlas overflow: '+cells.length+' flat materials')
  cells.forEach(([name,row],k)=>{
    const cx=(k%8)*TC,cy=Math.floor(k/8)*TC
    const col=row.colour||[128,128,128]
    const eid=row.emissive?emIds.indexOf(row.emissive)+1:0
    for(let y=0;y<TC;y++)for(let x=0;x<TC;x++){
      const o=((cy+y)*T+cx+x)*4
      TA[o]=col[0];TA[o+1]=col[1];TA[o+2]=col[2];TA[o+3]=eid?eid*16:0
    }
    row.trimCell=k
    row.trimUV=[cx/T,1-(cy+TC)/T,(cx+TC)/T,1-cy/T]
  })
  putTexture('trim_atlas',encodePNG(T,T,TA),{file:'trim_atlas_1024.png',w:T,h:T,role:'Trim/props kit atlas (flat colours, iron, red paint, cream, glass, signal lenses; alpha = emissive id + 1)',linear:false,decoded:T*T*4})
  // --- small pages copied from the slice ---
  const copy=(id,rel,file,role,w,h,linear=false)=>{
    const buf=fs.readFileSync(path.join(SLICE,rel));const sz=pngSize(buf)
    putTexture(id,buf,{file,w:sz.width,h:sz.height,role,linear,decoded:sz.width*sz.height*4,source:rel})
  }
  copy('half_light_color','v001/half_light_bar_front/textures/london_half_light_frontage_v001_2k_color.png','half_light_color_2048.png','Half Light hero colour (sRGB)',2048,2048)
  copy('half_light_normal','v001/half_light_bar_front/textures/london_half_light_frontage_v001_2k_normal.png','half_light_normal_1024.png','Half Light hero normal (linear)',1024,1024,true)
  copy('half_light_rough','v001/half_light_bar_front/textures/london_half_light_frontage_v001_2k_roughness.png','half_light_rough_1024.png','Half Light hero roughness (linear)',1024,1024,true)
  copy('clock_face','v003/textures/clock_face_512.png','clock_face_512.png','Elizabeth Tower dial (sRGB)',512,512)
  copy('skyline_atlas','v003/textures/skyline_atlas_1024.png','skyline_atlas_1024.png','Skyline windows atlas, 2 x 2 cells (sRGB)',1024,1024)
  copy('city_pave','v003/textures/city_ground_pave_1024.png','city_pave_1024.png','City paving tile, 4.8 m world tile (sRGB)',1024,1024)
  copy('signs','v002/textures/uk_signs_sheet_1024.png','signs_1024.png','UK signs sheet, 2 x 3 cells (sRGB)',1024,1024)
  copy('bus_flag','v002/textures/bus_stop_flag_512.png','bus_flag_512.png','Bus stop flag face (sRGB)',512,512)
  copy('phone_strip','v002/textures/phone_box_telephone_512.png','phone_strip_512.png','Kiosk TELEPHONE fascia strip (sRGB)',512,512)
}

// =====================================================================
// 7. LDN1 writer
// =====================================================================
function writeLDN1({meshes,chunkCount=0}){
  // meshes: [{name, owner, family, lod, flags, toneId, positions(Float32), normals(Float32), uvs(Float32), tones(Uint8), infos(Uint8) or null, indices(Uint32)}]
  const names=[],strings=new Map()
  const strOff=name=>{
    if(strings.has(name))return strings.get(name)
    strings.set(name,null);names.push(name);return null
  }
  for(const m of meshes)strOff(m.name)
  let stringBytes=0
  for(const s of names)stringBytes+=2+Buffer.byteLength(s)
  const dirOffset=48,stringOffset=dirOffset+meshes.length*LDN_DIR
  let cursor=stringOffset+stringBytes
  cursor=(cursor+3)&~3
  const dataOffset=cursor
  const offsets=new Map()
  let sc=0
  for(const m of names){
    const b=Buffer.from(m,'utf8')
    offsets.set(m,{off:sc+2,len:b.length})
    sc+=2+b.length
  }
  cursor=dataOffset
  const align4=()=>{cursor=(cursor+3)&~3}
  const blocks=[],blocksLen=[]
  const pushBuf=(buf,align)=>{align4();const off=cursor;blocks.push(buf);blocksLen.push(buf.length);cursor+=buf.length;return off}
  const dir=[];const dirBuf=Buffer.alloc(meshes.length*LDN_DIR)
  const dv=new DataView(dirBuf.buffer)
  let vTotal=0,iTotal=0
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
  meshes.forEach((m,k)=>{
    const vc=m.positions.length/3
    const idx=m.indices instanceof Uint32Array?m.indices:Uint32Array.from(m.indices)
    const pos=Float32Array.from(m.positions)
    const nrm=new Int8Array(vc*3)
    for(let i=0;i<vc*3;i++)nrm[i]=Math.max(-127,Math.min(127,Math.round(m.normals[i]*127)))
    let tone=m.tones
    if(!(tone instanceof Uint8Array))tone=Uint8Array.from(tone)
    let info=m.infos
    if(!info){info=new Uint8Array(vc*4);for(let i=0;i<vc;i++){info[i*4]=m.familyId??0;info[i*4+1]=m.toneId??255;info[i*4+2]=m.flags??0;info[i*4+3]=m.lod}}
    // bounds (needed before quantising positions: int16 relative to min)
    const bmin=[Infinity,Infinity,Infinity],bmax=[-Infinity,-Infinity,-Infinity]
    for(let i=0;i<vc;i++)for(let c=0;c<3;c++){const v=pos[i*3+c];if(v<bmin[c])bmin[c]=v;if(v>bmax[c])bmax[c]=v}
    if(!vc){bmin.fill(0);bmax.fill(0)}
    const ext=Math.max(bmax[0]-bmin[0],bmax[1]-bmin[1],bmax[2]-bmin[2])
    const scale=ext>0?ext/32767:1
    const q=new Int16Array(vc*3)
    for(let i=0;i<vc;i++)for(let c=0;c<3;c++)q[i*3+c]=Math.max(-32767,Math.min(32767,Math.round((pos[i*3+c]-bmin[c])/scale)))
    const uvq=new Uint16Array(vc*2)
    for(let i=0;i<vc*2;i++)uvq[i]=Math.max(0,Math.min(65535,Math.round((m.uvs[i]??0)*65535)))
    const indexOff=pushBuf(Buffer.from(idx.buffer,idx.byteOffset,idx.byteLength))
    const posOff=pushBuf(Buffer.from(q.buffer,q.byteOffset,q.byteLength))
    const nrmOff=pushBuf(Buffer.from(nrm.buffer,nrm.byteOffset,nrm.byteLength))
    const uvOff=pushBuf(Buffer.from(uvq.buffer,uvq.byteOffset,uvq.byteLength))
    const toneOff=pushBuf(Buffer.from(tone.buffer,tone.byteOffset,tone.byteLength))
    const infoOff=pushBuf(Buffer.from(info.buffer,info.byteOffset,info.byteLength))
    for(let c=0;c<3;c++){if(bmin[c]<min[c])min[c]=bmin[c];if(bmax[c]>max[c])max[c]=bmax[c]}
    const cx=(bmin[0]+bmax[0])/2,cy=(bmin[1]+bmax[1])/2,cz=(bmin[2]+bmax[2])/2
    let r=0
    for(let i=0;i<vc;i++){const d=Math.hypot(pos[i*3]-cx,pos[i*3+1]-cy,pos[i*3+2]-cz);if(d>r)r=d}
    const so=offsets.get(m.name)
    const o=k*LDN_DIR
    dv.setUint32(o,stringOffset+so.off,true);dv.setUint16(o+4,so.len,true);dv.setUint16(o+6,m.owner??0,true)
    dv.setUint8(o+8,LDN_FAMILIES.indexOf(m.family));dv.setUint8(o+9,m.lod??0);dv.setUint8(o+10,m.flags??0);dv.setUint8(o+11,m.toneId??255)
    dv.setUint32(o+12,idx.length,true);dv.setUint32(o+16,vc,true)
    dv.setUint32(o+20,indexOff,true);dv.setUint32(o+24,posOff,true);dv.setUint32(o+28,nrmOff,true)
    dv.setUint32(o+32,uvOff,true);dv.setUint32(o+36,toneOff,true);dv.setUint32(o+40,infoOff,true)
    for(let c=0;c<3;c++)dv.setFloat32(o+44+c*4,bmin[c],true)
    for(let c=0;c<3;c++)dv.setFloat32(o+56+c*4,bmax[c],true)
    dv.setFloat32(o+68,cx,true);dv.setFloat32(o+72,cy,true);dv.setFloat32(o+76,cz,true);dv.setFloat32(o+80,r,true)
    dv.setFloat32(o+84,scale,true) // position scale: pos = min + int16 * scale
    vTotal+=vc;iTotal+=idx.length
  })
  align4()
  const total=cursor
  const header=Buffer.alloc(48)
  header.write(LDN_MAGIC,0,'latin1');header.writeUInt16LE(1,4);header.writeUInt16LE(48,6)
  header.writeUInt32LE(meshes.length,8);header.writeUInt32LE(chunkCount,12);header.writeUInt32LE(names.length,16)
  header.writeUInt32LE(dirOffset,20);header.writeUInt32LE(stringOffset,24);header.writeUInt32LE(dataOffset,28)
  header.writeUInt32LE(total,32);header.writeUInt32LE(0,36);header.writeUInt32LE(0,40);header.writeUInt32LE(0,44)
  const stringBlock=Buffer.alloc(stringBytes)
  let sp=0
  for(const s of names){
    const b=Buffer.from(s,'utf8');stringBlock.writeUInt16LE(b.length,sp);sp+=2;b.copy(stringBlock,sp);sp+=b.length
  }
  const dataBlocks=blocks
  const gap=Buffer.alloc(Math.max(0,dataOffset-(stringOffset+stringBytes)))
  const parts=[header,dirBuf,stringBlock,gap,...dataBlocks]
  // blocks were laid out sequentially with alignment; pad between them as recorded
  const out=Buffer.alloc(total)
  let w=0
  const write=(buf)=>{buf.copy(out,w);w+=buf.length}
  write(header);write(dirBuf);write(stringBlock);w=stringOffset+stringBytes
  let cur=dataOffset
  // The blocks are contiguous with their alignment computed above: rebuild positions from directory offsets instead.
  // Simpler: recompute by walking mesh order the same way pushBuf did.
  let pos=dataOffset
  const pad=off=>{while(pos<off)out[pos++]=0}
  const seq=[]
  // re-walk to get offsets in order
  // (offsets are deterministic: align4 then buf)
  // note: blocks already pushed in order, so mirror the alignment
  let p2=dataOffset
  let bi=0
  for(const blk of dataBlocks){
    p2=(p2+3)&~3
    const padded=p2
    blk.copy(out,padded)
    p2+=blk.length
    bi++
  }
  return {buffer:out,total,vTotal,iTotal,bytes:out}
}

// =====================================================================
// 8. Kit packet: every asset mesh per LOD per family, local space (glTF
//    +Y up, metres, front +Z). Source UVs kept for the textured pass.
// =====================================================================
function buildKit(){
  const kitMeshes=[]
  const assets=[]
  for(const a of ASSETS){
    const entry={id:a.id,group:a.group,kind:a.kind,name:a.name,licence:'PROJECT-OVERDRIVE-ORIGINAL',source:'Original PROJECT OVERDRIVE work (own geometry and sheets)',lods:{},textures:[],materials:[],nodes:[],triangles:{},lodNote:a.lodNote||''}
    for(const [lodStr,rel] of Object.entries(a.lodFiles)){
      const lod=Number(lodStr)
      const glb=loadGLB(rel)
      if(!glbs.get('__classified_'+rel)){classify(glb);glbs.set('__classified_'+rel,true);entry.sourceFiles=entry.sourceFiles||[];entry.sourceFiles.push(rel)}
      const nodeNames=a.nodes||null
      const repeatNames=a.repeatNodes||null
      const found=new Set()
      const perFam={}
      let tris=0
      const usedMats=new Set()
      const record=(nodeName,meshIndex,bake)=>{
        const node=glb.nodes.find(n=>n.name===nodeName)
        if(!node||node.mesh===undefined)return false
        found.add(nodeName)
        for(const p of glb.meshPrims(node.mesh)){
          const mat=glb.materials[p.material]
          const row=table[mat.name]
          if(!row)continue
          const fam=perFam[row.family]??(perFam[row.family]={pos:[],nor:[],uv:[],tone:[],idx:[],count:0,mats:new Set(),toneId:row.tone??255})
          const col=matColour(row,mat)
          if(row.tex)entry.textures.push(row.tex)
          usedMats.add(mat.name)
          const base=p.pos,baseN=p.nor,baseUV=p.uv,baseI=p.indices||Array.from({length:p.count},(_,i)=>i)
          const v0=fam.count
          for(let i=0;i<p.count;i++){
            let x=base[i*3],y=base[i*3+1],z=base[i*3+2]
            let nx=baseN?baseN[i*3]:0,ny=baseN?baseN[i*3+1]:1,nz=baseN?baseN[i*3+2]:0
            if(bake){const r=bake(x,y,z,nx,ny,nz);x=r[0];y=r[1];z=r[2];nx=r[3];ny=r[4];nz=r[5]}
            fam.pos.push(x,y,z);fam.nor.push(nx,ny,nz)
            fam.uv.push(baseUV?baseUV[i*2]:0,baseUV?baseUV[i*2+1]:0)
            fam.tone.push(col[0],col[1],col[2]);fam.count++
          }
          for(let i=0;i<baseI.length;i++)fam.idx.push(v0+baseI[i])
          tris+=baseI.length/3
        }
        return true
      }
      for(const n of (nodeNames||glb.nodes.filter(n=>n.mesh!==undefined).map(n=>n.name))){
        const ok=record(n,null,null)
        if(!ok&&nodeNames)entry.missingNodes=(entry.missingNodes||[]).concat([rel+':'+n])
      }
      for(const n of (repeatNames||[])){
        // repeat module is stored as its own entry in the same GLB, not merged
        const node=glb.nodes.find(x=>x.name===n)
        if(node&&node.mesh!==undefined)entry[n]=true
      }
      for(const [famName,f] of Object.entries(perFam)){
        for(const mn of f.mats)void mn
      }
      // material list for this asset
      for(const mn of usedMats){if(!entry.materials.includes(mn))entry.materials.push(mn)}
      entry.nodes.push(...[...found])
      entry.triangles[lod]=Math.round(tris)
      entry.lods[lod]={file:rel,triangles:Math.round(tris),families:Object.keys(perFam),meshes:[]}
      for(const [famName,f] of Object.entries(perFam)){
        if(!f.count)continue
        const mesh={name:`${a.id}_lod${lod}_${famName}`,owner:assets.length,family:famName,lod,flags:0,toneId:f.toneId,
          positions:Float32Array.from(f.pos),normals:Float32Array.from(f.nor),uvs:Float32Array.from(f.uv),
          tones:Uint8Array.from(f.tone.map(Math.round)),indices:Uint32Array.from(f.idx)}
        kitMeshes.push(mesh)
        entry.lods[lod].meshes.push(mesh.name)
        entry.bounds=entry.bounds||{min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]}
        for(let i=0;i<f.pos.length;i+=3)for(let c=0;c<3;c++){const v=f.pos[i+c];if(v<entry.bounds.min[c])entry.bounds.min[c]=v;if(v>entry.bounds.max[c])entry.bounds.max[c]=v}
      }
      // LampPoint empty (lamp GLBs)
      if(a.lampPoint){
        const lp=glb.nodes.find(n=>n.name==='LampPoint'&&n.mesh===undefined)
        if(lp)entry.lampPoint={node:'LampPoint',local:lp.t.map(v=>Math.round(v*1000)/1000)}
      }
      // repeat bay module (parliament bay) as its own mini asset
      if(repeatNames&&repeatNames.length){
        for(const rn of repeatNames){
          const node=glb.nodes.find(n=>n.name===rn)
          if(!node||node.mesh===undefined)continue
          const famBuf={}
          let rtris=0
          for(const p of glb.meshPrims(node.mesh)){
            const mat=glb.materials[p.material],row=table[mat.name]
            if(!row)continue
            const fam=famBuf[row.family]??(famBuf[row.family]={pos:[],nor:[],uv:[],tone:[],idx:[],count:0,toneId:row.tone??255,mats:new Set()})
            const col=matColour(row,mat)
            fam.mats.add(mat.name)
            const v0=fam.count,baseI=p.indices||Array.from({length:p.count},(_,i)=>i)
            for(let i=0;i<p.count;i++){fam.pos.push(p.pos[i*3],p.pos[i*3+1],p.pos[i*3+2]);fam.nor.push(p.nor?p.nor[i*3]:0,p.nor?p.nor[i*3+1]:1,p.nor?p.nor[i*3+2]:0);fam.uv.push(p.uv?p.uv[i*2]:0,p.uv?p.uv[i*2+1]:0);fam.tone.push(col[0],col[1],col[2]);fam.count++}
            for(let i=0;i<baseI.length;i++)fam.idx.push(v0+baseI[i])
            rtris+=baseI.length/3
          }
          const rep={id:rn,group:a.group,kind:a.kind,name:'Parliament bay module 3.2 m',licence:'PROJECT-OVERDRIVE-ORIGINAL',source:a.id,lods:{0:{file:rel,triangles:Math.round(rtris),families:Object.keys(famBuf),meshes:[]}},triangles:{0:Math.round(rtris)},textures:[],materials:[]}
          for(const [famName,f] of Object.entries(famBuf)){
            if(!f.count)continue
            const mesh={name:`${rn}_lod0_${famName}`,owner:assets.length,family:famName,lod:0,flags:0,toneId:f.toneId,
              positions:Float32Array.from(f.pos),normals:Float32Array.from(f.nor),uvs:Float32Array.from(f.uv),tones:Uint8Array.from(f.tone.map(Math.round)),indices:Uint32Array.from(f.idx)}
            kitMeshes.push(mesh);rep.lods[0].meshes.push(mesh.name);rep.materials.push(...f.mats)
          }
          assets.push(rep)
        }
      }
    }
    assets.push(entry)
  }
  // asset index map for placements (by id)
  return {kitMeshes,assets}
}
const matColour=(row,mat)=>{
  if(row.colour)return row.colour.map(v=>Math.round(v))
  if(row.tone!==undefined&&row.tone!==null)return TONE_COLOURS[row.tone]
  return mat.base.slice(0,3).map(srgb255)
}

// =====================================================================
// 9. Placement plan (slice: d 0-1,100 m, both sides + Tower chunk 14)
// =====================================================================
const TERRACE_W=24.4,TERRACE_D=7.2,TERRACE_H=11.92,TERRACE_TONES=[0,1,2,3,4,5,6]
const PARL_D0=1000,PARL_W=55.4,PARL_FRONT=22,PARL_BAY=3.2,PARL_BAYS=4
const HALF_LIGHT_W=6.22
const TOWER={d:1140,l:16,w:15.1,depth:15.1,h:96.2,front:8.5}
function sliceGaps(){
  // gaps from the map pack + the real kit ranges (Half Light span, Parliament range)
  const list=gaps.map(([a,b,s])=>({a,b,s}))
  list.push({a:0,b:HALF_LIGHT_W+0.1,s:-1})
  list.push({a:PARL_D0,b:PARL_D0+PARL_W+PARL_BAYS*PARL_BAY,s:-1})
  return list
}
function districtAt(d){
  for(const x of districts)if(d>=x.from&&d<x.to)return x
  return districts[0]
}
function nextGap(list,d,side){
  let best=null
  for(const g of list){
    if(g.s!==0&&g.s!==side)continue
    if(g.b<=d)continue
    if(!best||g.a<best.a)best=g
  }
  return best
}
function buildPlacements(){
  const gl=sliceGaps()
  const blocks=[],props=[],lamps=[]
  const addBlock=(b)=>{blocks.push({...b,chunk:chunkIndex(b.d0+0.01)})}
  // Half Light bar front: left side, front line l = -9.0, local x 0..6.22 along +d
  addBlock({kind:'half_light',asset:'half_light_front',d0:0,d1:HALF_LIGHT_W,side:-1,front:9.0,depth:0.6,w:HALF_LIGHT_W,H:4.2,tone:0,shop:true})
  // Terraces both sides from d = 0 to the slice end, skipping gaps
  let ti=0
  for(const side of [-1,1]){
    let d=0
    let guard=0
    while(d<SLICE_END-1&&guard++<400){
      const g=nextGap(gl,d,side)
      const limit=g?Math.min(g.a,SLICE_END):SLICE_END
      if(d+TERRACE_W>limit+0.01){
        if(g&&g.a<=d+0.01){d=g.b+0.2;continue}
        d=limit+0.2;continue
      }
      const dist=districtAt(d+TERRACE_W/2)
      const tone=dist.tones[ti%dist.tones.length]
      const front=9.0+(ti%3===1?0.5:ti%3===2?1.1:0)
      addBlock({kind:'terrace',asset:'terrace_block',d0:d,d1:d+TERRACE_W,side,front,depth:TERRACE_D,w:TERRACE_W,H:TERRACE_H,tone,shop:false,dist:d+TERRACE_W/2})
      ti++;d+=TERRACE_W+0.2
    }
  }
  // Parliament riverside range + 4 repeat bays on the left behind Parliament Square (d 1000-1068.2)
  addBlock({kind:'parliament',asset:'parliament_riverside',d0:PARL_D0,d1:PARL_D0+PARL_W,side:-1,front:PARL_FRONT,depth:19.6,w:PARL_W,H:69,tone:3,shop:false})
  for(let k=0;k<PARL_BAYS;k++)addBlock({kind:'parliament_bay',asset:'Parliament_Bay_3p2m',d0:PARL_D0+PARL_W+k*PARL_BAY,d1:PARL_D0+PARL_W+(k+1)*PARL_BAY,side:-1,front:PARL_FRONT,depth:9.0,w:PARL_BAY,H:24.6,tone:3,shop:false})
  // Elizabeth Tower: right side, d 1140, centre l = 16 (chunk 14)
  addBlock({kind:'tower',asset:'elizabeth_tower',d0:TOWER.d-TOWER.w/2,d1:TOWER.d+TOWER.w/2,side:1,front:TOWER.front,depth:TOWER.depth,w:TOWER.w,H:TOWER.h,tone:3,shop:false})
  // --- Lamps: every 22 m, alternating sides, on the pavement at |l| = 5.3 ---
  let li=0
  for(let d=18;d<SLICE_END;d+=22,li++){
    const side=(li%2===0)?1:-1
    const kind=d<100?'victorian':'modern'
    const colour=kind==='victorian'?[255,196,120]:[235,240,255]
    lamps.push({asset:'street_lamp',kind,set:kind==='victorian'?'lamp_victorian':'lamp_modern',d,side,l:5.3,radius:kind==='victorian'?14:12,poolColour:colour,chunk:chunkIndex(d)})
  }
  // a second Victorian lamp pair right outside the bar (3 Victorian lamps near d 0-90)
  for(const [d,side] of [[26,-1],[40,1]])lamps.push({asset:'street_lamp',kind:'victorian',set:'lamp_victorian',d,side,l:5.3,radius:14,poolColour:[255,196,120],chunk:chunkIndex(d)})
  // --- Props ---
  const prop=(asset,d,side,l,headingDeg=0,extra={})=>props.push({asset,set:asset,d,side,l,heading:headingDeg,chunk:chunkIndex(d),...extra})
  // traffic signals at the three kerb drops (both ends)
  for(const d of [403.5,416.5,473.5,482.5])prop('traffic_light',d,1,5.0,180)
  prop('traffic_light',245.5,-1,5.0,0);prop('traffic_light',254.5,-1,5.0,0)
  // bollards outside the Half Light (left) and at two crossings
  for(let k=0;k<5;k++)prop('bollard',2.5+k*3.0,-1,5.0,0)
  for(const d of [118,120.4,122.8,330,332.4,334.8,700,702.4,704.8])prop('bollard',d,1,5.0,0)
  // litter bins, post boxes, kiosks, bus flags
  for(const [d,side] of [[34,-1],[150,1],[310,-1],[420,1],[530,-1],[640,1],[705,-1],[820,1],[905,-1],[990,1],[1060,1]])prop('litter_bin',d,side,5.6,0)
  for(const [d,side] of [[34,-1],[96,1],[250,1],[590,-1],[790,1],[1012,1]])prop('post_box',d,side,5.5,0)
  for(const [d,side] of [[120,-1],[620,1],[890,1]])prop('phone_box',d,side,6.2,0)
  for(const [d,side] of [[300,1],[480,1],[760,-1],[1040,-1]])prop('bus_stop',d,side,5.4,180)
  // signs (on posts): 20/30 mph, bends, one-way, keep-left
  const sign=(node,d,side,l)=>prop('uk_signs',d,side,l,0,{node})
  sign('Sign_30mph',12,1,5.2);sign('Sign_30mph',12,-1,5.2)
  sign('Sign_20mph',330,1,5.2);sign('Sign_20mph',330,-1,5.2)
  sign('Sign_20mph',330+3300-3300+560,1,5.2)
  sign('Sign_BendLeft',200,1,5.2);sign('Sign_BendRight',268,-1,5.2)
  sign('Sign_OneWay',254,-1,5.2);sign('Sign_KeepLeft',120,1,5.2);sign('Sign_KeepLeft',700,-1,5.2)
  sign('Sign_20mph',640,-1,5.2);sign('Sign_BendRight',880,1,5.2);sign('Sign_20mph',1000,-1,5.2)
  // road paint: 15 m strips every 15 m from d = 0 to 1,095 m (centre of strip at d+7.5)
  const paint=[]
  for(let d=0;d+15<=SLICE_END;d+=15)paint.push({asset:'road_paint',set:'road_paint',d:d+7.5,side:0,l:0,heading:0,chunk:chunkIndex(d+7.5)})
  return {blocks,props,lamps,paint}
}

// =====================================================================
// 10. Bake chunk packets (world space, hard-shader uv: u = spec, v = 0)
// =====================================================================
const deg=d=>d*Math.PI/180
function frameFor(b){
  // road frame at the block centre; base at pavement height (0.14) minus a
  // 0.30 m sink so nothing floats over the cambered road
  const dc=(b.d0+b.d1)/2
  const a=heading(dc),D=[Math.sin(a),0,-Math.cos(a)],L=[Math.cos(a),0,Math.sin(a)]
  const s=b.side
  // local X -> (+D for left side, -D for right side); local Z (front) -> -s*L (toward the road)
  const X=[s>0?-D[0]:D[0],0,s>0?-D[2]:D[2]],Z=[-s*L[0],0,-s*L[2]]
  const dStart=s>0?b.d1:b.d0
  const p=roadPoint(dStart,s*b.front)
  const baseY=altitude(dc)+0.14-0.30
  const T=[p.x,baseY,p.z]
  return {T,X,Z,D,L,a,s,dc}
}
const xf=(F)=> (x,y,z,nx,ny,nz)=>{
  const wx=F.T[0]+F.X[0]*x+F.Z[0]*z, wy=F.T[1]+y, wz=F.T[2]+F.X[2]*x+F.Z[2]*z
  const wnx=F.X[0]*nx+F.Z[0]*nz, wny=ny, wnz=F.X[2]*nx+F.Z[2]*nz
  const l=Math.hypot(wnx,wny,wnz)||1
  return [wx,wy,wz,wnx/l,wny/l,wnz/l]
}
function propFrame(p){
  const a=heading(p.d)+(p.heading?deg(p.heading):0)
  // yaw: local +Z toward the road side (-s*L) then heading turn about Y
  const s=p.side||1,aL=heading(p.d)
  const L=[Math.cos(aL),0,Math.sin(aL)],D=[Math.sin(aL),0,-Math.cos(aL)]
  let Z=[-s*L[0],0,-s*L[2]],X=[s>0?-D[0]:D[0],0,s>0?-D[2]:D[2]]
  const c=Math.cos(p.heading?deg(p.heading):0),sn=Math.sin(p.heading?deg(p.heading):0)
  const rot=(v)=>[v[0]*c+v[2]*sn,0,-v[0]*sn+v[2]*c]
  X=rot(X);Z=rot(Z)
  const pt=roadPoint(p.d,s*(p.l??5.2))
  const T=[pt.x,terrainHeight(p.d,s*(p.l??5.2)),pt.z]
  return {T,X,Z}
}
// Lamp yaw: lantern faces the road (same as a prop with heading 0)
const lib={}
function assetLod(assetId,lod){
  const a=lib.assets.find(x=>x.id===assetId)
  if(!a){
    // repeat module look-up (Parliament_Bay_3p2m)
    return lib.assets.find(x=>x.lods[lod])||null
  }
  return a.lods[lod]||null
}
function meshesOf(assetId,lod){
  const a=lib.assets.find(x=>x.id===assetId)
  if(!a||!a.lods[lod])return []
  return a.lods[lod].meshes.map(n=>lib.kitByName.get(n)).filter(Boolean)
}
function buildChunks(placements){
  const chunks=[]
  const batches={}
  const order=[]  // asset order for deterministic merging
  const ensure=(c,lod,fam)=>{
    const key=c+'|'+lod+'|'+fam
    if(!batches[key]){batches[key]={pos:[],nor:[],uv:[],tone:[],idx:[],count:0,spec:0.07};order.push(key)}
    return batches[key]
  }
  const append=(batch,mesh,transform,spec,forceTone)=>{
    const v0=batch.count,pos=mesh.positions,nor=mesh.normals,tones=mesh.tones,vc=pos.length/3
    for(let i=0;i<vc;i++){
      let x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],nx=nor[i*3]/127,ny=nor[i*3+1]/127,nz=nor[i*3+2]/127
      const r=transform?transform(x,y,z,nx,ny,nz):[x,y,z,nx,ny,nz]
      batch.pos.push(r[0],r[1],r[2]);batch.nor.push(r[3],r[4],r[5])
      batch.uv.push(spec,0)
      if(forceTone)batch.tone.push(forceTone[0],forceTone[1],forceTone[2])
      else batch.tone.push(tones[i*3],tones[i*3+1],tones[i*3+2])
      batch.count++
    }
    const idx=mesh.indices
    for(let i=0;i<idx.length;i++)batch.idx.push(v0+idx[i])
  }
  const put=(rec,assetId,lod,forceFamily,forceTone)=>{
    for(const mesh of meshesOf(assetId,lod)){
      const fam=forceFamily||mesh.family
      const row=table[Object.keys(table).find(n=>n===mesh.materialName)]||null
      const spec=mesh.spec??(fam==='glass'?0.9:fam==='glow'?0:fam==='masonry'?0.07:0.09)
      const b=ensure(rec.chunk,lod,fam)
      append(b,mesh,rec._xf,spec,forceTone)
    }
  }
  // Blocks
  for(const b of placements.blocks){
    const F=frameFor(b);b._xf=xf(F)
    // LOD0
    put(b,b.asset,0,null,null)
    // LOD1: LOD1 if present else LOD0
    const has1=meshesOf(b.asset,1).length>0
    put(b,b.asset,has1?1:0,null,null)
    // LOD2: silhouette merged into masonry; landing 2 if present else LOD1 else LOD0
    const l2=meshesOf(b.asset,2).length>0?2:has1?1:0
    for(const mesh of meshesOf(b.asset,l2)){
      const col=[mesh.tones[0],mesh.tones[1],mesh.tones[2]]
      // average tone colour of the mesh
      let r=0,g=0,bl=0
      const vcx=mesh.positions.length/3
      for(let i=0;i<vcx;i++){r+=mesh.tones[i*3];g+=mesh.tones[i*3+1];bl+=mesh.tones[i*3+2]}
      const n=Math.max(1,vcx),tone=[Math.round(r/n),Math.round(g/n),Math.round(bl/n)]
      const batch=ensure(b.chunk,2,'masonry')
      append(batch,mesh,b._xf,0.07,tone)
    }
    // placements list entry (manifest)
    b.chunk=chunkIndex(b.d0+0.01)
  }
  // Lamps and props (LOD0 and LOD1; paint and signs only have LOD0)
  const propRecs=[...placements.propList, ...placements.lampList]
  for(const p of propRecs){
    const F=propFrame(p);p._xf=xf(F)
    const has1=meshesOf(p.asset,1).length>0
    put(p,p.asset,0,null,null)
    put(p,p.asset,has1?1:0,null,null)
  }
  // Paint: conform each vertex to the road camber + bank, 6 mm above
  for(const p of placements.paintList){
    p.chunk=chunkIndex(wrap(p.d))
    for(const mesh of meshesOf('road_paint',0)){
      const b=ensure(p.chunk,0,mesh.family)
      const b2=ensure(p.chunk,1,mesh.family)
      const bake=(x,y,z,nx,ny,nz)=>{
        // local X -> +l, local Z -> -d (strip runs along +d)
        const dv=p.d-z, lv=x
        const pt=roadPoint(dv,lv)
        return [pt.x,terrainHeight(dv,lv)+0.006,pt.z,nx,ny,nz]
      }
      for(const batch of [b,b2]){
        const v0=batch.count,vc=mesh.positions.length/3
        for(let i=0;i<vc;i++){
          const r=bake(mesh.positions[i*3],mesh.positions[i*3+1],mesh.positions[i*3+2],mesh.normals[i*3]/127,mesh.normals[i*3+1]/127,mesh.normals[i*3+2]/127)
          batch.pos.push(r[0],r[1],r[2]);batch.nor.push(r[3],r[4],r[5]);batch.uv.push(mesh.spec??0.5,0)
          batch.tone.push(mesh.tones[i*3],mesh.tones[i*3+1],mesh.tones[i*3+2]);batch.count++
        }
        for(let i=0;i<mesh.indices.length;i++)batch.idx.push(v0+mesh.indices[i])
      }
    }
  }
  // Assemble chunk meshes per chunk/LOD/family
  const out=[]
  for(let c=0;c<=LAST_CHUNK;c++){
    let any=false
    for(let lod=0;lod<3;lod++)for(const fam of (lod===2?['masonry']:LDN_FAMILIES)){
      const key=c+'|'+lod+'|'+fam
      const bt=batches[key]
      if(!bt||!bt.count)continue
      any=true
      out.push({name:`chunk${String(c).padStart(2,'0')}_lod${lod}_${fam}`,owner:c,family:fam,lod,flags:0,toneId:fam==='masonry'?3:255,
        positions:Float32Array.from(bt.pos),normals:Float32Array.from(bt.nor),uvs:Float32Array.from(bt.uv),
        tones:Uint8Array.from(bt.tone),indices:Uint32Array.from(bt.idx)})
    }
  }
  return {meshes:out,batches}
}

// =====================================================================
// 11. Skyline packet (world-fixed, far backdrop)
// =====================================================================
const SKYLINE_PLACEMENT=[
  // asset id, d, l (from the map pack skyline slots), heading deg
  ['Sky_Block_Office_A',1720,70,0],['Sky_City_Gherkin',1790,96,20],['Sky_City_Tower42',1870,64,40],
  ['Sky_City_Shard',1930,118,15],['Sky_City_Wedge',2000,76,30],['Sky_Block_Office_B',1900,-78,200],
  ['Sky_Block_Office_C',1750,-96,180],['Sky_Canary_Pyramid',2440,74,10],['Sky_Canary_Round',2500,108,35],
]
function buildSkyline(){
  const meshes=[]
  const placements=[]
  for(const [node,d,l,hd] of SKYLINE_PLACEMENT){
    const a=lib.assets.find(x=>x.id==='skyline')
    const mesh=lib.kitByName.get(`skyline_lod1_masonry`)
    placements.push({node,d,l,heading:hd})
  }
  // The kit meshes merge every skyline node into one masonry mesh; bake per node instead:
  // re-read the skyline GLB nodes for individual placement.
  const glb=loadGLB('v003/skyline/skyline_towers_v001.glb')
  const acc={pos:[],nor:[],uv:[],tone:[],idx:[],count:0}
  for(const [nodeName,d,l,hd] of SKYLINE_PLACEMENT){
    const node=glb.nodes.find(n=>n.name===nodeName)
    if(!node)continue
    const a=heading(d)+deg(hd)
    // face the road: front +Z toward -sign(l)*L, then turn by hd
    const s=l>=0?1:-1
    const L=[Math.cos(a),0,Math.sin(a)],D=[Math.sin(a),0,-Math.cos(a)]
    const Z=[-s*L[0],0,-s*L[2]],X=[s>0?-D[0]:D[0],0,s>0?-D[2]:D[2]]
    const p=roadPoint(d,l)
    const T=[p.x,altitude(d)-1.0,p.z]
    const xf2=(x,y,z,nx,ny,nz)=>{
      const wx=T[0]+X[0]*x+Z[0]*z,wy=T[1]+y,wz=T[2]+X[2]*x+Z[2]*z
      const wnx=X[0]*nx+Z[0]*nz,wny=ny,wnz=X[2]*nx+Z[2]*nz
      const ln=Math.hypot(wnx,wny,wnz)||1
      return [wx,wy,wz,wnx/ln,wny/ln,wnz/ln]
    }
    for(const pr of glb.meshPrims(node.mesh)){
      const mat=glb.materials[pr.material],row=table[mat.name]
      if(!row)continue
      const col=matColour(row,mat)
      const v0=acc.count,baseI=pr.indices||Array.from({length:pr.count},(_,i)=>i)
      const spec=row.tex==='skyline_atlas'?0.12:0.08
      for(let i=0;i<pr.count;i++){
        const r=xf2(pr.pos[i*3],pr.pos[i*3+1],pr.pos[i*3+2],pr.nor?pr.nor[i*3]:0,pr.nor?pr.nor[i*3+1]:1,pr.nor?pr.nor[i*3+2]:0)
        acc.pos.push(r[0],r[1],r[2]);acc.nor.push(r[3],r[4],r[5]);acc.uv.push(spec,0);acc.tone.push(col[0],col[1],col[2]);acc.count++
      }
      for(let i=0;i<baseI.length;i++)acc.idx.push(v0+baseI[i])
    }
  }
  meshes.push({name:'skyline_slice',owner:0,family:'masonry',lod:1,flags:LDN_FLAG_EMISSIVE,toneId:6,
    positions:Float32Array.from(acc.pos),normals:Float32Array.from(acc.nor),uvs:Float32Array.from(acc.uv),
    tones:Uint8Array.from(acc.tone),indices:Uint32Array.from(acc.idx)})
  return {meshes,placements}
}

// =====================================================================
// 12. Main: build, assert, write, publish
// =====================================================================
function section(t){console.log('\n== '+t+' ==')}
function check(name,ok,detail){
  RESULT.checks.push({name,ok:!!ok,detail})
  console.log(`${ok?'PASS':'FAIL'}  ${name}  ${detail??''}`)
  if(!ok)RESULT.errors.push(name+(detail?' ('+detail+')':''))
}

buildTextures()
section('Kit packet')
lib.kit=buildKit()
lib.assets=lib.kit.assets
lib.kitByName=new Map(lib.kit.kitMeshes.map(m=>[m.name,m]))
// attach material name + spec to each kit mesh (for chunk baking)
{
  const a=ASSETS
  for(const m of lib.kit.kitMeshes){
    const asset=lib.assets[m.owner]
    const src=a.find(x=>x.id===asset?.id||(asset?.source===x.id&&x.repeatNodes?.includes(asset?.id)))
    // material: choose the row whose family matches and which the asset uses
    const cands=Object.entries(table).filter(([n,r])=>r.family===m.family&&r.firstSeen.size&&(asset?.materials||[]).includes(n))
    m.materialName=cands.length?cands[0][0]:null
    m.spec=cands.length?(table[cands[0][0]].spec??0.08):(m.family==='glass'?0.9:m.family==='glow'?0:0.07)
  }
}
// emissive table index for materials
const emIds=Object.keys(emissive)
for(const [n,r] of Object.entries(table)){
  if(r.emissive)r.emissiveId=emIds.indexOf(r.emissive)
}
// group summary
const groups={}
for(const a of lib.assets){
  const g=groups[a.group]??(groups[a.group]={name:a.group,tris:0,assets:[],materials:new Set(),textures:new Set()})
  g.assets.push(a.id)
  g.tris+=Object.entries(a.triangles).reduce((s,[lod,t])=>s+(lod==='0'?t:0),0)
  for(const m of a.materials||[])g.materials.add(m)
  for(const t of a.textures||[])g.textures.add(t)
}
for(const a of lib.assets){
  console.log(`  ${a.id.padEnd(24)} ${Object.entries(a.triangles).map(([l,t])=>'LOD'+l+' '+t).join(' / ')} tris  mats ${a.materials.length}  lods ${Object.keys(a.lods).join(',')}`)
  for(const [lod,info] of Object.entries(a.lods))for(const fam of info.families){
    const ms=info.meshes.map(n=>lib.kitByName.get(n)).filter(Boolean)
    for(const mm of ms)void fam
  }
}
if(matErrors.length)for(const e of matErrors)check('material table: '+e,false)
check('material table: every GLB material is in the pack material table',matErrors.length===0,matErrors.length?matErrors.length+' unknown':'all known')

// placements
const placements=buildPlacements()
// attach property aliases used by buildChunks
placements.propList=placements.props
placements.lampList=placements.lamps
placements.paintList=placements.paint
section('Chunk packet')
// pre-compute chunk geometry; placements get their chunk from d
for(const b of placements.blocks)b.chunk=chunkIndex(b.d0+0.01)
const chunkBuilt=buildChunks(placements)
section('Skyline packet')
const skyBuilt=buildSkyline()

// lamp pool data
const lampPools=placements.lamps.map(L=>{
  const s=L.side,p=roadPoint(L.d,s*L.l)
  const wp=[Math.round(p.x*100)/100,Math.round((terrainHeight(L.d,s*L.l)+4.78)*100)/100,Math.round(p.z*100)/100]
  return {chunk:L.chunk,set:L.set,kind:L.kind,d:L.d,side:s,l:L.l,pos:[Math.round(p.x*100)/100,Math.round(terrainHeight(L.d,s*L.l)*100)/100,Math.round(p.z*100)/100],lampPoint:[0,4.78,0],worldPoint:wp,poolColour:L.poolColour,radius:L.radius}
})
// wall / shop fixtures: Half Light wall lamps (glow_lamp_l/r world positions)
const hlFrame=frameFor(placements.blocks.find(b=>b.kind==='half_light'))
const fixtures=[]
{
  const glb=loadGLB('v001/half_light_bar_front/half_light_bar_front_v001.glb')
  for(const [nodeName,label] of [['london_half_light_frontage_v001_glow_lamp_l','Half Light wall lamp L'],['london_half_light_frontage_v001_glow_lamp_r','Half Light wall lamp R'],['london_half_light_frontage_v001_glow_sign','Half Light sign glow'],['london_half_light_frontage_v001_glow_hanging','Half Light hanging sign glow']]){
    const node=glb.nodes.find(n=>n.name===nodeName)
    if(!node||node.mesh===undefined)continue
    let cx=0,cy=0,cz=0,n=0
    for(const pr of glb.meshPrims(node.mesh)){for(let i=0;i<pr.count;i++){cx+=pr.pos[i*3];cy+=pr.pos[i*3+1];cz+=pr.pos[i*3+2];n++}}
    cx/=n;cy/=n;cz/=n
    const F=hlFrame
    const wx=F.T[0]+F.X[0]*cx+F.Z[0]*cz,wy=F.T[1]+cy,wz=F.T[2]+F.X[2]*cx+F.Z[2]*cz
    const r=nodeName.includes('lamp')?{colour:[255,192,120],strength:3.2,radius:6.0,kind:'warm wall'}:{colour:nodeName.includes('hanging')?[255,230,184]:[255,230,184],strength:nodeName.includes('hanging')?1.6:1.6,radius:4.0,kind:'shop'}
    fixtures.push({chunk:chunkIndex(0.01),label,d:Math.round((cx)*100)/100,pos:[Math.round(wx*100)/100,Math.round(wy*100)/100,Math.round(wz*100)/100],...r})
  }
}

// ---- write out ----
fs.mkdirSync(path.join(OUT,'textures'),{recursive:true})
section('Textures')
for(const t of Object.values(TEX)){
  fs.writeFileSync(path.join(OUT,'textures',t.file),t.buf)
  console.log(`  ${t.file.padEnd(26)} ${t.w} x ${t.h}  ${(t.buf.length/1024|0)} kB  ${t.role}`)
}
// kit bin
const kitBin=writeLDN1({meshes:lib.kit.kitMeshes})
fs.writeFileSync(path.join(OUT,'london-kit.bin'),kitBin.buffer)
const chunkBin=writeLDN1({meshes:chunkBuilt.meshes,chunkCount:LAST_CHUNK+1})
fs.writeFileSync(path.join(OUT,'london-chunks.bin'),chunkBin.buffer)
const skyBin=writeLDN1({meshes:skyBuilt.meshes})
fs.writeFileSync(path.join(OUT,'london-skyline.bin'),skyBin.buffer)

// ---- chunk table + budgets ----
const chunkTable=[]
for(let c=0;c<CHUNKS;c++){
  const inSlice=c<=LAST_CHUNK
  const blocks=placements.blocks.filter(b=>b.chunk===c)
  const props=placements.props.filter(p=>p.chunk===c)
  const lamps=placements.lamps.filter(l=>l.chunk===c)
  const paint=placements.paint.filter(p=>p.chunk===c)
  const tris=[0,0,0],fams=[new Set(),new Set(),new Set()]
  if(inSlice){
    for(const m of chunkBuilt.meshes)if(m.owner===c){tris[m.lod]+=m.indices.length/3;fams[m.lod].add(m.family)}
  }
  const records=blocks.length+props.length+lamps.length+paint.length
  chunkTable.push({
    i:c,start:c*CHUNK,end:Math.min((c+1)*CHUNK,LENGTH),length:Math.min((c+1)*CHUNK,LENGTH)-c*CHUNK,
    real:inSlice,
    tris:{lod0:Math.round(tris[0]),lod1:Math.round(tris[1]),lod2:Math.round(tris[2])},
    draws:{lod0:fams[0].size,lod1:fams[1].size,lod2:fams[2].size},
    families:{lod0:[...fams[0]],lod1:[...fams[1]],lod2:[...fams[2]]},
    records,blocks:blocks.map(b=>({kind:b.kind,asset:b.asset,d0:Math.round(b.d0*100)/100,d1:Math.round(b.d1*100)/100,side:b.side,front:b.front,depth:b.depth,w:b.w,H:b.H,tone:b.tone})),
    props:props.map(p=>({asset:p.asset,node:p.node||null,d:p.d,side:p.side,l:p.l,heading:p.heading})),
    lamps:lamps.map(l=>({set:l.set,kind:l.kind,d:l.d,side:l.side,l:l.l,radius:l.radius,poolColour:l.poolColour})),
    paint:paint.length,
  })
}

// ---- asserts (rendering doc 6.2) ----
section('Asserts (OVERDRIVE_LONDON_RENDERING.md 6.2)')
const realChunks=chunkTable.filter(c=>c.real)
// 1. group tri budget
for(const g of Object.values(groups)){
  check(`group tri budget: ${g.name} <= ${GROUP_CAP} tris`,g.tris<=GROUP_CAP,`${g.tris} tris`)
}
// 2. per-chunk tri budget LOD0 80k
{
  const worst=Math.max(...realChunks.map(c=>c.tris.lod0))
  const at=realChunks.find(c=>c.tris.lod0===worst)
  check(`per-chunk LOD0 tri budget <= ${GROUP_CAP} tris (real chunks 0-${LAST_CHUNK})`,worst<=GROUP_CAP,`worst chunk ${at.i}: ${at.tris.lod0} tris`)
}
// 3. draws per pass per chunk: LOD0 <= 4 families (hard 6), LOD1 <= 4, LOD2 = 1
{
  let bad=0,worst=0
  for(const c of realChunks){
    if(c.draws.lod0>4||c.draws.lod1>4||c.draws.lod2!==1)bad++
    worst=Math.max(worst,c.draws.lod0)
  }
  check('draws per pass: LOD0 <= 4 families (hard 6), LOD1 <= 4, LOD2 = 1 masonry',bad===0,`worst LOD0 ${worst} families, ${bad} chunks over`)
}
// 4. records per chunk <= 5,000
{
  const worst=Math.max(...chunkTable.map(c=>c.records))
  check('chunk instance record cap <= 5,000',worst<=5000,`worst chunk ${chunkTable.find(c=>c.records===worst).i}: ${worst} records`)
}
// 5. atlas <= 2,048 px
{
  const over=Object.values(TEX).filter(t=>t.w>2048||t.h>2048)
  const big=Object.values(TEX).reduce((m,t)=>Math.max(m,Math.max(t.w,t.h)),0)
  check('atlas size <= 2,048 px',over.length===0,`largest ${big} px; ${Object.values(TEX).length} pages`)
}
// 6. a LOD missing
{
  const miss=[]
  for(const a of ASSETS){
    for(const lod of a.req){
      const got=lib.assets.find(x=>x.id===a.id)
      if(!got||!got.lods[lod])miss.push(`${a.id} LOD${lod}`)
    }
  }
  check('no LOD missing (every required LOD present per asset)',miss.length===0,miss.length?miss.join(', '):`${ASSETS.length} assets checked`)
  check('chunk LOD2 present for every real chunk',realChunks.every(c=>c.tris.lod2>0),`${realChunks.filter(c=>c.tris.lod2>0).length}/${realChunks.length} chunks`)
}
// 7. licence row per asset
{
  const miss=lib.assets.filter(a=>!a.licence)
  check('licence id present on every asset',miss.length===0,miss.length?miss.map(a=>a.id).join(', '):`${lib.assets.length} assets = PROJECT-OVERDRIVE-ORIGINAL`)
}
// 8. texture budget (decoded MB)
{
  const total=Object.values(TEX).reduce((s,t)=>s+t.decoded,0)
  check('decoded texture total <= 64 MB',total<=64*1024*1024,`${(total/1024/1024).toFixed(1)} MB`)
}

// ---- manifest ----
const commit=(()=>{try{return execSync('git rev-parse HEAD',{cwd:GAME}).toString().trim()}catch{return 'unknown'}})()
const materialTable={}
for(const [name,r] of Object.entries(table)){
  materialTable[name]={family:r.family,toneId:r.tone??null,colour:r.colour||null,spec:r.spec,texture:r.tex||null,cell:r.cell??null,trimCell:r.trimCell??null,trimUV:r.trimUV||null,emissive:r.emissive?{id:r.emissive,index:r.emissiveId,colour:emissive[r.emissive].colour,strength:emissive[r.emissive].strength,noShadow:true}:null,firstSeen:[...r.firstSeen]}
}
const manifest={
  pack:PACK_ID,version:1,date:YEAR,commit,
  game:'PROJECT OVERDRIVE web (STRADA) London map pack ?map=london',
  licence:{summary:'All slice v001-v003 assets are original PROJECT OVERDRIVE work. No external files, no duty.',rows:'PROJECT-OVERDRIVE-ORIGINAL'},
  slice:{from:0,to:SLICE_END,chunksWithRealAssets:[0,LAST_CHUNK],note:'Chunk 14 holds only the Elizabeth Tower at d 1140 m. Chunks 15-41 stay grey-box until the next batch.'},
  files:{kit:'london-kit.bin',chunks:'london-chunks.bin',skyline:'london-skyline.bin'},
  families:LDN_FAMILIES,
  lods:{lod0:'< 120 m',lod1:'120-350 m',lod2:'350-900 m',skyline:'> 900 m'},
  materials:materialTable,
  emissive:Object.fromEntries(Object.entries(emissive).map(([k,v])=>[k,{id:v.id,label:v.label,colour:v.colour,strength:v.strength,noShadow:true,materials:v.materials}])),
  textures:Object.fromEntries(Object.values(TEX).map(t=>[t.id,{file:'textures/'+t.file,width:t.w,height:t.h,linear:t.linear,decodedBytes:t.decoded,role:t.role}])),
  atlases:{masonry:2048,data:2048,trim:1024,max:2048,maxRule:2048},
  litPaneDataMap:{page:'data_atlas_2048.png',channels:{R:'window pane mask',G:'lit-pane mask (fixed pattern, about 30 % per tone cell)',B:'dirt / roughness',A:'metal / flat id'},toneCells:8,windowGrid:{cols:4,rows:4},note:'Fixed pattern, not random per frame. Mirrors the masonry atlas cells; the facade shader does not sample it yet.'},
  assets:lib.assets.map(a=>({id:a.id,group:a.group,kind:a.kind,name:a.name,licence:a.licence,source:a.source,sourceFiles:a.sourceFiles||Object.values(ASSETS.find(x=>x.id===a.id)?.lodFiles||{}),
    lods:Object.fromEntries(Object.entries(a.lods).map(([l,i])=>[l,{triangles:i.triangles,families:i.families,meshes:i.meshes}])),
    triangles:a.triangles,bounds:a.bounds||null,materials:a.materials,textures:[...new Set(a.textures)],
    nodes:a.nodes&&a.nodes.length?a.nodes:undefined,lampPoint:a.lampPoint,derivedLod2:a.id==='terrace_block'||a.id==='parliament_riverside'?true:undefined,
    texturesPages:a.textures,emissive:(a.materials||[]).filter(m=>table[m]?.emissive).map(m=>({material:m,id:table[m].emissive,noShadow:true})),lodNote:a.lodNote||undefined,
    materialTable:(a.materials||[]).reduce((o,m)=>{o[m]=table[m]?.emissive?`emissive:${table[m].emissive}`:`family:${table[m]?.family}`;return o},{}),
  })),
  skyline:{file:'london-skyline.bin',triangles:skyBuilt.meshes[0].indices.length/3,families:['masonry'],texture:'skyline_atlas',band:'> 900 m',placements:skyBuilt.placements,note:'World-fixed far backdrop. Replace the placeholder skylineMesh when the pack is active.'},
  lampPools:{lampPointLocal:[0,4.78,0],counts:{total:lampPools.length,victorian:lampPools.filter(l=>l.kind==='victorian').length,modern:lampPools.filter(l=>l.kind==='modern').length},lamps:lampPools},
  fixtures,
  placements:placements.blocks.map(b=>({kind:b.kind,asset:b.asset,d0:Math.round(b.d0*100)/100,d1:Math.round(b.d1*100)/100,side:b.side,lateral:b.side*b.front,front:b.front,depth:b.depth,heading:0,scale:1,chunk:b.chunk})),
  chunkTable,
  budgets:{groupCap:GROUP_CAP,drawsPerPass:4,drawsHard:6,recordsPerChunk:5000,atlasMax:2048,
    groupTris:Object.fromEntries(Object.values(groups).map(g=>[g.name,g.tris])),
    worstChunkLod0:Math.max(...realChunks.map(c=>c.tris.lod0)),
    worstChunkRecords:Math.max(...chunkTable.map(c=>c.records)),
    texturesDecodedBytes:Object.values(TEX).reduce((s,t)=>s+t.decoded,0)},
  asserts:RESULT.checks,
  gaps:['Lamp fixtures: lamp glass is an emissive mesh with no real light; pools come from the LampPoint list (8 pool caps, 4 shadow casters are renderer work).',
    'Facade detail is still flat tone colour in the chunk packets (hard shader path). The masonry, data and trim atlases are packed for the textured facade pass.',
    'Parliament and the terrace have no explicit LOD2 mesh; chunk LOD2 merges the LOD1 silhouette.',
    'No LODs for UK signs and road paint; road paint strips are 6 mm above the cambered road.',
    'Pavement kit and city ground tiles are in the kit packet but not placed: the London road profile already draws kerbs and pavement.',
    'Half Light has no LOD chain and no bar interior.',
    'Parked cars, street trees, railings and benches have no slice model yet.'],
}
fs.writeFileSync(path.join(OUT,'manifest.json'),JSON.stringify(manifest,null,1))

// ---- summary table ----
section('Chunk budget table (real chunks d 0-1,100 m + tower chunk 14)')
console.log('chunk  d-range      LOD0 tris  LOD1 tris  LOD2 tris  draws L0/L1/L2  records')
for(const c of realChunks){
  console.log(`  ${String(c.i).padStart(2)}  ${String(c.start).padStart(4)}-${String(c.end).padEnd(4)}  ${String(c.tris.lod0).padStart(8)}  ${String(c.tris.lod1).padStart(8)}  ${String(c.tris.lod2).padStart(8)}   ${c.draws.lod0}/${c.draws.lod1}/${c.draws.lod2}          ${c.records}`)
}
console.log('\nfile sizes:')
for(const f of ['london-kit.bin','london-chunks.bin','london-skyline.bin','manifest.json'])console.log(`  ${f.padEnd(20)} ${(fs.statSync(path.join(OUT,f)).size/1024|0)} kB`)
console.log(`  textures/            ${(Object.values(TEX).reduce((s,t)=>s+t.buf.length,0)/1024|0)} kB`)

// ---- publish to the game public folder ----
if(PUBLISH){
  section('Publish')
  fs.mkdirSync(path.join(PUB,'textures'),{recursive:true})
  for(const f of ['manifest.json','london-kit.bin','london-chunks.bin','london-skyline.bin'])fs.copyFileSync(path.join(OUT,f),path.join(PUB,f))
  for(const t of Object.values(TEX))fs.copyFileSync(path.join(OUT,'textures',t.file),path.join(PUB,'textures',t.file))
  console.log('  copied '+OUT+' -> '+PUB)
}

section('Result')
const failed=RESULT.errors
console.log(failed.length?`FAILED: ${failed.length} assert(s):\n  ${failed.join('\n  ')}`:`ALL ${RESULT.checks.length} ASSERTS PASS`)
if(failed.length)process.exitCode=1
