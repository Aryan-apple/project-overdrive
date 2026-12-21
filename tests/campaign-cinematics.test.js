import test from 'node:test'
import assert from 'node:assert/strict'
import {StoryState} from '../src/campaign/story.js'
import {CharacterManager} from '../src/campaign/characters.js'
import {DialogueManager} from '../src/campaign/dialogue.js'
import {CinematicManager} from '../src/campaign/cinematics.js'
import {TransitionsManager,MODES} from '../src/campaign/transitions.js'
import {scenes} from '../src/campaign/data/scenes/test.js'

const make=()=>{
  const story=new StoryState()
  const characters=new CharacterManager()
  const dialogue=new DialogueManager({story,characters})
  const cinematics=new CinematicManager({dialogue,characters,story,scenes})
  return {story,dialogue,cinematics}
}

test('cinematic plays, finishes once, and reports {id,skipped:false}',()=>{
  const {cinematics,dialogue}=make()
  const got=[]
  assert.equal(cinematics.play('TEST_INTRO_01',{onDone:r=>got.push(r)}),true)
  assert.equal(cinematics.state,'playing')
  assert.equal(cinematics.lockControl,true)
  assert.equal(cinematics.view().speaker,'NATHAN')
  assert.equal(cinematics.advance(),true)
  assert.equal(cinematics.view().speaker,'ELIAS')
  assert.equal(cinematics.advance(),false)
  assert.equal(cinematics.state,'done')
  assert.equal(got.length,1)
  assert.deepEqual(got[0],{id:'TEST_INTRO_01',skipped:false,flags:[]})
  assert.equal(dialogue.state,'closed')
  assert.equal(cinematics.finish(false),false,'duplicate finish ignored')
})

test('skip fires once with skipped:true; later finish and skip are ignored',()=>{
  const {cinematics,story}=make()
  const got=[]
  cinematics.play('TEST_INTRO_01',{onDone:r=>got.push(r)})
  assert.equal(cinematics.skip(),true)
  assert.equal(cinematics.state,'done')
  assert.equal(got.length,1)
  assert.equal(got[0].skipped,true)
  assert.equal(cinematics.advance(),false)
  assert.equal(cinematics.skip(),false)
  assert.equal(cinematics.finish(false),false)
  assert.equal(got.length,1)
  assert.equal(story.has('scene.TEST_INTRO_01.seen'),true,'seen flag set on open')
})

test('finish and skip leave the same story result for the caller to apply',()=>{
  const {cinematics,story}=make()
  const a=[]
  cinematics.play('TEST_INTRO_01',{onDone:r=>{story.setFlag('scene.TEST_INTRO_01.done','cinematic:'+r.id);a.push(r)}})
  cinematics.advance();cinematics.advance()
  const firstDone=story.has('scene.TEST_INTRO_01.done')
  cinematics.reset()
  const b=[]
  cinematics.play('TEST_INTRO_01',{onDone:r=>b.push(r)})
  cinematics.skip()
  assert.equal(firstDone,true)
  assert.equal(a.length,1)
  assert.equal(b.length,1)
  assert.equal(a[0].skipped,false)
  assert.equal(b[0].skipped,true)
})

test('a non-skippable cinematic refuses skip; missing scene refuses play',()=>{
  const {cinematics}=make()
  assert.equal(cinematics.play('NO_SUCH_SCENE'),false)
  const locked={...scenes.TEST_INTRO_01,id:'TEST_LOCKED',skippable:false}
  cinematics.play(locked)
  assert.equal(cinematics.skippable,false)
  assert.equal(cinematics.skip(),false)
  assert.equal(cinematics.state,'playing')
  assert.equal(cinematics.advance(),true)
})

test('cinematic choice waits for choose and replay-able intro picks the option',()=>{
  const {cinematics,story}=make()
  cinematics.play('TEST_CHOICE_01')
  cinematics.advance()
  const v=cinematics.view()
  assert.equal(v.isChoice,true)
  assert.equal(cinematics.advance(),false)
  assert.equal(cinematics.choose(0),true)
  assert.equal(story.has('test.choice.one'),true)
  while(cinematics.state==='playing')cinematics.advance()
  assert.equal(cinematics.state,'done')
})

test('complete() ends a cinematic as finished for debug skip',()=>{
  const {cinematics}=make()
  const got=[]
  cinematics.play('TEST_INTRO_01',{onDone:r=>got.push(r)})
  assert.equal(cinematics.complete(),true)
  assert.equal(got[0].skipped,false)
  assert.equal(cinematics.state,'done')
})

test('transitions: blocksSim only in cinematic-lock and result; logs every change',()=>{
  const t=new TransitionsManager()
  assert.equal(t.mode,'story')
  assert.equal(t.blocksSim(),false)
  assert.equal(t.allowsDriving(),true)
  t.enter('cinematic-live','drive-talk')
  assert.equal(t.blocksSim(),false)
  assert.equal(t.allowsDriving(),true)
  t.enter('cinematic-lock','intro')
  assert.equal(t.blocksSim(),true)
  assert.equal(t.allowsDriving(),false)
  t.enter('mission','start')
  assert.equal(t.blocksSim(),false)
  assert.equal(t.allowsDriving(),true)
  t.enter('result','success')
  assert.equal(t.blocksSim(),true)
  t.enter('story','continue')
  assert.equal(t.blocksSim(),false)
  assert.equal(t.history.length,5)
  assert.equal(t.log()[1],'cinematic-live -> cinematic-lock (intro)')
  assert.throws(()=>t.enter('nope'))
})

test('transitions onChange fires only on a real mode change',()=>{
  const seen=[]
  const t=new TransitionsManager({onChange:(to,from)=>seen.push(from+'->'+to)})
  t.enter('mission','a')
  t.enter('mission','b')
  t.enter('result','c')
  assert.deepEqual(seen,['story->mission','mission->result'])
  for(const m of MODES)t.enter(m)
  assert.equal(t.mode,'result')
})
