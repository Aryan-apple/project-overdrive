// Active map pack selector. Passo Sera is the default; ?map=london switches
// the world profile to the London loop. Node tests can force a pack with
// globalThis.__stradaMap before the first import.
const forced=typeof globalThis!=='undefined'?globalThis.__stradaMap:null
const param=typeof location!=='undefined'?new URLSearchParams(location.search).get('map'):null
export const MAP_ID=(forced||param)==='london'?'london':'passo'
export const CITY=MAP_ID==='london'
