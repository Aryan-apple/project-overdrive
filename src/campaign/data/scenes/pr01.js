// PR-01 The Last Stunt: canon intro, drive-and-talk and outro scenes.
// Text source: STORY_BIBLE.md section 5 and MISSION_DESIGN.md section 5 PR-01.
// Canon has beats for PR-01, not quoted dialogue lines. Lines below use the
// canon sentences and order; see the M2-T3 report for what was adapted.
// Shots are placeholder staging on the stand-in street (Half Light feel).
// Camera: position and lookAt in metres, focalLength in mm (36 mm sensor),
// duration in seconds, letterbox on/off, dof = {focus (m), blurPx, rackFrom}.
// M2-T4 cast: canon PR-01 is at the Docklands film set with Elias (stunt
// driver/coordinator) and Isabella (lead actress) beside the red coupé;
// Daniel is not in PR-01. Roles: player = Elias, passenger = Isabella.
// speaker = the character of the current line. line.cast overrides position,
// facing or visibility for that line (for example the taxi in the outro).
const SHOT=(id,duration,position,lookAt,focalLength,dof,props=[])=>({id,duration,position,lookAt,focalLength,letterbox:true,dof,props})
const CAST=(player,passenger)=>({player,passenger})

export const scenes={
  PR01_INTRO_01:{
    id:'PR01_INTRO_01',context:'cutscene',title:'PR-01 The Last Stunt',chapter:0,
    location:'Docklands film set',standIn:true,
    characters:['elias','isabella'],
    cast:CAST(
      {id:'elias',position:[-2.1,0,1.4],facing:1.45},
      {id:'isabella',position:[1.2,0,1.5],facing:-1.6}
    ),
    purpose:'Isabella insists on driving the shot herself. Elias argues, then agrees to coach her.',
    seenFlag:'scene.PR01_INTRO_01.seen',doneFlag:'scene.PR01_INTRO_01.done',skipFlag:'scene.PR01_INTRO_01.skipped',
    lines:[
      {speaker:'ISABELLA',text:'I am driving the shot myself.',mood:'tense',action:'Isabella stands beside the red coupé. Night. Rain.'},
      {speaker:'ELIAS',text:'No. The gantry falls right behind the car.',mood:'tense',action:'Elias argues. Then he agrees to coach her.'},
      {speaker:'ISABELLA',text:'Then coach me. I drive, you tell me where.',mood:'warm'},
      {speaker:'ELIAS',text:'Through the warehouse, between the crates, stop in the light.',mood:'quiet'}
    ],
    shots:[
      SHOT('intro-01-wide',4.2,[8.5,2.3,8.5],[-1.5,1.8,-5.5],28,{focus:18,blurPx:0}),
      SHOT('intro-02-coupe',4.4,[3.4,1.45,4.4],[0,0.9,-0.4],45,{focus:5,blurPx:6}),
      SHOT('intro-03-low',4.2,[-3.2,0.8,3.6],[0,0.8,0],50,{focus:4,blurPx:7}),
      SHOT('intro-04-stage',4.6,[2.2,3.4,8.2],[6,1.9,-4.5],35,{focus:16,blurPx:4,rackFrom:22},['stage'])
    ]
  },
  PR01_DRIVE_01:{
    id:'PR01_DRIVE_01',context:'drive',title:'PR-01 The Last Stunt',chapter:0,
    location:'Docklands film set',standIn:true,autoAdvance:true,
    characters:['elias','isabella'],
    // Isabella drives the red coupé; Elias coaches on the radio. The live
    // stage window shows the driver at the car, not a radio speaker figure.
    cast:CAST({id:'isabella',position:[0.55,0,1.35],facing:2.6},null),
    liveShot:SHOT('drive-talk-car',4,[2.6,1.35,4.2],[0.3,0.95,1.0],50,{focus:6,blurPx:0}),
    purpose:'Coach radio during the stand-in time trial. Runs beside the sim. Not a cutscene.',
    seenFlag:'scene.PR01_DRIVE_01.seen',doneFlag:'scene.PR01_DRIVE_01.done',skipFlag:'scene.PR01_DRIVE_01.skipped',
    lines:[
      {speaker:'ELIAS',text:'Through the warehouse. Between the crates.',mood:'quiet'},
      {speaker:'ISABELLA',text:'I see the pool of light.',mood:'tense'},
      {speaker:'ELIAS',text:'Stay off the brakes. Stop in the light.',mood:'quiet'}
    ]
  },
  PR01_OUTRO_01:{
    id:'PR01_OUTRO_01',context:'cutscene',title:'PR-01 The Last Stunt',chapter:0,
    location:'Docklands film set, hidden bay',standIn:true,
    characters:['elias','isabella'],
    cast:CAST(
      {id:'elias',position:[-1.6,0,1.35],facing:1.55},
      {id:'isabella',position:[1.1,0,1.35],facing:-1.55}
    ),
    purpose:'The camera is still recording. Isabella wants the police. Elias takes the blame and sends her away.',
    seenFlag:'scene.PR01_OUTRO_01.seen',doneFlag:'scene.PR01_OUTRO_01.done',skipFlag:'scene.PR01_OUTRO_01.skipped',
    lines:[
      {speaker:'ISABELLA',text:'The camera in the car is still recording. I have the memory card.',mood:'tense'},
      {speaker:'ISABELLA',text:'I am giving it to the police.',mood:'tense'},
      {speaker:'ELIAS',text:'No. The production needs a name to blame. Give it my name.',mood:'quiet'},
      {speaker:'ELIAS',text:'The shot was mine. I drove too fast.',mood:'quiet'},
      {speaker:null,action:'Elias sends Isabella away in a taxi. He stays.',cast:{passenger:{position:[-4.9,0,2.5],facing:-1.2}}},
      {speaker:null,action:'Police lights reach the gate. A man in a long coat watches from the far end of the bay, for one second.',cast:{passenger:{visible:false}}}
    ],
    shots:[
      SHOT('outro-01-bay',4.2,[8,2.1,8.2],[4.5,1.2,-3],32,{focus:18,blurPx:0},['crates']),
      SHOT('outro-02-close',4.2,[2.7,1.2,3.3],[0,0.85,0],50,{focus:4,blurPx:7}),
      SHOT('outro-03-side',4.4,[-3.4,1.4,2.8],[0,1,0],55,{focus:4,blurPx:7}),
      SHOT('outro-04-low',4.2,[0.7,0.6,3.7],[0,0.9,0],40,{focus:4.5,blurPx:6}),
      SHOT('outro-05-taxi',4.6,[-3.4,1.6,6.4],[-3.6,0.9,1.8],35,{focus:6,blurPx:4},['taxi']),
      SHOT('outro-06-gate',5,[7.6,3.3,9.6],[-1,1.1,-1],28,{focus:20,blurPx:0},['taxi','police'])
    ]
  }
}
export const shots=Object.fromEntries(Object.entries(scenes).filter(([,s])=>Array.isArray(s.shots)).map(([id,s])=>[id,s.shots]))
