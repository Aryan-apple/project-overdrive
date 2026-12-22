import * as T from 'three'
import {boscoData} from './bosco.js'
import {handheld,SurfaceImages} from './surface-images.js'
import {prepareCoachView,beginCoachView} from './coach-lod.js'
import {collectLamps} from './lamp-field.js'
import {PhotoLens} from './lens.js'
import {orbitCamera} from './orbit.js'
import {impactView} from './incident.js'
import {BarrierMeshes} from './rail-repair.js'
import {LightRig,makeSky,common,surfaceFiles,fetchMaps,snapShadow} from './light.js'
import {loadCockpit} from './cockpit.js'
import {habitatData,Nature} from './nature.js'
import {loadCrinale} from './crinale.js'
import {loadLampGlass} from './lamp-glass.js'
import {ondaData} from './onda.js'
import {Riva} from './riva.js'
import {readRiva} from './riva-records.js'
import {profiles,renderPixelCap,screenScale,effectPlan,reflectionSchedule} from './fidelity.js'
import {reflectionBand} from './reflection-band.js'
import {signage} from './signage.js'
import {surfaceMaterials} from './surface.js'
import {Landscape} from './landscape.js'
import {corridor} from './road.js'
import {RoadBands} from './road-bands.js'
import {vehicleData,Motor,lineup} from './motor.js'
import {ContactTrails} from './contact-trails.js'
import {Leaves} from './leaves.js'
import {Rainfall} from './weather.js'
import {CrashFX} from './crash-fx.js'
import {loadVillages} from './villages.js'
import {SunCache} from './sun-cache.js'
import {Optics} from './optics.js'
import {outputExtent} from './reconstruct.js'
import {loadTunnels} from './tunnels.js'
import {Rival} from './rival.js'
import {loadForte} from './forte.js'
import {loadPorto} from './porto.js'
import {fleetKey,fetchFleet} from './fleet.js'
import {loadCascata} from './cascata.js'
import {loadObservatory} from './osservatorio.js'
import {loadTiming} from './cronometro.js'
import {loadSprigs} from './sprigs.js'
import {loadIvy} from './ivy.js'
import {falesiaData} from './falesia.js'
import {pietraData} from './pietra.js'
import {argineData} from './argine.js'
import {SoilView} from './soil-view.js'
import {loadSottobosco} from './sottobosco.js'
import {loadWings} from './wings.js'
import {setCoat} from './patina.js'
import {Glance} from './glance.js'
import {loadStella} from './stella.js'
import {loadFunivia} from './funivia.js'
import {loadBridges} from './bridges.js'
import {loadBasin} from './basin.js'
import {CHUNK,LENGTH,chunks as CHUNK_COUNT,chunkDelta,wrap,roadPoint,heading,curve,grade,bank,clamp,smooth,blend,forests,mix} from './route.js'
import {CITY} from './maps/index.js'
import {CityWorld} from './city.js'
import {activePack} from './london-pack.js'
import {buildLondonSignals} from './london-signals.js'
import {districtFixtures} from './london-districts.js'

const V=T.Vector3, M=T.Matrix4
const defaultViews=[
  {z:5.39,y:2.067,tilt:.147,fov:49.4},
  {z:7.8,y:3.34,tilt:.204,fov:54},
  {z:-.68,y:1.137,tilt:.039,fov:64},
  {z:-2.34,y:.76,tilt:.038,fov:65},
  {z:.18,y:1.105,tilt:.054,fov:64}
]
function target(width,height,depth=false,mips=false,samples=0){
  return new T.WebGLRenderTarget(width,height,{
    generateMipmaps:mips,
    minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter,
    depthBuffer:true,
    depthTexture:depth?new T.DepthTexture(width,height,T.UnsignedIntType):null,
    samples
  })
}
function release(g){
  g.removeFromParent()
  g.traverse(o=>{if(o.userData.own)o.geometry.dispose()})
}
export class Renderer {
  constructor(canvas,report){
    this.canvas=canvas
    this.report=report
    this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})
    this.r.info.autoReset=false
    this.r.setClearColor(0x89949e)
    this.scene=new T.Scene()
    // Transform dynamic objects once, then reuse the results for every
    // shadow, paint, glass and asphalt pass in the same frame.
    this.scene.matrixWorldAutoUpdate=false
    this.camera=new T.PerspectiveCamera(51,1.77,.222,6600)
    this.camera.layers.enable(1)
    this.camera.layers.enable(2)
    this.camera.layers.enable(3)
    this.camera.layers.enable(4)
    this.camera.layers.enable(5)
    this.camera.layers.enable(6)
    this.camera.layers.enable(7)
    this.camera.layers.enable(9) // Opaque foreground depth, main camera only
    this.stage=new T.Group()
    this.scene.add(this.stage)
    this.chunks=new Map()
    this.bands=new RoadBands(this.stage)
    this.barriers=new BarrierMeshes()
    this.scale=1
    this.adaptive=false
    this.mirrorScale=.712
    this.frame=0
    this.roadFrame=this.paintFrame=-5
    this.probeMark=-Infinity
    this.nextFace=0
    this.lightMark=-Infinity
    this.camIndex=0
    this.look=new Glance()
    this.view=profiles[0]
    this.data={}
    this.garage=new Map()
    this.partners=new Map()
    this.models=new Map()
    this.position=0
    this.pass=0
    this.lens=new PhotoLens()
  }
  async prepare(index=0,redraw){
    this.handheld=handheld(globalThis.matchMedia?.('(pointer:coarse)').matches,this.canvas.clientWidth,this.canvas.clientHeight)
    const images=this.images=new SurfaceImages(this.handheld,index,this.r.capabilities.maxTextureSize,redraw)
    this.landscape=new Landscape()
    this.landscape.warm(0)
    let count=0
    const notify=()=>this.report?.(++count/(surfaceFiles.length+26))
    const [maps,data,habitat,lite,loam,windTable]=await Promise.all([
      fetchMaps([...surfaceFiles,'botany.webp'],notify,images),
      vehicleData(0).then(v=>{notify();return v}),habitatData(),
      fetchFleet(vehicleData),boscoData().then(t=>{notify();return t}),ondaData().then(t=>{notify();return t})
    ])
    maps.bosco={value:loam}
    maps.onda={value:windTable}
    if(CITY){
      // The London sky has no alpine ridge: the mountain layer reads a flat
      // transparent 1x1 texture so mountain() returns the sky unchanged.
      const flat=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1,T.RGBAFormat)
      flat.minFilter=flat.magFilter=T.LinearFilter
      flat.needsUpdate=true
      maps.aretes={value:flat}
    }
    this.trafficData=lite
    this.rival=new Rival(this.scene,lite)
    this.trafficPool=new Map()
    this.localCars=[]
    this.standby=lite.map(()=>[])
    this.trafficLookup=t=>this.trafficPool.get(t)
    maps.signs={value:CITY?null:signage()}
    this.preloadMaps=Object.keys(maps)
    this.rig=new LightRig(maps)
    this.u=this.rig.u
    this.soil=new SoilView(this.u)
    this.sky=makeSky(this.u,CITY)
    this.scene.add(this.sky)
    this.trails=new ContactTrails(this.scene,this.u)
    this.leaves=new Leaves(this.scene,this.u)
    this.precipitation=new Rainfall(this.scene,this.u)
    this.crashes=new CrashFX(this.scene,this.u)
    this.u.crashLight={value:this.crashes.heat}
    this.materials=surfaceMaterials(this.u,CITY)
    if(CITY){
      // London grey-box: only the cockpit and lamp glass load. Valley sites,
      // vegetation, water, tunnels, villages and their workers stay off.
      const [cockpit,lampGlass]=await Promise.all([loadCockpit(this.u),loadLampGlass(this.u)])
      this.cockpit=cockpit
      this.lampGlass=lampGlass
      this.scene.add(lampGlass.root,cockpit.root)
      const ground=this.materials.hard.clone()
      ground.uniforms=this.u
      ground.side=T.DoubleSide
      ground.name='City ground'
      ground.userData.enamel=true
      this.materials.hill=ground
      this.materials.apron=ground
      const noop={update(){}}
      this.nature={root:new T.Group(),view:this.view,density:this.view.density,depth:null,sets:[],populate(){},selectPass(){}}
      this.basin={root:new T.Group(),crossings:null,update(){}}
      this.riva={root:new T.Group(),update(){}}
      this.crinale=noop;this.forte=noop;this.cascade=noop;this.observatory=noop
      this.timing=noop;this.porto=noop;this.wings=noop;this.villages=noop
      this.funivia=noop;this.stella=noop;this.bridges=noop;this.tunnels=noop
      this.ivy=noop;this.sprigs=noop;this.understory=noop;this.soil=noop
      this.scene.add(this.nature.root,this.basin.root,this.riva.root)
    }else{
      const [villages,bridges,basin,cockpit,tunnels,funivia,stella,forte,wings,porto,ivy,sprigs,cascade,observatory,timing,understory,relief,strata,bankBeds,crinale,lampGlass,coast]=await Promise.all([
        loadVillages(this.u,this.r,images),loadBridges(this.u,images),loadBasin(this.u),loadCockpit(this.u),
        loadTunnels(this.u,images),loadFunivia(this.u),loadStella(this.u,images),loadForte(this.u,images),loadWings(this.u),loadPorto(this.u),loadIvy(this.u),loadSprigs(this.u,habitat),loadCascata(this.u),loadObservatory(this.u),loadTiming(this.u),loadSottobosco(this.u),falesiaData(),pietraData(),argineData(),loadCrinale(this.u),loadLampGlass(this.u),readRiva()
      ].map(pending=>Promise.resolve(pending).then(result=>{notify();return result})))
      this.crinale=crinale
      this.lampGlass=lampGlass
      this.scene.add(crinale.root,lampGlass.root)
      this.forte=forte
      this.wings=wings
      this.porto=porto
      this.understory=understory
      this.ivy=ivy
      this.sprigs=sprigs
      this.cascade=cascade
      this.observatory=observatory
      this.timing=timing
      this.scene.add(observatory.root,timing.root)
      basin.root.add(forte.root,wings.root,porto.root)
      this.stella=stella
      this.funivia=funivia
      this.villages=villages
      this.bridges=bridges
      this.tunnels=tunnels
      this.basin=basin
      basin.crossings=bridges.root
      this.cockpit=cockpit
      this.scene.add(villages.root,bridges.root,basin.root,cockpit.root,tunnels.root,funivia.root,stella.root)
      this.nature=new Nature(habitat,this.u,this.landscape,relief,strata,bankBeds)
      this.nature.view=this.view
      this.nature.density=this.view.density
      this.u.sight.value=this.view.sight
      this.landscape.configure(this.view)
      this.riva=new Riva(habitat,this.u,coast)
      this.scene.add(this.riva.root,this.nature.root,ivy.root,sprigs.root,cascade.root,understory.root)
    }
    this.shadowCamera=new T.OrthographicCamera(-55,55,33,-33,1,238)
    this.sunCache=new SunCache()
    this.shadowDepth=new T.MeshDepthMaterial({side:T.DoubleSide})
    this.shadowDepth.colorWrite=false
    this.mirrorTex=target(720,405,false,true)
    this.mirrorCamera=new T.PerspectiveCamera()
    this.mirrorCamera.layers.enable(3)
    this.mirrorCamera.layers.enable(4)
    this.mirrorCamera.layers.enable(5)
    this.mirrorCamera.layers.enable(8)
    // The hill silhouettes baked into the sky are sufficient in shallow puddles.
    this.u.mirrorMap.value=this.mirrorTex.texture
    this.cubeTarget=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    this.cubeCam=new T.CubeCamera(.11,1300,this.cubeTarget)
    this.u.probe.value=this.cubeTarget.texture
    this.cubeCam.layers.enable(1)
    this.cubeCam.layers.enable(3)
    if(CITY){
      this.nature.depth=this.shadowDepth
      this.city=new CityWorld(this.u,this.materials,this.scene)
      // Signal heads come from manifest.signalHeads; with none this is a no-op.
      this.londonSignals=buildLondonSignals(activePack()?.manifest?.signalHeads||[])
      if(this.londonSignals?.count)this.scene.add(this.londonSignals.group)
      this.materials.hill=this.city.groundMat
      this.materials.apron=this.city.groundMat
      this.lampShadowTarget=target(1024,1024,true)
      this.lampShadowTarget.depthTexture.compareFunction=T.LessEqualCompare
      this.lampShadowTarget.depthTexture.minFilter=this.lampShadowTarget.depthTexture.magFilter=T.LinearFilter
      this.lampShadowCameras=Array.from({length:4},()=>new T.PerspectiveCamera(84,1,.25,30))
      this.lampShadowPending=[]
      this.lampShadowValid=[false,false,false,false]
      this.lampShadowSignature=''
      this.lampShadowMark=-Infinity
      this.lampShadowCursor=0
      this.lampShadowSlots=[null,null,null,null]
      this.lampPoolSlots=Array.from({length:8},()=>null)
      this.u.lampShadowAtlas.value=this.lampShadowTarget.depthTexture
    }
    this.data[0]=data
    await this.changeCar(0)
    this.setupPost()
    this.resize()
    this.stream(0,true)
    notify()
  }
  model(id){
    if(this.data[id])return Promise.resolve(this.data[id])
    if(!this.models.has(id))this.models.set(id,vehicleData(id).then(model=>this.data[id]=model)
      .finally(()=>this.models.delete(id)))
    return this.models.get(id)
  }
  async changeCar(id,tint=lineup[id].tint){
    if(!this.data[id])await this.model(id)
    prepareCoachView(this.data[id])
    this.crashes?.reset()
    this.cockpit?.repair?.()
    if(this.car){
      this.crashes?.prepareBodies?.([this.data[id]])
      this.car.removeFromParent()
      this.reflector.removeFromParent()
    }
    // Keep at most one pair per model. Disposing the last owner of the
    // full paint program used to make the driver relink the whole glass
    // and wheel shader during the first frame of every garage change.
    // CrashFX still owns and detaches the per-run deformed shell.
    let pair=this.garage.get(id)
    if(!pair){
      const car=new Motor(this.data[id],this.u,common,tint,this.data[0])
      car.traverse(o=>o.layers.set(2))
      car.renderOrder=-40
      // Match the exact shell projection, but run no paint, light or
      // cabin shader behind the outer skin. The bias accommodates independent
      // depth rounding in the colour program. Dented cars bypass this pass.
      const z=new T.Mesh(car.shell.geometry,new T.ShaderMaterial({
        side:T.DoubleSide,colorWrite:false,uniforms:car.params,
        polygonOffset:true,polygonOffsetFactor:.23,polygonOffsetUnits:8,
        vertexShader:car.material.vertexShader,
        fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
      }))
      z.layers.set(9);z.visible=false;z.renderOrder=-35
      z.name='Shell depth'
      car.shell.add(z)
      car.cover=z
      // The puddle pass only needs a lighter silhouette.
      const reflector=new Motor(this.trafficData[id],this.u,common,tint)
      reflector.traverse(o=>o.layers.set(8))
      reflector.renderOrder=-38
      pair={car,reflector}
      this.garage.set(id,pair)
    }
    this.car=pair.car
    this.reflector=pair.reflector
    this.car.setPaint(tint)
    this.reflector.setPaint(tint)
    this.scene.add(this.car,this.reflector)
    this.trails.reset()
    this.force=true
  }
  setFidelity(view,scale,mirrorScale,adaptive=false){
    if(view!==this.view){
      this.view=view
      this.nature.view=view
      this.nature.density=view.density
      this.u.sight.value=view.sight
      this.landscape.configure(view)
      this.index=undefined
      this.force=true
    }
    if(!adaptive&&this.adaptive&&this.sunCache.resolution!==view.shadow)this.force=true
    this.adaptive=adaptive
    const {paint:size,atlas}=effectPlan(view,scale,adaptive)
    this.sunCache.resolution=atlas
    if(this.cubeTarget.width!==size){
      this.cubeTarget.setSize(size,size)
      this.probeMark=-Infinity
    }
    this.scale=scale
    this.mirrorScale=mirrorScale
    this.resize()
  }
  resize(exportPixels=0){
    this.width=Math.max(2,this.canvas.clientWidth);this.height=Math.max(2,this.canvas.clientHeight)
    const ratio=this.width/this.height
    const factor=exportPixels?Math.min(4096/Math.max(this.width,this.height),Math.sqrt(exportPixels/(this.width*this.height))):
      screenScale(this.width,this.height,devicePixelRatio,this.scale,renderPixelCap(this.view,this.handheld))
    const w=Math.max(2,Math.round(this.width*factor)),h=Math.max(2,Math.round(this.height*factor))
    this.camera.aspect=ratio
    this.camera.updateProjectionMatrix()
    const reconstruct=this.reconstruct!==false&&this.adaptive&&this.view!==profiles[1]&&!exportPixels
    const [outW,outH]=outputExtent(w,h,this.width,this.height,devicePixelRatio,reconstruct)
    if(this.canvas.width!==outW||this.canvas.height!==outH)this.r.setSize(outW,outH,false)
    this.mainTarget.setSize(w,h)
    const {detail:density}=effectPlan(this.view,this.scale,this.adaptive,exportPixels)
    this.optics.resize(w,h,density,outW,outH)
    // Resolve subpixel rails and wires while stopped. During a drive the
    // temporal resolve and the dynamic resolution budget share this work.
    const ms=exportPixels?Math.max(.748,this.mirrorScale):this.mirrorScale
    this.mirrorTex.setSize(Math.max(144,Math.round(ms*w)),Math.max(108,Math.round(ms*h)))
    // A resolution change needs a fresh road mirror. It leaves the actual
    // positions of the sun, probe and vehicle unchanged. Preserve those
    // maps rather than rebuilding the entire cube on the first throttle.
    this.mirrorMark=-Infinity
    this.optics.valid=false
  }
  stream(d,jump=false){
    const c=CITY?Math.floor(wrap(d)/CHUNK):Math.floor(d/CHUNK)
    if(this.index===c&&!jump)return
    this.index=c
    this.landscape.warm(c)
    const {road,rear}=this.view
    if(CITY){
      // 42-chunk loop: chunk keys wrap modulo 42 (chunk 41 is the 20 m tail).
      const keep=new Set()
      for(let k=c-rear;k<=c+road;k++){
        const key=((k%CHUNK_COUNT)+CHUNK_COUNT)%CHUNK_COUNT
        keep.add(key)
        if(this.chunks.has(key))continue
        const g=corridor(key*CHUNK,this.materials,this.landscape.get('road',key))
        this.chunks.set(key,g)
        this.stage.add(g)
        g.updateMatrixWorld(true)
        g.traverse(node=>{node.matrixAutoUpdate=false;node.matrixWorldAutoUpdate=false})
      }
      for(const [k,g] of this.chunks)if(!keep.has(k)){
        this.chunks.delete(k);release(g)
      }
      return
    }
    for(const [k,g] of this.chunks)if(k<c-rear||k>c+road){
      this.chunks.delete(k);release(g)
    }
    for(let i=c-rear;i<=c+road;i++)if(!this.chunks.has(i)){
      const g=corridor(i*CHUNK,this.materials,this.landscape.get('road',i))
      this.chunks.set(i,g)
      this.stage.add(g)
      g.updateMatrixWorld(true)
      g.traverse(node=>{node.matrixAutoUpdate=false;node.matrixWorldAutoUpdate=false})
    }
    this.bands.sync(this.chunks,c,road)
  }
  visible(d,back,ahead){
    for(const [i,g] of this.chunks){
      const offset=CITY?chunkDelta(d,i*CHUNK):i*CHUNK-d
      g.visible=offset<ahead&&offset+CHUNK> -back
      const {panel,farCount,works,worksCount,bankDepth}=g.userData
      if(bankDepth)bankDepth.visible=g.visible&&offset>=-223&&offset<203
      const far=offset>71*this.view.verge||offset< -153*this.view.verge
      if(g.visible&&panel)panel.drawRange.count=far?farCount:Infinity
      if(g.visible&&works){
        const {contour,worksFull}=g.userData
        const distant=contour&&this.adaptive&&this.longRails!==false&&Math.abs(offset)>230&&
          works.boundingSphere.distanceToPoint(this.camera.position)>Math.max(156,this.mainTarget.height*.225)
        works.drawRange.start=distant?worksFull:0
        works.drawRange.count=distant?contour:far?worksCount:worksFull
      }
    }
    if(this.city)this.city.visible(this.pass,this.camera,d,back,ahead)
  }
  setupPost(){
    this.mainTarget=target(1,1,true)
    this.optics=new Optics(this.mainTarget,this.u,CITY)
    this.motion=true
  }
  updateCar(s,shutter=false){
    const {d,l,vel}=s
    const a=heading(d)+(s.yaw||0)
    this.car.position.copy(roadPoint(d,l,-.00117*l*l+.009))
    this.car.rotation.set(Math.atan(grade(d)),-a,Math.atan(bank(d)),'YXZ')
    const brake=s.brakeLight??s.brake??0,light=Math.max(this.u.under.value,s.lamps||0,this.u.dusk.value*.62,this.u.rainCloud.value*.895)
    this.car.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    setCoat(this.car.params,s)
    this.car.updateAero?.(s)
    this.car.updateMatrixWorld()
    const buddy=this.reflector
    buddy.position.copy(this.car.position)
    buddy.quaternion.copy(this.car.quaternion)
    buddy.params.paintRGB.value.copy(this.car.params.paintRGB.value)
    buddy.params.coachFinish.value.copy(this.car.params.coachFinish.value)
    buddy.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    buddy.updateMatrixWorld()
    const u=this.u
    u.playerPos.value.copy(this.car.position);u.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
    u.brakePower.value=brake;u.lampsOn.value=light
    u.forest.value=blend(d,forests,76)
  }
  collectLondonPools(d){
    if(!this.city)return
    const manifest=activePack()?.manifest
    const records=manifest?.lampPools?.lamps||[]
    const fixtures=[...(manifest?.fixtures||[]),...districtFixtures()]
    const p=this.camera.position
    const candidates=[]
    for(const lamp of records){
      const pos=lamp.worldPoint||lamp.pos
      if(!pos)continue
      const dx=pos[0]-p.x,dy=pos[1]-p.y,dz=pos[2]-p.z,dist=dx*dx+dy*dy+dz*dz
      if(dist>92*92)continue
      candidates.push({key:'lamp:'+lamp.chunk+':'+lamp.d+':'+(lamp.side||0),source:lamp,pos,colour:lamp.poolColour||[255,196,120],radius:lamp.radius||14,power:1.35,dist,shadow:true,d:lamp.d})
    }
    for(const f of fixtures){
      const pos=f.pos,dx=pos[0]-p.x,dy=pos[1]-p.y,dz=pos[2]-p.z,dist=dx*dx+dy*dy+dz*dz
      if(dist>34*34)continue
      candidates.push({key:'fixture:'+f.label,source:f,pos,colour:f.colour||[255,214,170],radius:(f.radius||5)*1.35,power:(f.strength||1)*.42,dist,shadow:false,d:f.d||d})
    }
    candidates.sort((a,b)=>a.dist-b.dist)
    const chosen=candidates.slice(0,8)
    const ideal=new Map(chosen.map(x=>[x.key,x]))

    // The 8 lamp-pool slots fade in and out instead of switching in one frame.
    // A leaving pool keeps its slot until its fade reaches zero, so a newly
    // arriving pool waits a few frames at the far edge instead of popping.
    const POOL_FADE=.16, SHADOW_FADE=.2
    const slots=this.lampPoolSlots
    for(let i=0;i<8;i++){
      const e=slots[i]
      if(!e)continue
      const next=ideal.get(e.key)
      if(next){e.pool=next;e.target=1;e.fade=Math.min(1,e.fade+POOL_FADE)}
      else{e.target=0;e.fade=Math.max(0,e.fade-POOL_FADE);if(e.fade<=1e-4)slots[i]=null}
    }
    for(const c of chosen){
      if(slots.some(e=>e&&e.key===c.key))continue
      const free=slots.indexOf(null)
      if(free<0)continue
      slots[free]={key:c.key,pool:c,fade:0,target:1,shadowMix:0}
    }
    const activeKeys=new Set()
    for(const e of slots)if(e&&e.fade>0)activeKeys.add(e.key)

    // Shadow tiles belong to fixed caster keys. A valid tile stays valid while
    // its caster is still in the 4-set (and within 28 m of where it was drawn);
    // only a new caster queues a scene render, one tile per frame at most.
    const casters=chosen.filter(x=>x.shadow).slice(0,4)
    const desired=new Map(casters.map(x=>[x.key,x]))
    const shadowSlots=this.lampShadowSlots
    const pending=[]
    for(let s=0;s<4;s++){
      const sh=shadowSlots[s]
      if(!sh)continue
      const want=desired.get(sh.key)
      if(want){
        const dx=want.pos[0]-sh.pos[0],dy=want.pos[1]-sh.pos[1],dz=want.pos[2]-sh.pos[2]
        if(dx*dx+dy*dy+dz*dz>28*28){
          sh.pos=[...want.pos];sh.d=want.d;sh.pool=want;this.lampShadowValid[s]=false
        }else sh.pool=want
        if(!this.lampShadowValid[s])pending.push(s)
      }else if(!activeKeys.has(sh.key)){
        shadowSlots[s]=null;this.lampShadowValid[s]=false
      }
    }
    for(const c of casters){
      if(shadowSlots.some(sh=>sh&&sh.key===c.key))continue
      const free=shadowSlots.indexOf(null)
      if(free<0)break
      shadowSlots[free]={key:c.key,pos:[...c.pos],d:c.d,pool:c}
      this.lampShadowValid[free]=false
      if(!pending.includes(free))pending.push(free)
    }
    this.lampShadowPending=pending.filter(s=>shadowSlots[s]&&!this.lampShadowValid[s])
    for(let s=0;s<4;s++){
      const sh=shadowSlots[s],cam=this.lampShadowCameras[s]
      if(!sh)continue
      const center=roadPoint(sh.d,0,0)
      cam.position.fromArray(sh.pos)
      cam.lookAt(center.x,center.y+.4,center.z)
      cam.far=Math.max(22,(sh.pool.radius||14)+10)
      cam.updateProjectionMatrix();cam.updateMatrixWorld()
      this.u.lampShadowVP.value[s].multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    }
    if(this.lampShadowPending.length){
      const slot=this.lampShadowPending.shift()
      const sh=shadowSlots[slot],cam=this.lampShadowCameras[slot],pool=sh.pool
      const old=this.scene.overrideMaterial,oldPass=this.pass,oldSky=this.city.sky.visible
      const oldViewport=this.r.getViewport(new T.Vector4()),oldScissor=this.r.getScissor(new T.Vector4()),oldScissorTest=this.r.getScissorTest()
      this.scene.overrideMaterial=this.shadowDepth
      this.r.setRenderTarget(this.lampShadowTarget)
      this.r.setScissorTest(true)
      const x=(slot%2)*512,y=Math.floor(slot/2)*512
      this.r.setViewport(x,y,512,512);this.r.setScissor(x,y,512,512);this.r.clear(true,true,false)
      this.pass=3;this.city.sky.visible=false
      this.visible(pool.d,28,28)
      this.r.render(this.scene,cam)
      this.scene.overrideMaterial=old;this.pass=oldPass;this.city.sky.visible=oldSky
      this.r.setViewport(oldViewport);this.r.setScissor(oldScissor);this.r.setScissorTest(oldScissorTest)
      this.lampShadowValid[slot]=true
    }
    for(let i=0;i<8;i++){
      const v=this.u.lampPositionRadius.value[i],c=this.u.lampColourPower.value[i],e=slots[i]
      if(!e||e.fade<=0){v.set(1e4,0,1e4,1);c.set(0,0,0,0);this.u.lampShadowStrength.value[i]=0;continue}
      const pool=e.pool
      v.set(pool.pos[0],pool.pos[1],pool.pos[2],pool.radius)
      const s=shadowSlots.findIndex(sh=>sh&&sh.key===e.key)
      const valid=s>=0&&this.lampShadowValid[s]
      e.shadowMix=Math.max(0,Math.min(1,(e.shadowMix||0)+(valid?SHADOW_FADE:-SHADOW_FADE)))
      const f=e.fade
      c.set(pool.colour[0]/255*pool.power*f,pool.colour[1]/255*pool.power*f,pool.colour[2]/255*pool.power*f,valid?s+1:0)
      this.u.lampShadowStrength.value[i]=valid?e.shadowMix:0
    }
    this.lampShadowRecords=casters
    const signature=casters.map(x=>x.key).join('|')
    if(signature!==this.lampShadowSignature){this.lampShadowSignature=signature;this.lampShadowMark=d}
  }
  // A second driver has the same bodywork and deformation mesh as the
  // local car. Both can select the same model: their paint, wheel frames,
  // glass and damage must still be independent. Reuse prepared geometry.
  partner(t){
    const id=t.id
    if(!this.data[id]){
      if(!t.requested){
        t.requested=true
        this.model(id).catch(()=>{}) // retain the small model on a failed transfer
      }
      return null
    }
    if(!this.partners.has(id)){
      const own={...this.u,playerPos:{value:new V()},playerDir:{value:new V(0,0,-1)},odometer:{value:t.d}}
      const car=new Motor(this.data[id],own,common,t.tint,this.data[0])
      car.params.surfaceTag.value=.78
      this.partners.set(id,car)
    }
    return this.partners.get(id)
  }
  updateTraffic(s,orbit,shutter=false){
    const cars=this.trafficPool,lights=this.u.cars.value,axes=this.u.axes.value
    const list=s.nearby??[]
    const back=this.look.enabled||this.incident?278:this.camIndex===4?146:26
    const visible=t=>t.active&&Math.abs(t.d-s.d)<278&&(t.d>s.d-back||orbit)
    for(const [t,car] of cars)if(!visible(t)||!list.includes(t)){
      if(car.data.lite)this.standby[car.data.variant??t.id].push(car)
      car.removeFromParent()
      cars.delete(t)
    }
    let count=0
    for(const t of list){
      if(!visible(t))continue
      let car=cars.get(t)
      const partner=t.remote?this.partner(t):null
      if(partner&&car?.data.lite&&!car.panelDamage){
        car.removeFromParent()
        this.standby[t.id].push(car)
        car=null
      }
      if(!car){
        const index=fleetKey(t)
        car=partner||this.standby[index].pop()||new Motor(this.trafficData[index],this.u,common,t.tint)
        car.setPaint(t.tint)
        car.traverse(o=>o.layers.set(5))
        this.scene.add(car)
        cars.set(t,car)
      }
      const a=heading(t.d)+(t.sign<0?Math.PI:0)+t.yaw
      roadPoint(t.d,t.l,-.00117*t.l*t.l+.009,car.position)
      car.rotation.set(Math.atan(grade(t.d))*t.sign,-a,Math.atan(bank(t.d))*t.sign,'YXZ')
      if(!car.data.lite){
        car.params.playerPos.value.copy(car.position)
        car.params.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
        car.params.odometer.value=t.d
        setCoat(car.params,s)
        car.updateAero?.({time:t.time,vel:t.speed,brake:t.brake,ride:t.visualRide})
      }
      car.poseTraffic(t,this.u.lampsOn.value,shutter)
      car.updateMatrixWorld()
      if(count<lights.length){
        this.localCars[count]=car
        lights[count].set(car.position.x,car.position.y,car.position.z,car.params.brake.value)
        axes[count].set(Math.sin(a),0,-Math.cos(a))
        count++
      }
    }
    this.localCars.length=count
    while(count<lights.length)lights[count++].set(1e4,0,1e4,0)
  }
  positionCamera(s,orbit){
    const {d,l,vel}=s
    const cam=this.camera,aspect=cam.aspect
    const v=defaultViews[this.camIndex]
    const glance=this.look.enabled&&!orbit
    const cutaway=!orbit&&!glance&&impactView(s)
    this.incident=!!cutaway
    if(cutaway)orbit=cutaway
    const seated=orbit?.seat?orbit:null
    const driving=!!seated||this.camIndex===4&&!orbit&&!this.look.rear
    cam.near=driving?.077:.222
    const g=grade(d)
    const a=heading(d)
    const speed=smooth(2,70,Math.abs(vel))
    const relAspect=clamp(1.57/aspect,1,2.4)
    if(cam.view?.enabled)cam.clearViewOffset()
    if(orbit&&!seated){
      orbitCamera(cam,s,this.car.position,orbit)
    }else if(glance&&!driving){
      this.look.position(cam,s,this.car.position,this.camIndex)
    }else{
      const look=this.camIndex>=2
      const lead=heading(d+12+speed*8)-a
      const rot=a+(s.camYaw??s.yaw??0)*(look?.87:.42)
      const z=v.z+(look?0:(relAspect-1)*1.13+speed*.28)
      const y=v.y+(!look?(relAspect-1)*.52:0)
      const da=rot+(look?.04:.196)*lead
      cam.position.copy(this.car.position)
      cam.position.x-=Math.sin(rot)*z
      cam.position.z+=Math.cos(rot)*z
      cam.position.y+=y-g*z+(s.shake||0)
      cam.fov=v.fov+(relAspect-1)*(look?8:14)+speed*6
      cam.rotation.set(Math.atan(g)-v.tilt+(s.pitch||0)*.32,-da,(s.camRoll||0)+bank(d)*.48,'YXZ')
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    this.u.eyePos.value.copy(cam.position)
    this.car.visible=!driving&&(!!orbit||glance||this.camIndex<3)
    this.cockpit.root.visible=driving
    if(driving)this.cockpit.update(s,cam,this.car,seated,glance?this.look.angle:0)
  }
  shadow(plan){
    const u=this.u,c=this.shadowCamera
    this.shadowTex=plan.target
    if(plan.first){
      const center=roadPoint(plan.anchor+28,0,3.8)
      const dir=u.sun.value.clone()
      dir.y=mix(.537,.354,u.dusk.value)
      c.position.copy(center).addScaledVector(dir,116)
      c.lookAt(center);c.updateMatrixWorld()
      snapShadow(c,this.shadowTex.width,this.shadowTex.height)
      plan.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    }
    const old=this.scene.overrideMaterial,now=u.clock.value
    this.scene.overrideMaterial=this.shadowDepth
    this.sky.visible=false
    u.clock.value=plan.phase
    this.r.setRenderTarget(this.shadowTex)
    this.pass=3
    this.visible(plan.anchor,77,162)
    c.layers.set(0)
    this.r.render(this.scene,c)
    c.layers.set(3)
    this.nature.selectPass(3)
    this.scene.overrideMaterial=this.nature.depth
    this.r.autoClear=false
    this.r.render(this.scene,c)
    this.r.autoClear=true
    u.clock.value=now
    this.scene.overrideMaterial=old
    this.sky.visible=true
    this.pass=0
    if(plan.complete(u))this.lightMark=plan.anchor
  }
  reflections(d){
    this.u.passId.value=2
    this.pass=2
    this.visible(d,106,144)
    const cube=this.cubeCam
    cube.position.copy(this.car.position);cube.position.y+=1.224
    this.nature.selectPass(2)
    if(this.force||Math.abs(this.probeMark-d)>10){
      cube.update(this.r,this.scene)
      this.nextFace=0
    }else{
      const k=[2,4,0,5,2,1,4,3][this.nextFace]
      cube.updateMatrixWorld()
      this.r.setRenderTarget(this.cubeTarget,k)
      this.r.render(this.scene,cube.children[k])
      this.nextFace=(this.nextFace+1)%8
    }
    this.probeMark=d
    this.pass=0
    this.u.passId.value=0
  }
  mirror(d){
    const u=this.u,cam=this.camera,c=this.mirrorCamera
    const dir=new V(Math.sin(heading(d)),0,-Math.cos(heading(d)))
    const lateral=new V(-dir.z,0,dir.x)
    const normal=new V(0,1,0).addScaledVector(dir,-grade(d)).addScaledVector(lateral,-bank(d)).normalize()
    const plane=roadPoint(d)
    const h=cam.position.clone().sub(plane).dot(normal)
    c.position.copy(cam.position).addScaledVector(normal,-2*h)
    c.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(normal)
    c.lookAt(cam.getWorldDirection(new V()).reflect(normal).add(c.position))
    c.fov=cam.fov+4;c.aspect=cam.aspect;c.near=cam.near;c.far=cam.far
    c.view=cam.view
    c.updateProjectionMatrix();c.updateMatrixWorld()
    u.mirrorVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    u.passId.value=1
    this.pass=1
    this.visible(d,this.look.enabled||this.incident?267:this.cockpit.root.visible?155:79,267)
    this.nature.selectPass(1)
    const target=this.mirrorTex
    const rows=this.adaptive&&this.reflectionCrop!==false&&!this.look.enabled&&!this.incident?
      reflectionBand(this.chunks,u.mirrorVP.value,target.height):target.height
    target.scissor.set(0,0,target.width,rows)
    target.scissorTest=rows!==target.height
    this.r.setRenderTarget(target)
    this.r.render(this.scene,c)
    this.pass=0
    u.passId.value=0
  }
  // Reuse the same simulation instant, shadow map, mirrors and world
  // transforms for subsequent samples at rest or in Photo.
  refine(s,sample){
    this.r.info.reset()
    this.lens.sample(this.camera,sample)
    if(this.cockpit.root.visible&&this.lens.radius)this.cockpit.moveEye(this.camera)
    this.u.eyePos.value.copy(this.camera.position)
    this.optics.expose(this.camera,this.car,s.time,false,true,false,sample,this.lens)
    this.r.setRenderTarget(this.mainTarget)
    this.r.render(this.scene,this.camera)
    this.optics.finish(this.r)
  }
  draw(s,time,orbit,still=false){
    this.r.info.reset()
    const d=s.d
    this.stream(d)
    this.barriers.apply(s.rails,this.chunks,this.index)
    this.rig.update(d,time)
    this.londonSignals?.update(time,d)
    this.u.timedRun.value=Number(!!(s.racing||s.competing))
    this.forte.update(d,time)
    this.cascade.update(d,this.nature.density)
    this.observatory.update(d,time)
    this.timing.update(s)
    this.porto.update(d,time)
    this.wings.update(d,time)
    this.villages.update(d)
    this.funivia.update(d,time)
    this.stella.update(d,time)
    const shutter=this.motion&&!still&&!orbit
    this.updateCar(s,shutter)
    this.cockpit.depthEnabled=this.cabinDepth!==false&&this.adaptive&&!still&&!orbit
    this.positionCamera(s,orbit)
    this.lens.set(this.camera,this.car,orbit,this.cockpit)
    this.updateTraffic(s,orbit,shutter)
    this.rival.update(s,orbit,this.look.rear)
    this.precipitation.update(s,this.camera,this.mainTarget.height)
    this.leaves.update(s,this.camera.position)
    this.trails.update(s,this.car,this.trafficPool)
    this.crashes.update(s,this.car,this.trafficLookup)
    this.lampGlass.update(this.car,s,!this.cockpit.root.visible&&!this.crashes.player?.damaged)
    collectLamps(this.u.lampOutput.value,this.car,this.localCars,this.reflector)
    this.scene.updateMatrixWorld()
    this.collectLondonPools(d)
    const around=!!orbit||this.look.enabled||this.incident
    this.crinale.update(d,this.view,around)
    this.bridges.update(d,this.view,around)
    this.tunnels.update(d,this.view,around)
    this.nature.populate(d,this.force,around,this.cockpit.root.visible,this.camera)
    this.soil.update(this.landscape,d)
    this.ivy.update(this.nature,d,around)
    this.sprigs.update(this.nature,around,this.force)
    this.understory.update(this.nature,around,this.force,this.camera)
    this.riva.update(this.nature,around,this.force,this.camera)
    const request=this.sunCache.begin(d,this.lightMark,this.scale,this.u.clock.value,this.force,still||!!orbit)
    this.sunCache.advance(this.u,d,this.u.clock.value,!!request)
    if(request)this.shadow(request)
    this.basin.update(this.r,this.camera,this.force||this.prevView!==this.camIndex,!!orbit,this.view)
    // Puddles keep their world-space projection between refreshes.
    // Always refresh on cuts and every time the viewpoint changes abruptly.
    const reframe=this.force||this.prevView!==this.camIndex||!!orbit!==this.hadOrbit||
      this.look.cut||this.incident!==this.wasIncident||this.camIndex>=2&&this.look.enabled!==this.wasLooking
    const skip=this.scale<.932&&!reframe&&!orbit&&time>0
    const moving=this.adaptive&&skip&&this.scale<.842&&this.interleave!==false
    const schedule=reflectionSchedule(this.frame,skip,moving,!!request,
      Math.abs(this.mirrorMark-d),Math.abs(s.yaw-this.mirrorYaw),Math.abs(this.probeMark-d),
      this.frame-this.roadFrame,this.frame-this.paintFrame)
    if(this.force||schedule&2){
      this.reflections(d)
      this.paintFrame=this.frame
    }
    if(reframe||(schedule&1)&&this.u.damp.value>.001){
      this.roadFrame=this.frame
      this.mirror(d)
      this.mirrorMark=d
      this.mirrorYaw=s.yaw
    }
    this.hadOrbit=!!orbit
    this.wasLooking=this.look.enabled
    this.wasIncident=this.incident
    if(this.cockpit.root.visible){
      this.pass=1
      this.visible(d,165,102)
      this.pass=0
      this.nature.selectPass(1)
      this.cockpit.reflect(this.r,this.scene,s,this.car,reframe)
      // Auto's zero is a request for the adaptive atlas, not unlit trim.
      const sunWidth=this.view.shadow||this.shadowTex?.width||0
      this.cockpit.sunMap.update(this.r,moving?Math.min(2048,sunWidth):sunWidth,!!orbit,reframe,moving)
    }
    this.nature.selectPass(0)
    this.optics.expose(this.camera,this.car,time,reframe,still||!!orbit||time===0,this.motion,0,this.lens)
    this.prevView=this.camIndex
    this.force=false
    this.visible(d,around?this.view.back:74,this.view.ahead)
    this.r.setRenderTarget(this.mainTarget)
    const restore=beginCoachView(this.car,this.camera,!around&&this.camIndex<2&&!still,this.crashes.player)
    const cover=this.car.cover
    if(cover){
      cover.geometry=this.car.shell.geometry
      cover.visible=!!(this.bodyDepth!==false&&restore)
    }
    const combined=!CITY&&this.mergeStrips!==false&&this.adaptive&&!around&&!still
    if(combined)this.bands.begin(this.camera)
    try{
      this.r.render(this.scene,this.camera)
    }finally{
      if(combined)this.bands.end()
      restore?.()
      if(cover)cover.visible=false
    }
    this.optics.finish(this.r)
    this.frame++
  }
}
