// London landmark v2 runtime importer (game lane).
// Source (read-only): E:/PROJECT_OVERDRIVE_WEB/assets/london/v006/ready/landmarks
//   elizabeth_tower_lod{0,1,2}_v2.glb  (6,194 / 1,452 / 598 tris)
//   tower_bridge_lod{0,1,2}_v2.glb     (9,184 / 1,492 / 567 tris)
//   atlas/*_v2.png                      (1024^2 albedo/normal/ORM; Elizabeth
//                                        Tower also has the dial emissive mask)
// Output (public/london/v006):
//   landmarks.json                      runtime metadata (placement, atlas, LODs)
//   elizabeth_tower_lod{0,1,2}.bin      deck/tower local geometry, world metres
//   tower_bridge_lod{0,1,2}.bin         after the import compression
//   atlas/*.png                         the 7 v2 atlas pages (six copied unchanged;
//                                       the Tower Bridge albedo copy gets the v015
//                                       one-step blue desaturation for the chains)
//
// Tower Bridge import step (the v2 GLBs and the track doc are NOT edited):
// the mesh is rotated so the deck axis is +Z and then compressed on Z to
// 244 m from the measured 320.74 m LOD0 length (scale Z = 244 / 320.74 =
// 0.7607); X and Y are unchanged. The manifest calls the rotation -22.52 deg
// about Y; in three.js' R_y formula the rotation that aligns u = (0.3830,
// -0.9238) with the Z axis is +22.52 deg (x' = c*x + s*z, z' = -s*x + c*z).
// Normals and tangents are transformed with the same rotation and non-uniform
// Z compression (normals by the inverse transpose, tangents by the forward
// linear map, both renormalised).
//
// Binary layout per LOD (little-endian, 4-byte aligned sections):
//   Float32 position[verts*3], normal[verts*3], uv[verts*2],
//   tangent[verts*4] (xyz + handedness w), Uint16 index[tris*3]
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import zlib from 'node:zlib'
import {fileURLToPath} from 'node:url'

const HERE=path.dirname(fileURLToPath(import.meta.url))
const GAME=path.resolve(HERE,'../..')
const ASSETS=path.resolve(GAME,'../assets/london/v006/ready/landmarks')
const PUB=path.join(GAME,'public/london/v006')
const ATLAS_OUT=path.join(PUB,'atlas')

const LANDMARKS=['elizabeth_tower','tower_bridge']
const LODS=[0,1,2]
const TB_ROT_Y=22.52*Math.PI/180
const TB_TARGET_LENGTH=244
const MAX_VERTS=65536

const manifestPath=path.join(ASSETS,'landmarks_manifest_v2.json')
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'))

// ------------------------------------------------------------------ GLB reader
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
  return {json,bin,bytes:buf.length,sha256:crypto.createHash('sha256').update(buf).digest('hex')}
}

const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
const NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
function readAccessor(json,bin,index){
  const a=json.accessors[index],bv=json.bufferViews[a.bufferView]
  const T=CT[a.componentType],n=NC[a.type]
  if(!T||!n)throw new Error('unsupported accessor '+index)
  const start=(bv.byteOffset||0)+(a.byteOffset||0)
  const stride=bv.byteStride||0
  const elem=n*T.BYTES_PER_ELEMENT
  const out=new T(a.count*n)
  if(stride&&stride!==elem){
    for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){
      const o=start+k*stride+c*T.BYTES_PER_ELEMENT
      out[k*n+c]=new T(bin.buffer,bin.byteOffset+o,1)[0]
    }
  }else{
    const src=new T(bin.buffer,bin.byteOffset+start,a.count*n)
    out.set(src)
  }
  return out
}

function bounds(pos){
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
  for(let i=0;i<pos.length;i+=3)for(let k=0;k<3;k++){
    const v=pos[i+k]
    if(v<min[k])min[k]=v
    if(v>max[k])max[k]=v
  }
  return {min,max}
}

const r4=x=>Math.round(x*10000)/10000
const align4=n=>(n+3)&~3

// Rotate a vector about Y using the three.js R_y convention, then scale Z.
function rotY(x,z,c,s){return [c*x+s*z,-s*x+c*z]}

// -------------------------------------------------------------- Tower Bridge
// Rotate once to measure the deck-aligned length, then set the exact Z scale
// from the LOD0 span so all three LODs share the same compression.
let tbScaleZ=null
{
  const L0=manifest.landmarks.tower_bridge.lods.lod0
  const {json,bin}=readGLB(path.join(ASSETS,L0.file))
  const prim=json.meshes[0].primitives[0]
  const pos=readAccessor(json,bin,prim.attributes.POSITION)
  const c=Math.cos(TB_ROT_Y),s=Math.sin(TB_ROT_Y)
  let zmin=Infinity,zmax=-Infinity
  for(let i=0;i<pos.length;i+=3){
    const z=rotY(pos[i],pos[i+2],c,s)[1]
    if(z<zmin)zmin=z
    if(z>zmax)zmax=z
  }
  const span=zmax-zmin
  tbScaleZ=TB_TARGET_LENGTH/span
  if(Math.abs(span-320.74)>.05)throw new Error('Tower Bridge deck-aligned span unexpected: '+span)
  console.log('Tower Bridge: deck-aligned LOD0 span',span.toFixed(4),'m -> scaleZ',tbScaleZ.toFixed(6))
}

function transformBridge(pos,nrm,tan){
  const c=Math.cos(TB_ROT_Y),s=Math.sin(TB_ROT_Y),sz=tbScaleZ
  for(let i=0;i<pos.length;i+=3){
    const [rx,rz]=rotY(pos[i],pos[i+2],c,s)
    pos[i]=rx;pos[i+2]=rz*sz
  }
  for(let i=0;i<nrm.length;i+=3){
    // normal = normalize(S^-1 * R * n)
    const [rx,rz]=rotY(nrm[i],nrm[i+2],c,s)
    const nx=rx,ny=nrm[i+1],nz=rz/sz
    const l=Math.hypot(nx,ny,nz)||1
    nrm[i]=nx/l;nrm[i+1]=ny/l;nrm[i+2]=nz/l
  }
  for(let i=0;i<tan.length;i+=4){
    // tangent = normalize(S * R * t), handedness w unchanged
    const [rx,rz]=rotY(tan[i],tan[i+2],c,s)
    const tx=rx,ty=tan[i+1],tz=rz*sz
    const l=Math.hypot(tx,ty,tz)||1
    tan[i]=tx/l;tan[i+1]=ty/l;tan[i+2]=tz/l
  }
}

// ------------------------------------------------------- atlas blue tone pass
// Tower Bridge chains are part of the single v2 mesh/material; slimming the
// geometry needs a new mesh pass, so only the copied albedo page gets a cheap
// one-step desaturation of its blue-dominant pixels (chains + blue trim).
// Minimal PNG reader/writer (8-bit RGB/RGBA, non-interlaced) so the importer
// stays Node-only. The source atlas in assets/ is never edited.
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})()
function crc32(buf){let c=0xFFFFFFFF;for(let i=0;i<buf.length;i++)c=CRC[(c^buf[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function pngChunk(type,data){
  const out=Buffer.alloc(12+data.length)
  out.writeUInt32BE(data.length,0);out.write(type,4,'ascii');data.copy(out,8)
  out.writeUInt32BE(crc32(out.subarray(4,8+data.length)),8+data.length)
  return out
}
function decodePng(buf){
  if(buf.readUInt32BE(0)!==0x89504E47)throw new Error('not a PNG atlas')
  let off=8,w=0,h=0,depth=0,ctype=0,interlace=0;const idat=[]
  while(off<buf.length){
    const len=buf.readUInt32BE(off),type=buf.toString('ascii',off+4,off+8),data=buf.subarray(off+8,off+8+len)
    if(type==='IHDR'){w=data.readUInt32BE(0);h=data.readUInt32BE(4);depth=data[8];ctype=data[9];interlace=data[12]}
    else if(type==='IDAT')idat.push(data)
    else if(type==='IEND')break
    off+=12+len
  }
  if(depth!==8||interlace!==0||(ctype!==2&&ctype!==6))throw new Error('PNG atlas format not supported: depth '+depth+' type '+ctype+' interlace '+interlace)
  const bpp=ctype===6?4:3,stride=w*bpp,raw=zlib.inflateSync(Buffer.concat(idat)),out=Buffer.alloc(w*h*4)
  let prev=Buffer.alloc(stride),line=Buffer.alloc(stride),pos=0
  for(let y=0;y<h;y++){
    const f=raw[pos++]
    for(let x=0;x<stride;x++){
      const a=x>=bpp?line[x-bpp]:0,b=y>0?prev[x]:0,c=x>=bpp&&y>0?prev[x-bpp]:0
      let v=raw[pos+x]
      if(f===1)v+=a
      else if(f===2)v+=b
      else if(f===3)v+=(a+b)>>1
      else if(f===4){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);v+=pa<=pb&&pa<=pc?a:pb<=pc?b:c}
      line[x]=v&255
      const px=((y*w+(x/bpp|0))*4)+(x%bpp)
      out[px]=line[x]
      if(bpp===3){if(x%3===2)out[px+1]=255}
    }
    prev=Buffer.from(line);pos+=stride
  }
  return {w,h,ctype,px:out}
}
function encodePng(w,h,px,ctype=2){
  const bpp=ctype===6?4:3,stride=w*bpp+1,raw=Buffer.alloc(stride*h)
  for(let y=0;y<h;y++){
    raw[y*stride]=0
    for(let x=0;x<w;x++)for(let k=0;k<bpp;k++)raw[y*stride+1+x*bpp+k]=px[(y*w+x)*4+k]
  }
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=ctype;ihdr[10]=0;ihdr[11]=0;ihdr[12]=0
  return Buffer.concat([Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A]),pngChunk('IHDR',ihdr),pngChunk('IDAT',zlib.deflateSync(raw,{level:9})),pngChunk('IEND',Buffer.alloc(0))])
}
export function desaturateBluePixels(px,amount=.28){
  let n=0
  for(let i=0;i<px.length;i+=4){
    const r=px[i],g=px[i+1],b=px[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b)
    if(b>=g&&b>r&&b-r>=18&&mx-mn>=24){
      const l=0.2126*r+0.7152*g+0.0722*b
      px[i]=Math.round(r+(l-r)*amount);px[i+1]=Math.round(g+(l-g)*amount);px[i+2]=Math.round(b+(l-b)*amount)
      n++
    }
  }
  return n
}
function toneBridgeAlbedo(file){
  const img=decodePng(fs.readFileSync(file))
  const pixels=desaturateBluePixels(img.px,.28)
  fs.writeFileSync(file,encodePng(img.w,img.h,img.px,2))
  console.log('Tower Bridge albedo blue tone: saturation -28% on',pixels,'blue-dominant pixels (of',img.w*img.h+')')
  return {file:'atlas/tower_bridge_albedo_1024_v2.png',bluePixels:pixels,saturationScale:0.72,valueScale:1.0,
    note:'blue-dominant pixels (chains and blue trim) desaturated one step in the copied atlas only; chain geometry unchanged; source atlas and v2 GLBs untouched'}
}

// -------------------------------------------------------------- atlas copies
fs.mkdirSync(ATLAS_OUT,{recursive:true})
const copied=new Set()
function copyAtlas(rel){
  const dst=path.join(PUB,rel)
  if(copied.has(rel))return dst
  const src=path.join(ASSETS,rel)
  if(!fs.existsSync(src))throw new Error('missing atlas '+src)
  fs.mkdirSync(path.dirname(dst),{recursive:true})
  fs.copyFileSync(src,dst)
  copied.add(rel)
  return dst
}

// ------------------------------------------------------------------- runtime
const runtime={
  schema:'overdrive.london.landmarks_runtime.v1',
  source:'assets/london/v006/ready/landmarks (landmarks_manifest_v2.json)',
  date:'2026-12-22',
  conventions:{
    units:'metres',up:'+Y',pivot:'footprint centre x/z, min y = 0, identical for all LODs',
    uv:'glTF top-left atlas UVs; load atlas PNGs with flipY = false',
    lighting:'albedo sRGB, normal linear (OpenGL +Y), ORM linear (R AO, G roughness, B metal)',
    placement:'roadPoint(d, l) x/z; y = altitude(d) + baseYOffset; rotation.y = -heading(d)',
  },
  import:{
    tower_bridge:{
      rotateYDeg:Number((TB_ROT_Y*180/Math.PI).toFixed(4)),
      manifestRotateYDeg:-22.52,
      scaleZ:Number(tbScaleZ.toFixed(7)),
      targetLengthM:TB_TARGET_LENGTH,
      note:'deck axis rotated to Z (three.js +22.52 deg; manifest wording -22.52 deg) then Z compressed to 244 m; X and Y unchanged; GLBs and track doc untouched',
    },
    emissive:{
      strength:1.8,
      dayValue:0,
      rule:'emissiveIntensity = 1.8 * smoothstep(0.5, 0.9, dusk): 0 in daylight, 1.8 at full night (previewed value)',
    },
  },
  landmarks:{},
}

for(const key of LANDMARKS){
  const src=manifest.landmarks[key]
  const rec={}
  const order=['lod0','lod1','lod2']
  const lods=[]
  let baseBounds=null
  for(const k of LODS){
    const entry=src.lods[order[k]]
    const file=path.join(ASSETS,entry.file)
    const {json,bin,bytes,sha256}=readGLB(file)
    if((json.nodes||[]).length!==1||json.nodes[0].mesh!==0)throw new Error(key+' LOD'+k+': expected one mesh node')
    if((json.meshes||[]).length!==1||json.meshes[0].primitives.length!==1)throw new Error(key+' LOD'+k+': expected one primitive')
    const prim=json.meshes[0].primitives[0]
    if(json.materials.length!==1)throw new Error(key+' LOD'+k+': expected one material')
    const matName=json.materials[0].name
    if(matName!==entry.materialName)throw new Error(key+' LOD'+k+': material '+matName+' != '+entry.materialName)
    for(const name of ['POSITION','NORMAL','TEXCOORD_0','TANGENT'])if(prim.attributes[name]===undefined)throw new Error(key+' LOD'+k+': missing '+name)
    const pos=readAccessor(json,bin,prim.attributes.POSITION)
    const nrm=readAccessor(json,bin,prim.attributes.NORMAL)
    const uv=readAccessor(json,bin,prim.attributes.TEXCOORD_0)
    const tan=readAccessor(json,bin,prim.attributes.TANGENT)
    const idxRaw=readAccessor(json,bin,prim.indices)
    const verts=pos.length/3
    const tris=idxRaw.length/3
    if(verts*3!==nrm.length||verts*2!==uv.length||verts*4!==tan.length)throw new Error(key+' LOD'+k+': attribute counts differ')
    if(tris!==entry.tris||verts!==entry.verts)throw new Error(key+' LOD'+k+': counts '+tris+'/'+verts+' != manifest '+entry.tris+'/'+entry.verts)
    if(tris*3!==idxRaw.length)throw new Error(key+' LOD'+k+': index count not triangle multiple')
    if(verts>=MAX_VERTS)throw new Error(key+' LOD'+k+': too many verts for Uint16 index')
    if(key==='tower_bridge')transformBridge(pos,nrm,tan)
    // validate normals/tangents finite and unit length (a few unused source
    // vertices in Tower Bridge carry a zero tangent; keep them and let the
    // shader build a fallback bitangent there)
    let zeroTan=0
    for(let i=0;i<nrm.length;i+=3){const l=Math.hypot(nrm[i],nrm[i+1],nrm[i+2]);if(!Number.isFinite(l)||l<1e-6||Math.abs(l-1)>.005)throw new Error(key+' LOD'+k+': bad normal length '+l)}
    for(let i=0;i<tan.length;i+=4){
      const l=Math.hypot(tan[i],tan[i+1],tan[i+2])
      if(l<1e-6){zeroTan++;continue}
      if(!Number.isFinite(l)||Math.abs(l-1)>.005)throw new Error(key+' LOD'+k+': bad tangent length '+l)
    }
    if(zeroTan)console.log(key,'LOD'+k,'zero-length source tangents:',zeroTan)
    const idx=new Uint16Array(idxRaw.length)
    for(let i=0;i<idxRaw.length;i++){
      if(idxRaw[i]>=verts)throw new Error(key+' LOD'+k+': index out of range')
      idx[i]=idxRaw[i]
    }
    const b=bounds(pos)
    if(k===0)baseBounds=b
    // binary sections (4-byte aligned)
    const posOff=0
    const nrmOff=align4(posOff+pos.byteLength)
    const uvOff=align4(nrmOff+nrm.byteLength)
    const tanOff=align4(uvOff+uv.byteLength)
    const idxOff=align4(tanOff+tan.byteLength)
    const total=align4(idxOff+idx.byteLength)
    const buf=new ArrayBuffer(total)
    new Float32Array(buf,posOff,pos.length).set(pos)
    new Float32Array(buf,nrmOff,nrm.length).set(nrm)
    new Float32Array(buf,uvOff,uv.length).set(uv)
    new Float32Array(buf,tanOff,tan.length).set(tan)
    new Uint16Array(buf,idxOff,idx.length).set(idx)
    const outName=`${key}_lod${k}.bin`
    fs.writeFileSync(path.join(PUB,outName),Buffer.from(buf))
    lods.push({
      lod:k,file:outName,tris,verts,
      bounds:{min:b.min.map(r4),max:b.max.map(r4)},
      layout:{pos:posOff,nrm:nrmOff,uv:uvOff,tan:tanOff,idx:idxOff,bytes:total},
      source:{glb:entry.file,bytes,sha256},
    })
    console.log(key,'LOD'+k,'tris',tris,'verts',verts,'bounds',b.min.map(r4),b.max.map(r4),'bin',total)
  }
  // sanity on the compressed bridge dimensions
  if(key==='tower_bridge'){
    const b0=lods[0].bounds
    const sx=b0.max[0]-b0.min[0],sy=b0.max[1]-b0.min[1],sz=b0.max[2]-b0.min[2]
    if(Math.abs(sz-TB_TARGET_LENGTH)>.02)throw new Error('Tower Bridge compressed length '+sz)
    if(Math.abs(sy-69)>.05)throw new Error('Tower Bridge height '+sy)
    if(sz>244.02||sx<57.5||sx>58.5)throw new Error('Tower Bridge compressed bounds off: '+sx+' x '+sy+' x '+sz)
  }else{
    const b0=lods[0].bounds
    const sx=b0.max[0]-b0.min[0],sy=b0.max[1]-b0.min[1],sz=b0.max[2]-b0.min[2]
    if(Math.abs(sx-16.578)>.002||Math.abs(sy-96.5)>.002||Math.abs(sz-16.578)>.002)throw new Error('Elizabeth Tower bounds off: '+sx+' x '+sy+' x '+sz)
  }
  // atlas pages
  const atlas={}
  let atlasTone=null
  for(const map of ['albedo','normal','orm','emissive']){
    const a=src.atlas[map]
    if(!a)continue
    const dst=copyAtlas(a.file)
    if(key==='tower_bridge'&&map==='albedo')atlasTone=toneBridgeAlbedo(dst)
    atlas[map]={file:a.file,colorSpace:a.colorSpace,px:a.px}
  }
  if(atlasTone)runtime.import.tower_bridge.atlasTone=atlasTone
  if(key==='elizabeth_tower'&&!atlas.emissive)throw new Error('Elizabeth Tower emissive atlas missing')
  if(key==='tower_bridge'&&atlas.emissive)throw new Error('Tower Bridge should not have an emissive atlas')
  const placement=key==='elizabeth_tower'?{
    d:1140,l:19.8,baseYOffset:0,anchorChunk:14,d0:1131.71,d1:1148.29,
    replaces:'elizabeth-tower',replacesChunk:14,replacesAsset:'elizabeth_tower',
    note:src.placementNote.summary,
  }:{
    // Manifest base rule is road altitude - 12.0, but the measured deck top
    // is 13.6 m above the pivot base: at -12 the deck plane sits 1.4-1.7 m
    // ABOVE the fixed road and swallows the car. The bridge is a visual set
    // piece, not a road surface (Aryan decision), so lower the pivot by 2.25 m
    // to road altitude - 14.25: deck top then stays 0.1-0.9 m BELOW the road
    // over the whole 244 m span and the playable road stays clear.
    d:1594,l:0,baseYOffset:-14.25,anchorChunk:19,d0:1472,d1:1716,
    note:src.placementNote.summary,
    baseYNote:'Import override of the manifest -12.0 m: measured deck top is 13.6 m above the pivot. At -14.25 the deck top stays 0.1-0.9 m below the playable road over the 244 m span, so the car is not swallowed; pivot base = 7.56 m at d 1594.',
  }
  runtime.landmarks[key]={
    id:key,name:src.title,assetId:key==='elizabeth_tower'?'elizabeth-tower':'tower-bridge',
    material:src.lods.lod0.materialName,
    placement,
    atlas,
    emissive:src.lods.lod0.emissive?.hasEmissiveTexture?{strength:src.lods.lod0.emissive.emissiveStrength}:null,
    lods,
  }
}

fs.writeFileSync(path.join(PUB,'landmarks.json'),JSON.stringify(runtime,null,1))
console.log('wrote public/london/v006/landmarks.json and 6 LOD binaries; atlases copied:',copied.size)
