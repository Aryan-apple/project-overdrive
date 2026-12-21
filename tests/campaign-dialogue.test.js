import test from 'node:test'
import assert from 'node:assert/strict'
import {StoryState} from '../src/campaign/story.js'
import {CharacterManager} from '../src/campaign/characters.js'
import {DialogueManager} from '../src/campaign/dialogue.js'
import {characters} from '../src/campaign/data/characters.js'
import {scenes} from '../src/campaign/data/scenes/test.js'

const make=()=>{
  const story=new StoryState()
  const chars=new CharacterManager()
  const dlg=new DialogueManager({story,characters:chars})
  for(const id of Object.keys(scenes))story.registerScene(id)
  return {story,chars,dlg}
}

test('cast registry holds the 11 canon characters with labels and colours',()=>{
  const c=new CharacterManager()
  assert.equal(characters.length,11)
  assert.equal(c.label('elias'),'ELIAS')
  assert.equal(c.label('ELIAS'),'ELIAS')
  assert.equal(c.label('Nathan Cole'),'NATHAN')
  assert.equal(c.label('ghost'),null)
  assert.equal(c.get('moretti').fullName,'Victor Moretti')
  assert.equal(c.get('macron'),null)
  assert.match(c.accent('isabella'),/^#/)
  assert.equal(c.isCanonSpeaker('marco'),true)
  assert.equal(c.isCanonSpeaker('stranger'),false)
})

test('scene opens, sets the seen flag, walks lines and sets the done flag',()=>{
  const {story,dlg}=make()
  let done=null
  assert.equal(dlg.open(scenes.TEST_INTRO_01,{onDone:r=>{done=r}}),true)
  assert.equal(story.has('scene.TEST_INTRO_01.seen'),true)
  assert.equal(dlg.state,'open')
  let v=dlg.current()
  assert.equal(v.speaker,'NATHAN')
  assert.match(v.text,/TEST MISSION/)
  assert.equal(dlg.advance(),true)
  v=dlg.current()
  assert.equal(v.speaker,'ELIAS')
  assert.equal(dlg.advance(),false)
  assert.equal(dlg.state,'closed')
  assert.equal(story.has('scene.TEST_INTRO_01.done'),true)
  assert.equal(done.id,'TEST_INTRO_01')
  assert.equal(done.skipped,false)
  assert.equal(dlg.current(),null)
})

test('choice waits for input, sets its flag, shows reply, skips the other branch',()=>{
  const {story,dlg}=make()
  let closed=false
  dlg.open(scenes.TEST_CHOICE_01,{onDone:()=>{closed=true}})
  dlg.advance() // line 1 -> line 2 (choice)
  assert.equal(dlg.state,'choice')
  const v=dlg.current()
  assert.equal(v.isChoice,true)
  assert.equal(v.choices.length,2)
  assert.equal(v.prompt,'TEST ONLY')
  assert.equal(dlg.advance(),false,'a choice never auto-advances')
  assert.equal(dlg.choose(5),false,'bad index rejected')
  assert.equal(dlg.choose(0),true)
  assert.equal(story.has('test.choice.one'),true)
  assert.equal(story.has('test.choice.two'),false)
  assert.equal(story.ending,null,'a dialogue choice never picks an ending')
  assert.equal(story.choices['TEST_CHOICE_01@1'],0)
  let r=dlg.current()
  assert.equal(r.reply,true)
  assert.equal(r.speaker,'NATHAN')
  assert.equal(r.text,'One picked.')
  const texts=[]
  while(dlg.state!=='closed'){
    const cur=dlg.current()
    if(cur)texts.push(cur.text)
    dlg.advance()
  }
  assert.ok(texts.includes('Branch one line.'))
  assert.equal(texts.includes('Branch two line.'),false,'other branch is skipped by flags')
  assert.equal(texts.includes('End of test.'),true)
  assert.equal(closed,true)
  assert.equal(story.has('scene.TEST_CHOICE_01.done'),true)
})

test('second choice path sets its own flag and hides branch one',()=>{
  const {story,dlg}=make()
  dlg.open(scenes.TEST_CHOICE_01)
  dlg.advance()
  assert.equal(dlg.choose(1),true)
  assert.equal(story.has('test.choice.two'),true)
  assert.equal(story.has('test.choice.one'),false)
  dlg.advance() // after reply "Two picked." -> next line
  const texts=[dlg.current().text]
  while(dlg.advance()){}
  for(const t of texts)assert.ok(t)
  dlg.open(scenes.TEST_CHOICE_01)
  dlg.advance();dlg.choose(1)
  const seen=[]
  while(dlg.state!=='closed'){seen.push(dlg.current().text);dlg.advance()}
  assert.equal(seen.includes('Branch two line.'),true)
  assert.equal(seen.includes('Branch one line.'),false)
})

test('unknown speaker is rejected and reported',()=>{
  const {story,dlg}=make()
  const bad={id:'TEST_BAD',characters:['nobody'],lines:[{speaker:'STRANGER',text:'hi'}],seenFlag:'scene.TEST_BAD.seen'}
  story.registerScene('TEST_BAD')
  dlg.open(bad)
  assert.equal(dlg.current(),null)
  assert.match(dlg.lastError,/Unknown speaker/)
})

test('requiresFlag and blockedByFlag gate lines',()=>{
  const {story,dlg}=make()
  const scene={id:'TEST_GATE',characters:['elias','nathan'],lines:[
    {speaker:'ELIAS',text:'always'},
    {speaker:'NATHAN',text:'needs flag',requiresFlag:'prologue_done'},
    {speaker:'ELIAS',text:'blocked flag',blockedByFlag:'test.done',flag:'test.done'},
    {speaker:'NATHAN',text:'after'}
  ]}
  story.registerScene('TEST_GATE')
  dlg.open(scene)
  assert.equal(dlg.current().text,'always')
  dlg.advance()
  assert.equal(dlg.current().text,'blocked flag')
  assert.equal(story.has('test.done'),true)
  dlg.advance()
  assert.equal(dlg.current().text,'after')
  story.flags.prologue_done=true
  story.flags['test.done']=false
  dlg.open(scene)
  const seen=[]
  while(dlg.state!=='closed'){seen.push(dlg.current().text);dlg.advance()}
  assert.deepEqual(seen,['always','needs flag','blocked flag','after'])
})

test('cancel closes without calling onDone; forceFinish calls onDone once',()=>{
  const {story,dlg}=make()
  let calls=0
  dlg.open(scenes.TEST_INTRO_01,{onDone:()=>{calls++}})
  dlg.cancel()
  assert.equal(dlg.state,'closed')
  assert.equal(calls,0)
  dlg.open(scenes.TEST_CHOICE_01,{onDone:()=>{calls++}})
  dlg.advance()
  assert.equal(dlg.forceFinish(),true)
  assert.equal(calls,1)
  assert.equal(story.has('scene.TEST_CHOICE_01.done'),true)
  assert.equal(dlg.forceFinish(),false)
})
