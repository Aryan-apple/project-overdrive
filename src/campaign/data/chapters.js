// Canon chapters. Source: STORY_BIBLE.md, MISSION_DESIGN.md section 3.
export const chapters=[
  {id:0,key:'prologue',name:'Prologue',requiresFlag:null,missions:['PR-01'],next:1},
  {id:1,key:'london',name:'London',requiresFlag:'prologue_done',missions:['L-01','L-02','L-03','L-04','L-05','L-06','L-07','L-08'],doneFlag:'london_done',next:2},
  {id:2,key:'paris',name:'Paris',requiresFlag:'london_done',missions:['PA-01','PA-02','PA-03','PA-04','PA-05','PA-06'],doneFlag:'paris_done',next:3},
  {id:3,key:'italy',name:'Italy',requiresFlag:'paris_done',missions:['IT-01','IT-02','IT-03','IT-04','IT-05','IT-06A','IT-06B'],doneFlag:'italy_done',next:null}
]
