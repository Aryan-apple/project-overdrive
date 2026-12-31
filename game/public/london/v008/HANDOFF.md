# Handoff: sampling the v008 pages in the kit (chat 13)

> Status in this public tree: the change below is in the code. The wiring is in
> `game/src/london-buildings.js` (`loadLondonBuildings` fetches
> `../v008/manifest.json` and the three pages, then calls `setLondonV008`)
> and in `game/src/london-surface.js` (`setLondonV008`, the `tileCell`
> attribute and the `londonV008*` uniforms). `game/src/main.js` calls
> `loadLondonBuildings()` on the London map. The steps below are kept as the
> record of the handoff. Paths such as `assets/london/v008/` are from the
> private studio tree.

Note only: no `src/` file was edited in the main checkout. The exact change below was
applied to a scratch worktree at `ce36d10` and tested pass with the real
`londonMaterial` on chunks 17, 20, 24, 30 (log
`assets/london/v008/review/logs/atlas_v008_three_test.json`, full diff
`assets/london/v008/review/handoff_tested.diff`). Files to change:
`game/src/london-buildings.js` and `game/src/london-surface.js`. `city.js` needs no
edit when `loadLondonBuildings()` is awaited before `new CityWorld(...)` (already the
wiring in `main.js` / module header): materials are built in the constructor after the
pages are loaded. If the pages fail to load, `setLondonV008(null)` is called and every
kit vertex keeps `tileCell = -1`, so the old v001 atlas path stays in use.

## 1. `src/london-buildings.js`

Import (top):

```js
import {setLondonV008} from './london-surface.js'
```

Replace the return of `loadLondonBuildings(base)` with:

```js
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
      tex.anisotropy=vm.sampler.anisotropy      // 4
      tex.flipY=vm.sampler.flipY                // true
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
  return a
```

`Acc`: add `tile=[]` to the constructor; change the signature to
`add(mesh,F,xf,frames,force,tile=-1)`; add `this.tile.push(tile)` beside
`this.fUV.push(...)`; in `geometry()` add:

```js
    g.setAttribute('tileCell',new T.Float32BufferAttribute(this.tile,1))
```

`buildKitChunk(i,kit,blocks)`: after `const frames=...` add

```js
  const tileMap=active?.kit===kit&&active?.v008?active.v008.tileIndex:null
```

In the LOD0/1 mesh loop (only `a.add` line changes):

```js
        for(const m of group.meshes){
          const tile=tileMap&&Number.isFinite(tileMap[m.mat])?tileMap[m.mat]:-1
          a.add(m,F,fr,frames,null,tile)
          if(lod===0)tris0+=m.tris;else tris1+=m.tris
        }
```

LOD2 keeps the v001 atlas cell (force -1):

```js
        acc[2].masonry.add(m,F,fr,frames,{col:m.col,cell:masonryCell(kit,m.col),spec:0.07},-1)
```

`mesh.mat` is the `M_V008_Tone_*` name in `building-kit.json`; `manifest.materials[mat].cell`
gives 0 brick_dark, 1 brick_stock, 2 portland, 3 stucco, 4 glass_grid, 5 warehouse_painted.

## 2. `src/london-surface.js`

Vertex template: add `attribute float tileCell;`, make the varying line
`varying float cell,facadeCell,v008Cell;`, and in `main()` add `v008Cell=tileCell;`
after `fUV=facadeUV;`.

Fragment declarations (top of `fragment`):

```glsl
uniform sampler2D londonV008Albedo,londonV008Normal,londonV008Rough;
uniform vec4 londonV008Rect[6];
uniform float londonV008Scale[6];
varying float cell,facadeCell,v008Cell;
```

Helpers (insert after `tileUV(...)`, before `${lampCode}`):

```glsl
vec3 v008Alb(float k,vec2 uvM,out vec3 nTS,out float rough){
  int ti=int(clamp(floor(k+.5),0.,5.));
  vec4 r=londonV008Rect[ti];
  vec2 suv=r.zw-r.xy;
  vec2 uvT=uvM*londonV008Scale[ti];
  vec2 gx=dFdx(uvT),gy=dFdy(uvT);
  vec2 auv=mix(r.xy,r.zw,fract(uvT));
  vec3 albedo=textureGrad(londonV008Albedo,auv,gx*suv,gy*suv).rgb;
  nTS=textureGrad(londonV008Normal,auv,gx*suv,gy*suv).xyz*2.-1.;
  rough=clamp(textureGrad(londonV008Rough,auv,gx*suv,gy*suv).r,0.,1.);
  return albedo;
}
vec3 v008WorldNormal(vec3 n,vec3 view,float k,vec2 uvM,vec3 nTS){
  if(dot(n,view)<0.)n=-n;
  vec2 uvT=uvM*londonV008Scale[int(clamp(floor(k+.5),0.,5.))];
  vec3 dp1=dFdx(P),dp2=dFdy(P);
  vec2 du1=dFdx(uvT),du2=dFdy(uvT);
  vec3 Tt=dp1*du2.y-dp2*du1.y;
  Tt=Tt-n*dot(n,Tt);
  Tt=dot(Tt,Tt)>1.e-10?normalize(Tt):normalize(cross(n,vec3(0.,1.,0.)));
  vec3 Bt=cross(n,Tt);
  return normalize(Tt*nTS.x+Bt*nTS.y+n*max(nTS.z,.25));
}
```

Masonry branch (`if(londonFamily<.5)`): keep the old body as the `else`, add:

```glsl
    if(v008Cell>-.5){
      vec3 nTS;float rough;
      vec3 albedo=v008Alb(v008Cell,fUV,nTS,rough);
      n=v008WorldNormal(n,view,v008Cell,fUV,nTS);
      float gloss=1.-rough;
      c=albedo*(1.-.16*gloss*(.4+.6*damp));
      spec=mix(.06,.55,gloss);
      vec3 wet=c*(1.-.2*damp)+bounce*.035*damp;
      c=mix(c,wet,.32);
      poolGain=.52;
    }else{
      /* old v001 masonry lines unchanged */
    }
```

Glass branch (`else if(londonFamily<2.5)`): keep `lit`, `spec=mix(.5,.85,lit);`,
`emission=lit; poolGain=.12;` and wrap only the dark-glass line:

```glsl
    if(v008Cell>-.5){
      vec3 nTS;float rough;
      vec3 albedo=v008Alb(v008Cell,fUV,nTS,rough);
      n=v008WorldNormal(n,view,v008Cell,fUV,nTS);
      c=mix(albedo*.72,room,lit);
    }else{
      vec3 darkGlass=texture2D(londonTrim,tileUV(7.,fUV*.85+vec2(0.,.07),vec2(8.,8.))).rgb;
      c=mix(darkGlass*.72,room,lit);
    }
```

Trim (`<1.5`), glow (`<4.`) and ground (`else`) branches are untouched.

Before `londonMaterial` add the module state and setter:

```js
let v008=null
export function setLondonV008(v){
  v008=v&&v.albedo&&v.normal&&v.roughness&&v.tiles?{
    albedo:v.albedo,normal:v.normal,rough:v.roughness,
    rects:v.tiles.map(t=>new T.Vector4(...t.contentRectUV)),
    scales:v.tiles.map(t=>1/t.tileMetres),
  }:null
}
```

In `londonMaterial(uniforms,family,atlases)`: add to `uniforms:{...}`:

```js
      londonV008Albedo:{value:v008?v008.albedo:null},londonV008Normal:{value:v008?v008.normal:null},londonV008Rough:{value:v008?v008.rough:null},
      londonV008Rect:{value:v008?v008.rects:Array.from({length:6},()=>new T.Vector4(0,0,1,1))},
      londonV008Scale:{value:v008?v008.scales:new Array(6).fill(.5)}},
    defaultAttributeValues:{tileCell:[-1]},
```

`defaultAttributeValues:{tileCell:[-1]}` is required: the same four materials also
draw the LDN1 pack, grey-box city and trim/glow geometry that has no `tileCell`
attribute, and without it WebGL would default the attribute to 0 (= brick_dark page)
instead of the v001 atlas path.

## 3. Notes

- Do not add a new material or family: same 4 materials, 0 extra draws, 3 textures.
- Do not sample the whole page 0..1; only the tile cell `contentRectUV` through
  `fract` + `textureGrad` as above.
- Tile scale is per material (`tileMetres`: 2.0, or 2.9 for `glass_grid`) in
  `londonV008Scale`; `fUV` stays in metres as today.
- Fallback: if `../v008/manifest.json` or a page fails, `setLondonV008(null)` keeps
  the old v001 atlas path for every kit vertex.
