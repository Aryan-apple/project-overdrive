// AccuCities TQ3280 NE textured sample: converted district blocks.
// Source: Fab "AccuCities Textured Sample" (TQ3280), free Standard License
// (https://www.fab.com/listings/201c29d9-7bcb-4339-b921-200178d19601,
// license https://fab.com/eula); AccuCities also publishes the free TQ3280
// sample under CC BY-SA 4.0 (https://accucities.com/product/tq3280-free-textured-3d-london-sample).
// Raw uasset/source files stay outside this repository; only the Blender-optimised
// GLBs live in public/london/accucities/ (CC BY-SA 4.0, see CREDITS.md). The two blocks sit outside the road
// loop at 120-180 m from the nearest carriageway: mid-range and background
// skyline only, never hero or close-up street walls.
import * as T from 'three'

export const ACCUCITIES_BLOCKS=[
  {id:'south-mid',file:'AccuCities_TQ3280NE_mid.glb',role:'mid',x:580,y:14.4,z:-410,rotation:0,tris:32181},
  {id:'north-background',file:'AccuCities_TQ3280NE_far.glb',role:'background',x:500,y:22.9,z:1230,rotation:0,tris:7151},
]

let district=null
export function activeAccuCities(){return district}

export async function loadAccuCities(base){
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const loader=new GLTFLoader()
  const entries=[]
  for(const b of ACCUCITIES_BLOCKS){
    try{
      const gltf=await loader.loadAsync(new URL(b.file,base).href)
      entries.push({block:b,scene:gltf.scene})
    }catch(e){
      console.warn('AccuCities block '+b.id+' not loaded',e)
    }
  }
  district={base,entries}
  return district
}

export function mountAccuCitiesBackground(city){
  if(!city?.root||!district?.entries?.length)return null
  if(city.accucities)return city.accucities
  const root=new T.Group()
  root.name='London AccuCities background'
  let meshes=0,tris=0
  for(const {block,scene} of district.entries){
    scene.traverse(o=>{
      if(!o.isMesh)return
      const mats=Array.isArray(o.material)?o.material:[o.material]
      for(const m of mats){
        if(m.map){
          m.map.colorSpace=T.SRGBColorSpace
          m.map.anisotropy=4
          m.map.needsUpdate=true
        }
        m.roughness=0.88
        m.metalness=0
        m.fog=true
        m.needsUpdate=true
      }
      o.userData.own=true
      o.userData.family='accucities'
      o.userData.role=block.role
      o.castShadow=false
      o.receiveShadow=false
      o.layers.set(0)
      o.matrixAutoUpdate=false
      meshes++
      tris+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3
    })
    const g=new T.Group()
    g.name='AccuCities '+block.id
    g.position.set(block.x,block.y,block.z)
    g.rotation.y=block.rotation||0
    g.add(scene)
    g.updateMatrix()
    g.updateMatrixWorld(true)
    g.matrixAutoUpdate=false
    root.add(g)
  }
  city.root.add(root)
  city.root.updateMatrixWorld(true)
  city.drawables+=meshes
  city.triangles+=tris
  city.accucities={blocks:district.entries.length,meshes,tris,role:'mid-range/background'}
  return city.accucities
}
