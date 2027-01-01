// London landmark v2 runtime (assets/london/v006/ready/landmarks, imported by
// tools/strada/import-london-v006-landmarks.mjs into public/london/v006).
// Elizabeth Tower (Big Ben) at d 1,140, l +19.8 and Tower Bridge (compressed
// to 244 m on Z at import) at d 1,594, l 0. One material and one atlas set per
// landmark, three LODs per landmark drawn with the city's LOD band rule
// (LOD0 < 120 m, LOD1 120-350 m, LOD2 350-900 m; mirror = LOD1, probe = LOD2,
// shadow = LOD0). The Elizabeth Tower clock dial uses the v2 emissive mask:
// emissiveIntensity = 1.8 * smoothstep(0.5, 0.9, dusk) -> 0 by day, 1.8 at
// full night. No map, track doc, GLB or existing city shader is edited here;
// city.js only gets the load hook, the placeholder swap hook and the visible()
// call (see bottom of file for the wiring summary).
import * as T from 'three'
import {common} from './light.js'
import {lampCode} from './london-surface.js'
import {heading,roadPoint,altitude,chunkDelta} from './route.js'
import {activePack} from './london-pack.js'

let active=null
export function activeLandmarks(){return active}
export function setActiveLandmarks(pack){active=pack||null;return active}

// ---------------------------------------------------------------- textures
function solid(r,g,b){
  const t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1,T.RGBAFormat)
  t.colorSpace=T.NoColorSpace
  t.needsUpdate=true
  return t
}
const BLACK=solid(0,0,0), FLAT_NORMAL=solid(128,128,255), DEFAULT_ORM=solid(255,255,0)

async function atlasTexture(loader,url,name,colorSpace){
  // Decode atlas PNGs as ImageBitmaps (same path GLTFLoader uses): row order is
  // kept (imageOrientation none) so the glTF top-left UVs stay unflipped, and
  // the browser can release the decode buffer once it is on the GPU. Falls
  // back to TextureLoader where createImageBitmap is unavailable.
  let tex
  if(typeof createImageBitmap==='function'&&typeof fetch==='function'){
    const res=await fetch(url)
    if(!res.ok)throw new Error('London landmark atlas HTTP '+res.status+' '+url)
    const blob=await res.blob()
    const bitmap=await createImageBitmap(blob,{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'})
    tex=new T.Texture(bitmap)
  }else{
    tex=await loader.loadAsync(url)
  }
  tex.name=name
  // glTF atlas UVs are top-left; do not flip or the unique islands mirror.
  tex.flipY=false
  tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.colorSpace=colorSpace
  tex.needsUpdate=true
  return tex
}

// Fetch landmarks.json, the 7 v2 atlas pages and the 6 LOD binaries.
export async function loadLondonLandmarks(base){
  const metaUrl=new URL('landmarks.json',base)
  const res=await fetch(metaUrl)
  if(!res.ok)throw new Error('London landmarks HTTP '+res.status)
  const manifest=await res.json()
  if(manifest?.schema!=='overdrive.london.landmarks_runtime.v1')throw new Error('London landmarks schema '+manifest?.schema)
  const loader=new T.TextureLoader()
  const textures={},buffers={}
  await Promise.all(Object.entries(manifest.landmarks).map(async ([id,rec])=>{
    const maps={}
    await Promise.all(Object.entries(rec.atlas||{}).map(async ([map,a])=>{
      const cs=String(a.colorSpace||'').startsWith('sRGB')?T.SRGBColorSpace:T.NoColorSpace
      maps[map]=await atlasTexture(loader,new URL(a.file,metaUrl).href,'London landmark '+id+' '+map,cs)
    }))
    textures[id]=maps
    buffers[id]=await Promise.all(rec.lods.map(async L=>{
      const r=await fetch(new URL(L.file,metaUrl).href)
      if(!r.ok)throw new Error('London landmark '+L.file+' HTTP '+r.status)
      return r.arrayBuffer()
    }))
  }))
  return setActiveLandmarks({manifest,textures,buffers,base:String(base)})
}

// ---------------------------------------------------------------- material
// Night value for the emissive dial. Mirrors the GLSL below exactly.
export function landmarkEmissiveIntensity(dusk){
  const t=Math.min(1,Math.max(0,(Number(dusk)-.5)/.4))
  return 1.8*t*t*(3-2*t)
}

const landmarkVertex=`
invariant gl_Position;
attribute vec4 tangent;
varying vec3 P,N,T,B;
varying vec2 vUv;
void main(){
  vUv=uv;
  vec4 wp=modelMatrix*vec4(position,1.);
  P=wp.xyz;
  mat3 m=mat3(modelMatrix);
  N=safeNorm(m*normal);
  vec3 t=m*tangent.xyz;
  vec3 tt=t-N*dot(N,t);
  float tl=dot(tt,tt);
  // A few unused source vertices on Tower Bridge carry a zero tangent.
  T=tl>1.e-10?tt*inversesqrt(tl):safeNorm(cross(N,abs(N.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
  B=cross(N,T)*(tangent.w<0.?-1.:1.);
  vec3 eyeRelative=mat3(viewMatrix)*(P-cameraPosition);
  gl_Position=projectionMatrix*vec4(eyeRelative,1.);
}`

const landmarkDecl=`
uniform sampler2D landmarkAlbedo,landmarkNormal,landmarkORM,landmarkEmissive;
uniform float landmarkHasEmissive,landmarkEmissiveStrength,landmarkNightLift,lampsOn,damp,londonMode;
varying vec3 P,N,T,B;
varying vec2 vUv;
`
const landmarkFragment=`
void main(){
  vec3 gn=safeNorm(N);
  vec3 view=normalize(eyePos-P);
  vec3 nTS=texture2D(landmarkNormal,vUv).xyz*2.-1.;
  vec3 wn=safeNorm(normalize(T)*nTS.x+normalize(B)*nTS.y+gn*nTS.z);
  if(dot(wn,view)<0.)wn=-wn;
  vec3 albedo=texture2D(landmarkAlbedo,vUv).rgb;
  vec3 orm=texture2D(landmarkORM,vUv).rgb;
  float ao=clamp(orm.r,0.,1.),rough=clamp(orm.g,.04,1.),metal=clamp(orm.b,0.,1.);
  float gloss=1.-rough;
  vec3 local=pools(wn);
  float sh=surfaceLight(P,wn);
  float nl=max(0.,dot(wn,sun));
  vec3 lit=ambientLight(wn,P)*(.42+.58*ao)+(nl+.10)*sh*keyLight*ao;
  vec3 c=albedo*(1.-.72*metal)*lit;
  c+=local*mix(.62,.94,metal)*ao;
  vec3 f0=mix(vec3(.04),albedo,metal);
  float sp=pow(max(0.,dot(normalize(view+sun),wn)),mix(20.,180.,gloss));
  c+=f0*(sh*sp*keyLight*1.5+bounce*sp*.16)*gloss;
  c=mix(c,c*(1.-.12*damp)+bounce*.025*damp,.25);
  if(landmarkHasEmissive>.5){
    // 0 in daylight (dusk <= .5), 1.8 at full night (dusk >= .9), as previewed.
    float night=smoothstep(.5,.9,dusk);
    vec3 em=texture2D(landmarkEmissive,vUv).rgb;
    vec3 glow=em*landmarkEmissiveStrength*night;
    // Soft shoulder keeps the 1.8 dial warm instead of clipping to cream-white
    // at close range (glow/(1+.85*glow): 0.71 at em 1 instead of 1.8).
    c+=glow/(1.+.85*glow);
  }
  // Small cool night fill lifts the lower shaft off black; zero by day.
  c+=albedo*vec3(.085,.092,.115)*landmarkNightLift*smoothstep(.5,.9,dusk);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

export function landmarkMaterial(u,tex={},opts={}){
  const m=new T.ShaderMaterial({
    vertexShader:common+landmarkVertex,
    fragmentShader:common+landmarkDecl+lampCode+landmarkFragment,
    uniforms:{
      ...u,
      londonMode:u.londonMode??{value:0},
      lampShadowAtlas:u.lampShadowAtlas,
      lampShadowVP:u.lampShadowVP,
      lampPositionRadius:u.lampPositionRadius,
      lampColourPower:u.lampColourPower,
      landmarkAlbedo:{value:tex.albedo||BLACK},
      landmarkNormal:{value:tex.normal||FLAT_NORMAL},
      landmarkORM:{value:tex.orm||DEFAULT_ORM},
      landmarkEmissive:{value:opts.emissive&&tex.emissive?tex.emissive:BLACK},
      landmarkHasEmissive:{value:opts.emissive?1:0},
      landmarkEmissiveStrength:{value:Number.isFinite(opts.strength)?opts.strength:1.8},
      landmarkNightLift:{value:Number.isFinite(opts.nightLift)?opts.nightLift:(opts.emissive?1:0)},
    },
    side:T.DoubleSide,
  })
  m.name='London landmark surface'
  return m
}

// ---------------------------------------------------------------- geometry
function landmarkGeometry(buf,L){
  const lay=L.layout
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(buf,lay.pos,L.verts*3),3))
  g.setAttribute('normal',new T.BufferAttribute(new Float32Array(buf,lay.nrm,L.verts*3),3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(buf,lay.uv,L.verts*2),2))
  g.setAttribute('tangent',new T.BufferAttribute(new Float32Array(buf,lay.tan,L.verts*4),4))
  g.setIndex(new T.BufferAttribute(new Uint16Array(buf,lay.idx,L.tris*3),1))
  g.boundingBox=new T.Box3(new T.Vector3().fromArray(L.bounds.min),new T.Vector3().fromArray(L.bounds.max))
  g.boundingSphere=new T.Sphere()
  g.computeBoundingSphere()
  return g
}

// Same thresholds and hysteresis as city.js nextBand(): enter LOD1 at 120 m,
// LOD0 return at 113.5 m; enter LOD2 at 350 m, LOD1 return at 340 m.
export function landmarkBand(b,dist){
  if(b===0)return dist>120?1:0
  if(b===1)return dist<113.5?0:dist>350?2:1
  return dist<113.5?0:dist<340?1:2
}

const r3=x=>Math.round(x*1000)/1000

// Replace the v001 pack chunk that held only the old landmark placeholder.
function replacePlaceholder(city,pl,summary){
  if(!pl.replaces||!Number.isInteger(pl.replacesChunk))return 0
  const chunks=city.chunks
  const rec=chunks&&chunks[pl.replacesChunk]
  if(!rec)return 0
  const blocks=activePack()?.manifest?.chunkTable?.[pl.replacesChunk]?.blocks||[]
  // Only swap when the pack chunk is exactly the placeholder landmark; any
  // other building preset in that chunk is preserved.
  if(!blocks.length||!blocks.every(b=>b.asset===pl.replacesAsset))return 0
  let removed=0
  for(let k=0;k<3;k++){
    const list=rec.groups?.[k]||[]
    const keep=[]
    for(const mesh of list){
      if(mesh.userData?.landmark){keep.push(mesh);continue}
      const tris=mesh.geometry?.index?mesh.geometry.index.count/3:0
      city.root.remove(mesh)
      summary.placeholders.removedDraws++
      summary.placeholders.removedTris+=tris
      city.triangles-=tris
      city.drawables--
      removed++
    }
    if(rec.groups)rec.groups[k]=keep
  }
  if(removed)summary.placeholders.replaced=true
  return removed
}

export class LondonLandmarks {
  constructor(city,u,pack){
    this.city=city
    this.u=u
    this.pack=pack
    this.materials={}
    this.entries=[]
    this.summary={landmarks:0,draws:0,tris:{lod0:0,lod1:0,lod2:0},placeholders:{replaced:false,removedDraws:0,removedTris:0},per:{}}
    this.build()
  }
  build(){
    const {city,u,pack}=this
    const manifest=pack.manifest
    for(const [id,rec] of Object.entries(manifest.landmarks||{})){
      const pl=rec.placement
      replacePlaceholder(city,pl,this.summary)
      const buffers=pack.buffers?.[id]
      if(!buffers||buffers.length<3)throw new Error('London landmark buffers missing: '+id)
      const tex=pack.textures?.[id]||{}
      const material=this.materials[id]=landmarkMaterial(u,tex,{
        emissive:!!rec.emissive,
        strength:rec.emissive?.strength??1.8,
      })
      const rp=roadPoint(pl.d,pl.l,0)
      const px=rp.x,pz=rp.z,py=altitude(pl.d)+(pl.baseYOffset||0)
      const yaw=-heading(pl.d)
      const world=new T.Matrix4().makeRotationY(yaw).setPosition(px,py,pz)
      const meshes=[],boxes=[]
      for(let k=0;k<3;k++){
        const L=rec.lods[k]
        const geo=landmarkGeometry(buffers[k],L)
        const mesh=new T.Mesh(geo,material)
        mesh.name=`London landmark ${id} LOD${k}`
        mesh.userData={own:true,family:'landmark',landmark:id,lod:k}
        mesh.position.set(px,py,pz)
        mesh.rotation.set(0,yaw,0)
        mesh.visible=false
        city.root.add(mesh)
        meshes.push(mesh)
        const box=new T.Box3(new T.Vector3().fromArray(L.bounds.min),new T.Vector3().fromArray(L.bounds.max)).applyMatrix4(world)
        boxes.push(box)
        this.summary.tris['lod'+k]+=L.tris
        city.triangles+=L.tris
        city.drawables++
        this.summary.draws++
      }
      if(pl.replacesChunk===pl.anchorChunk&&city.chunks?.[pl.anchorChunk])city.chunks[pl.anchorChunk].box.copy(boxes[0])
      const d0=Number.isFinite(pl.d0)?pl.d0:pl.d-(rec.lengthM||0)/2
      const d1=Number.isFinite(pl.d1)?pl.d1:pl.d+(rec.lengthM||0)/2
      this.entries.push({id,meshes,band:2,box:boxes[0].clone(),d0,d1,castShadow:true,anchorChunk:pl.anchorChunk})
      this.summary.landmarks++
      this.summary.per[id]={
        d:pl.d,l:pl.l,anchorChunk:pl.anchorChunk,baseY:Number(py.toFixed(3)),
        yawDeg:Number((yaw*180/Math.PI).toFixed(3)),material:rec.material,
        draws:3,tris:rec.lods.map(L=>L.tris),
        box:{min:boxes[0].min.toArray().map(r3),max:boxes[0].max.toArray().map(r3)},
      }
    }
    return this.summary
  }
  // Called from CityWorld.visible() with the same pass windows as the chunks.
  visible(pass,camera,d,back,ahead){
    const p=camera.position
    for(const e of this.entries){
      const off=chunkDelta(d,e.d0)
      const span=e.d1-e.d0
      let mode=-1
      if(pass===0){
        if(off<Math.min(ahead,900)+.5&&off+span>-back-.5){
          e.band=landmarkBand(e.band,e.box.distanceToPoint(p))
          mode=e.band
        }
      }else if(pass===1){
        // Mirror: LOD1 only, same 267 m window as the building chunks.
        if(off<267&&off+span>-267)mode=1
      }else if(pass===2){
        // Probe: LOD2 only, same window as the building chunks.
        if(off<640&&off+span>-280)mode=2
      }else if(pass===3){
        // Shadow: LOD0 casts; the shadowDepth override material is used.
        if(e.castShadow&&off<ahead&&off+span>-back)mode=0
      }
      for(let k=0;k<3;k++)e.meshes[k].visible=mode===k
    }
  }
}

// Build the landmark meshes into a CityWorld-like object. Returns the
// controller (stored at city.landmarks) or null when no pack is active.
export function applyLandmarkCity(city,u,pack=active){
  if(!pack||!city||!city.root||city.landmarks)return null
  const ctrl=new LondonLandmarks(city,u,pack)
  city.landmarks=ctrl
  return ctrl
}

// Wiring summary for the shared city files:
//   main.js: loadLondonLandmarks(new URL('london/v006/',document.baseURI).href)
//            inside the CITY block before new Renderer(...)
//   city.js: activeLandmarks/applyLandmarkCity hook in the CityWorld
//            constructor and this.landmarks.visible(...) in visible().
