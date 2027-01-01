import test from 'node:test'
import assert from 'node:assert/strict'

// Force the London map before the map selector is imported.
globalThis.__stradaMap='london'
globalThis.matchMedia=()=>({matches:true})
globalThis.localStorage={getItem:()=>null,setItem(){}}

test('London loading text uses London sector names and ready message',async t=>{
  const frames=[0,1].map(()=>({complete:false,naturalWidth:0,style:{},classList:{add(){},remove(){}},addEventListener(){},removeAttribute(){}}))
  const name={textContent:''},place={textContent:''}
  const loader={querySelectorAll:()=>frames,querySelector:s=>s==='.photoNote'?{}:s==='#plateName'?name:place}
  const {readyText,plates,showPlates}=await import('../src/plates.js')
  const release=showPlates(loader)
  t.after(release)
  assert.equal(readyText,'Ready in London')
  assert.equal(name.textContent,'Half Light')
  assert.equal(place.textContent,'London loop')
  assert.doesNotMatch(name.textContent+' '+place.textContent,/Lago|Passo/)
  assert.equal(plates[0][2],'Lago di Sera')
  // Let the release timer finish inside the test.
  await new Promise(resolve=>setTimeout(resolve,650))
})
