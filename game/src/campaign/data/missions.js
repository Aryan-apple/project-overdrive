// Canon campaign records. Source: MISSION_DESIGN.md sections 3-5, STORY_BIBLE.md.
// M2-T1: metadata only for canon missions; gameplay is null until a mission task
// fills it. TEST-01 lives in data/test-mission.js and is not canon.
const m=(id,chapter,name,type,place,next,extra={})=>({
  id,chapter,name,type,place,next,
  car:null,map:'passo-sera',gameplay:null,standIn:false,
  checkpoints:[],failRules:[],flagsOnStart:[],flagsOnSuccess:[],reward:null,
  scenes:[],outro:null,driveTalk:null,
  ...extra
})
export const missions=[
  m('PR-01',0,'The Last Stunt','story_drive','Docklands film set','L-01',{
    flagsOnSuccess:['prologue_done'],
    // M2-T2/M2-T3 STAND-IN: the existing STRADA time trial on Passo Sera and
    // the Half Light street stage stand in for the Docklands prologue until
    // the London map exists. Replace gameplay and scenes here; not final.
    standIn:true,
    gameplay:{kind:'trial',startDistance:0,targetTime:900,standIn:true},
    failRules:['time_over','car_disabled'],
    scenes:['PR01_INTRO_01'],
    outro:'PR01_OUTRO_01',
    driveTalk:'PR01_DRIVE_01'
  }),
  m('L-01',1,'Closing Time','story_drive','The Half Light, north London','L-02'),
  m('L-02',1,'Nine Drivers','race','Rail yard and docks','L-03',{car:'ashcroft_gt',targetPlace:2,laps:3,checkpointCount:18,flagsOnSuccess:['l02.qualified']}),
  m('L-03',1,'The Handover','delivery','West London to the City','L-04',{failRules:['cargo_destroyed','time_out']}),
  m('L-04',1,'Garage Rules','time_trial','Daniel\'s garage','L-05'),
  m('L-05',1,'Dockside','race_rescue','Docklands','L-06',{flagsOnSuccess:['marco.respect']}),
  m('L-06',1,'The Long Way Round','tail','Police impound to Camden','L-07',{flagsOnSuccess:['chloe.trustsElias']}),
  m('L-07',1,'Canary Wharf','escape','Canary Wharf','L-08'),
  m('L-08',1,'Proof','story_drive','Adrian\'s yard','PA-01',{flagsOnSuccess:['london_done','nathan.leakKnown']}),
  m('PA-01',2,'Crossing','story_drive','Paris ring road','PA-02'),
  m('PA-02',2,'Maison Éternelle','precision','Hotel to the venue','PA-03'),
  m('PA-03',2,'The List','heist_drive','Maison Éternelle','PA-04'),
  m('PA-04',2,'Bridges','pursuit','The Seine','PA-05'),
  m('PA-05',2,'The Relic','story_drive','Paris safe house','PA-06',{flagsOnSuccess:['nathan_suspected','relic_held']}),
  m('PA-06',2,'The Fall','escape','Maison Éternelle, Paris','IT-01',{flagsOnSuccess:['paris_done']}),
  m('IT-01',3,'Arrival','story_drive','Naples to the coast','IT-02'),
  m('IT-02',3,'The Villa','heist_drive','Moretti\'s villa','IT-03'),
  m('IT-03',3,'Amalfi Run','escape','Amalfi Coast','IT-04'),
  m('IT-04',3,'The Offer','story_drive','Coast terrace','IT-05'),
  m('IT-05',3,'The Relic of St Andrews','heist_drive','Villa vault',{choice:['IT-06A','IT-06B']},{flagsOnSuccess:['italy_done','relic_held']}),
  m('IT-06A',3,'The Sacrifice','choice','Coast road',null,{ending:'A',flagsOnStart:['nathan_confessed'],flagsOnSuccess:['isabella_saved','ending_a']}),
  m('IT-06B',3,'The Last Drive','choice','Coast road',null,{ending:'B',canonicalEnding:true,flagsOnStart:['nathan_confessed'],flagsOnSuccess:['isabella_saved','ending_b']})
]
// L-05 sets marco.respect (narrative matrix); L-08 sets nathan.leakKnown.
export const missionMap=new Map(missions.map(x=>[x.id,x]))
