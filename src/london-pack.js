// London real-asset pack (LDN1) runtime side. The pack is built offline by
// tools/strada/import-london-kit.mjs from the slice GLBs (v001-v003); see
// docs/pipeline/LONDON_IMPORT.md. This module only decodes the LDN1 binary
// and holds the active pack. city.js reads it: when a chunk has real packet
// geometry, the grey-box generator (chunkBlocks) is skipped for that chunk.
//
// LDN1 layout (little endian, all offsets absolute byte offsets):
//   header 48 B: 'LDN1', u16 version, u16 headerBytes, u32 meshCount,
//     u32 chunkCount, u32 stringCount, u32 dirOffset, u32 stringOffset,
//     u32 dataOffset, u32 totalBytes, u32 flags, u32 r0, u32 r1
//   directory: meshCount x 104 B: u32 nameOff, u16 nameLen, u16 owner,
//     u8 family, u8 lod, u8 flags, u8 toneId, u32 indexCount, u32 vertexCount,
//     u32 indexOff, u32 posOff, u32 nrmOff, u32 uvOff, u32 toneOff,
//     u32 infoOff, f32 min[3], f32 max[3], f32 center[3], f32 radius,
//     f32 posScale, pad
//   strings: [u16 len][bytes] x stringCount
//   data: per mesh index u32[], position i16[3] (min + q * posScale),
//     normal i8[3] (x127), uv u16[2] (/65535), tone u8[3], info u8[4]
//     (family, toneId, flags, lod)
// Family ids: 0 masonry, 1 trim, 2 glass, 3 glow.
import * as T from 'three'
export const LDN_MAGIC='LDN1'
export const LDN_FAMILIES=['masonry','trim','glass','glow']
export const LDN_FLAG_EMISSIVE=1
export const LDN_FLAG_HERO=2
export const LDN_DIR=104

export function decodeLDN1(input){
  const b=input instanceof Uint8Array?input:new Uint8Array(input)
  const dv=new DataView(b.buffer,b.byteOffset,b.byteLength)
  const magic=String.fromCharCode(b[0],b[1],b[2],b[3])
  if(magic!==LDN_MAGIC)throw new Error('not an LDN1 packet: '+magic)
  const version=dv.getUint16(4,true),headerBytes=dv.getUint16(6,true)
  if(version!==1)throw new Error('unsupported LDN1 version '+version)
  const meshCount=dv.getUint32(8,true),chunkCount=dv.getUint32(12,true)
  const dirOffset=dv.getUint32(20,true),totalBytes=dv.getUint32(32,true)
  if(totalBytes!==b.byteLength)throw new Error(`LDN1 size ${b.byteLength} != header ${totalBytes}`)
  const meshes=[]
  for(let i=0;i<meshCount;i++){
    const o=dirOffset+i*LDN_DIR
    const nameOff=dv.getUint32(o,true),nameLen=dv.getUint16(o+4,true)
    const name=new TextDecoder().decode(b.subarray(nameOff,nameOff+nameLen))
    const indexCount=dv.getUint32(o+12,true),vertexCount=dv.getUint32(o+16,true)
    const indexOff=dv.getUint32(o+20,true),posOff=dv.getUint32(o+24,true)
    const nrmOff=dv.getUint32(o+28,true),uvOff=dv.getUint32(o+32,true)
    const toneOff=dv.getUint32(o+36,true)
    const f32=(off,n)=>new Float32Array(b.buffer,b.byteOffset+off,n)
    const min=Array.from(f32(o+44,3)),posScale=dv.getFloat32(o+84,true)
    const q=new Int16Array(b.buffer,b.byteOffset+posOff,vertexCount*3)
    const positions=new Float32Array(vertexCount*3)
    for(let k=0;k<vertexCount;k++)for(let c=0;c<3;c++)positions[k*3+c]=min[c]+q[k*3+c]*posScale
    const uvq=new Uint16Array(b.buffer,b.byteOffset+uvOff,vertexCount*2)
    const uvs=new Float32Array(vertexCount*2)
    for(let k=0;k<uvq.length;k++)uvs[k]=uvq[k]/65535
    meshes.push({
      name,
      owner:dv.getUint16(o+6,true),
      family:LDN_FAMILIES[dv.getUint8(o+8)]??'masonry',
      familyId:dv.getUint8(o+8),
      lod:dv.getUint8(o+9),
      flags:dv.getUint8(o+10),
      toneId:dv.getUint8(o+11),
      indexCount,vertexCount,
      tris:indexCount/3,
      indices:new Uint32Array(b.buffer,b.byteOffset+indexOff,indexCount),
      positions,
      normals:new Int8Array(b.buffer,b.byteOffset+nrmOff,vertexCount*3),
      uvs,
      tones:new Uint8Array(b.buffer,b.byteOffset+toneOff,vertexCount*3),
      min,max:Array.from(f32(o+56,3)),
      center:Array.from(f32(o+68,3)),radius:f32(o+80,1)[0],posScale,
    })
  }
  return {version,chunkCount,meshes}
}

// ---- Active pack (set once when London loads with real assets) ----
let active=null
export function setActivePack(pack){
  active=pack||null
  return active
}
export function activePack(){return active}
// Real packet for chunk i: {lod: {family: [meshes]}} or null.
export function packChunk(i){
  if(!active||!active.chunks)return null
  const lod=active.chunks[i]
  return lod&&lod.some(g=>g&&g.length)?lod:null
}
export function packSkyline(){
  return active&&active.skyline&&active.skyline.length?active.skyline:null
}
// Real block records for chunk i (manifest placement list) or null.
export function packBlocks(i){
  if(!active||!active.manifest)return null
  const list=active.manifest.chunkTable?.[i]?.blocks
  return list&&list.length?list:null
}
// Parse a whole pack folder: manifest already fetched, binaries as ArrayBuffers.
export function buildPack(manifest,{kit,chunks,skyline,textures}={}){
  const byChunk=[]
  if(chunks){
    for(const m of chunks.meshes){
      const i=m.owner
      byChunk[i]??=[[],[],[]]
      byChunk[i][m.lod]??=[]
      const g=byChunk[i][m.lod]
      let fam=g.find(f=>f.family===m.family)
      if(!fam){fam={family:m.family,meshes:[]};g.push(fam)}
      fam.meshes.push(m)
    }
  }
  return {
    manifest,
    kit:kit||null,
    chunks:byChunk,
    skyline:skyline?skyline.meshes:null,
    textures:textures||null,
  }
}

// Fetch the published pack folder (manifest.json + the three LDN1 packets).
export async function loadLondonPack(base){
  const get=async f=>{
    const r=await fetch(base+f)
    if(!r.ok)throw new Error('London pack '+f+' HTTP '+r.status)
    return r
  }
  const manifest=await (await get('manifest.json')).json()
  const bins=await Promise.all(['london-kit.bin','london-chunks.bin','london-skyline.bin'].map(async f=>decodeLDN1(new Uint8Array(await (await get(f)).arrayBuffer()))))
  const loader=new T.TextureLoader()
  const textures={}
  for(const key of ['masonry_atlas','data_atlas','trim_atlas']){
    const entry=manifest.textures?.[key]
    if(!entry)throw new Error('London pack missing texture '+key)
    const texture=await loader.loadAsync(new URL(entry.file,base).href)
    texture.name='London '+key
    texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
    texture.minFilter=T.LinearMipmapLinearFilter
    texture.magFilter=T.LinearFilter
    texture.generateMipmaps=true
    texture.anisotropy=4
    texture.colorSpace=key==='data_atlas'?T.NoColorSpace:T.SRGBColorSpace
    texture.needsUpdate=true
    textures[key]=texture
  }
  // Half Light hero maps (existing pack textures): source GLB UVs are glTF
  // top-left, so keep flipY off; colour is sRGB, normal and roughness raw.
  for(const key of ['half_light_color','half_light_normal','half_light_rough']){
    const entry=manifest.textures?.[key]
    if(!entry){console.warn('London pack missing texture '+key);continue}
    const texture=await loader.loadAsync(new URL(entry.file,base).href)
    texture.name='London '+key
    texture.flipY=false
    texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
    texture.minFilter=T.LinearMipmapLinearFilter
    texture.magFilter=T.LinearFilter
    texture.generateMipmaps=true
    texture.anisotropy=4
    texture.colorSpace=key==='half_light_color'?T.SRGBColorSpace:T.NoColorSpace
    texture.needsUpdate=true
    textures[key]=texture
  }
  return setActivePack(buildPack(manifest,{kit:bins[0],chunks:bins[1],skyline:bins[2],textures}))
}
