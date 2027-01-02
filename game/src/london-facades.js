// London facade kit v012 loader: CC0 Poly Haven PBR upper-storey facade pages.
// The kit keeps the v008 tile ids (0 brick_dark, 1 brick_stock, 2 portland,
// 3 stucco, 4 glass_grid, 5 warehouse_painted) and material names, so the
// existing building geometry tileCell attribute and tileIndex stay valid.
// The roughness page packs ambient occlusion in G (R roughness, B height).
// Wiring (main.js, inside if(CITY), after loadLondonBuildings):
//   import {loadLondonFacades} from './london-facades.js'
//   try{await loadLondonFacades(new URL('london/v012_facades/',document.baseURI).href)}catch(e){console.warn('London v012 facades not loaded, v008 pages used',e)}
import * as T from 'three'
import {setLondonV008} from './london-surface.js'
import {activeBuildings} from './london-buildings.js'

let active = null
export function activeFacades() { return active }
export function setActiveFacades(v) { active = v || null; return active }

export async function loadLondonFacades(base) {
  const get = async f => {
    const r = await fetch(base + f)
    if (!r.ok) throw new Error('London v012 facades ' + f + ' HTTP ' + r.status)
    return r
  }
  const manifest = await (await get('manifest.json')).json()
  const loader = new T.TextureLoader()
  const load = async (mapType, colorSpace) => {
    const page = (manifest.pages || []).find(p => p.mapType === mapType)
    if (!page) throw new Error('London v012 facades missing ' + mapType + ' page')
    const tex = await loader.loadAsync(new URL(page.file, base).href)
    tex.name = 'London v012 ' + mapType
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.magFilter = T.LinearFilter
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.generateMipmaps = true
    tex.anisotropy = manifest.sampler?.anisotropy ?? 4
    tex.flipY = manifest.sampler?.flipY ?? true
    tex.colorSpace = colorSpace
    tex.needsUpdate = true
    return tex
  }
  const [albedo, normal, roughness] = await Promise.all([
    load('albedo', T.SRGBColorSpace),
    load('normal', T.NoColorSpace),
    load('roughness', T.NoColorSpace),
  ])
  const tileIndex = {}
  for (const [mat, rec] of Object.entries(manifest.materials || {})) tileIndex[mat] = rec.cell
  const v = { albedo, normal, roughness, tiles: manifest.tiles || [], tileIndex, hasAO: !!manifest.hasAO }
  const prev = setLondonV008(v)
  const buildings = activeBuildings()
  if (buildings) buildings.v008 = v
  active = { manifest, textures: { albedo, normal, roughness }, tileIndex }
  if (prev) for (const t of [prev.albedo, prev.normal, prev.rough]) t?.dispose?.()
  return active
}
