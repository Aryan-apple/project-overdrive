// TEST ONLY dialogue data. Lines are placeholders and are not canon story.
// Shape follows docs/knowledge/narrative/dialogue-framework.md.
export const scenes={
  TEST_INTRO_01:{
    id:'TEST_INTRO_01',context:'cutscene',title:'Test Run',chapter:-1,
    characters:['nathan','elias'],startDelay:0,
    seenFlag:'scene.TEST_INTRO_01.seen',doneFlag:'scene.TEST_INTRO_01.done',
    lines:[
      {speaker:'NATHAN',text:'TEST MISSION. This card is not story canon. Keep the car on the road.',mood:'dry',action:null,flag:null,requiresFlag:null,blockedByFlag:null,choice:null},
      {speaker:'ELIAS',text:'Time trial started. Finish under the target time. Enter skips this card.',mood:'quiet',action:null,flag:null,requiresFlag:null,blockedByFlag:null,choice:null}
    ]
  },
  TEST_CHOICE_01:{
    id:'TEST_CHOICE_01',context:'drive',title:'Test choice',chapter:-1,
    characters:['nathan','elias'],startDelay:0,
    seenFlag:'scene.TEST_CHOICE_01.seen',doneFlag:'scene.TEST_CHOICE_01.done',
    lines:[
      {speaker:'NATHAN',text:'TEST CHOICE. Pick one. It only sets a flag.',mood:'dry',action:null,flag:null,requiresFlag:null,blockedByFlag:null,choice:null},
      {speaker:'ELIAS',text:'...',mood:'quiet',action:null,flag:null,requiresFlag:null,blockedByFlag:null,
        choice:{prompt:'TEST ONLY',options:[
          {text:'Option one.',tone:'serious',flag:'test.choice.one',reply:{speaker:'NATHAN',text:'One picked.',mood:'dry'}},
          {text:'Option two.',tone:'dry',flag:'test.choice.two',reply:{speaker:'NATHAN',text:'Two picked.',mood:'dry'}}
        ]}},
      {speaker:'ELIAS',text:'Branch one line.',mood:'quiet',requiresFlag:'test.choice.one',blockedByFlag:null,flag:null,choice:null},
      {speaker:'ELIAS',text:'Branch two line.',mood:'quiet',requiresFlag:'test.choice.two',blockedByFlag:null,flag:null,choice:null},
      {speaker:'NATHAN',text:'End of test.',mood:'warm',requiresFlag:null,blockedByFlag:null,flag:null,choice:null}
    ]
  }
}
