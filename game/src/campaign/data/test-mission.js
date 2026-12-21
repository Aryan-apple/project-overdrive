// TEST ONLY. Not canon story. Removed from the campaign list when real missions
// are wired. Wraps the existing STRADA time trial on Passo Sera.
import {chapters} from './chapters.js'
export const testMission={
  id:'TEST-01',chapter:-1,name:'Test Run',type:'test',place:'Passo Sera (test)',
  car:null,map:'passo-sera',canon:false,
  gameplay:{kind:'trial',startDistance:0,targetTime:60},
  checkpoints:[],failRules:['time_over'],
  flagsOnStart:[],flagsOnSuccess:['test.done'],
  reward:null,next:null,scenes:['TEST_INTRO_01'],retries:{skipAfterFails:3}
}
export const testChapters=[{id:-1,key:'test',name:'Test',requiresFlag:null,missions:['TEST-01'],next:null}]
export const allChapters=[...chapters,...testChapters]
