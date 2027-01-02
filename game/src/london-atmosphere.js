// London atmosphere kit v012: sky atlas loader.
// The atlas (public/london/v012_sky) holds three tone-mapped sky cells made
// from CC0 Poly Haven HDRIs: night (kloppenheim_07_puresky), dusk
// (kloppenheim_01_puresky) and overcast day (kloofendal_overcast_puresky).
// It feeds the London sky shader through u.londonSkyMap / u.londonSkyOn.
// Wiring (main.js, after Renderer.prepare):
//   import {loadLondonAtmosphere} from './london-atmosphere.js'
//   try{await loadLondonAtmosphere(new URL('london/v012_sky/',document.baseURI).href,game.u)}catch(e){console.warn('London sky atlas not loaded, procedural sky used',e)}
import * as T from 'three'

let active = null
export function activeAtmosphere() { return active }
export function setActiveAtmosphere(a) { active = a || null; return active }

export async function loadLondonAtmosphere(base, u) {
  const mUrl = new URL('manifest.json', base)
  const r = await fetch(mUrl)
  if (!r.ok) throw new Error('London v012 sky manifest HTTP ' + r.status)
  const manifest = await r.json()
  const image = manifest.image || {}
  if (!image.file) throw new Error('London v012 sky manifest has no image file')
  const loader = new T.TextureLoader()
  const tex = await loader.loadAsync(new URL(image.file, mUrl).href)
  tex.name = 'London v012 sky atlas'
  tex.flipY = image.flipY !== false
  tex.wrapS = T.RepeatWrapping
  tex.wrapT = T.ClampToEdgeWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 2
  // The game's shading is display-referred (no output gamma), so the stored
  // sky sRGB tones are read directly, like the valley sky lookup tables.
  tex.colorSpace = T.NoColorSpace
  tex.needsUpdate = true
  const cells = {}
  for (const [mode, c] of Object.entries(manifest.cells || {})) cells[mode] = c
  const prev = active && active.texture !== tex ? active.texture : null
  active = { manifest, texture: tex, cells }
  if (u) {
    if (u.londonSkyMap) u.londonSkyMap.value = tex
    if (u.londonSkyOn) u.londonSkyOn.value = 1
  }
  if (prev) prev.dispose()
  return active
}
