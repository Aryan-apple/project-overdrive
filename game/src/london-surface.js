import * as T from 'three'
import {common} from './light.js'

const vertex=`
invariant gl_Position;
attribute vec3 tone;
attribute float atlasCell;
attribute float dataCell;
attribute vec2 facadeUV;
attribute float tileCell;
varying vec3 P,N,paint;
varying vec2 coord,fUV;
varying float cell,facadeCell,v008Cell;
void main(){
  P=position;N=normal;paint=tone;coord=uv;cell=atlasCell;facadeCell=dataCell;fUV=facadeUV;v008Cell=tileCell;
  vec3 eyeRelative=mat3(viewMatrix)*(P-cameraPosition);
  gl_Position=projectionMatrix*vec4(eyeRelative,1.);
}`

// Shared local lamp pool code (used by the LDN1 surface, the v004 street
// props and the Half Light hero facade). Expects varying vec3 P and uniforms
// lampShadowAtlas, lampShadowVP, lampPositionRadius, lampColourPower, dusk, lampsOn.
export const lampCode=`
uniform sampler2DShadow lampShadowAtlas;
uniform mat4 lampShadowVP[4];
uniform vec4 lampPositionRadius[8];
uniform vec4 lampColourPower[8];
float lampShadow(int slot){
  vec4 q=lampShadowVP[slot]*vec4(P,1.);
  vec3 p=q.xyz/q.w*.5+.5;
  if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
  vec2 tile=vec2(float(slot-2*(slot/2)),float(slot/2));
  vec2 uv=(tile+p.xy)*.5;
  uv=clamp(uv,tile*.5+vec2(.003),tile*.5+vec2(.497));
  return texture(lampShadowAtlas,vec3(uv,p.z-.0018));
}
vec3 pools(vec3 n){
  vec3 outLight=vec3(0.);
  for(int i=0;i<8;i++){
    vec3 delta=P-lampPositionRadius[i].xyz;
    float radius=max(1.,lampPositionRadius[i].w)*.64;
    // LampPoint is above the road. Use an elliptical light volume so its
    // height does not collapse the pavement pool before the radial falloff.
    float dist=length(vec3(delta.x,delta.y*.28,delta.z));
    float fall=pow(max(0.,1.-dist/radius),2.8);
    float floorFacing=.34+.66*max(0.,dot(n,safeNorm(-delta)));
    float sh=1.;
    float slot=lampColourPower[i].w;
    if(slot>.5){
      int si=int(slot-.5);
      sh=lampShadow(si);
    }
    outLight+=lampColourPower[i].rgb*fall*floorFacing*sh;
  }
  float dayCut=1.-.97*smoothstep(1.5,1.9,londonMode);
  return outLight*(.5+.5*dusk)*(.55+.45*lampsOn)*dayCut;
}
`
// Warm lamp highlights on wet masonry and glass. Roughness sets the lobe size
// and Lambert term, the normal map bends each brick face, lamp shadows cut it.
export const lampSpecularCode=`
vec3 lampSpecular(vec3 n,vec3 view,float rough){
  vec3 total=vec3(0.);
  float gloss=1.-rough;
  float power=mix(8.,150.,gloss);
  float k=mix(.12,2.4,gloss*gloss);
  for(int i=0;i<8;i++){
    vec3 delta=lampPositionRadius[i].xyz-P;
    float radius=max(1.,lampPositionRadius[i].w)*.64;
    float dist=length(vec3(delta.x,delta.y*.28,delta.z));
    if(dist<radius){
      float fall=pow(1.-dist/radius,2.6);
      vec3 L=delta/max(.001,length(delta));
      float nl=max(0.,dot(n,L));
      float nh=max(0.,dot(n,normalize(L+view)));
      float sh=1.;
      float slot=lampColourPower[i].w;
      if(slot>.5)sh=lampShadow(int(slot-.5));
      total+=lampColourPower[i].rgb*(fall*nl*pow(nh,power)*sh);
    }
  }
  float dayCut=1.-.97*smoothstep(1.5,1.9,londonMode);
  return total*k*(.5+.5*dusk)*(.55+.45*lampsOn)*dayCut;
}
`

const fragment=`
uniform sampler2D londonMasonry,londonData,londonTrim;
uniform sampler2D londonV008Albedo,londonV008Normal,londonV008Rough;
uniform vec4 londonV008Rect[6];
uniform float londonV008Scale[6];
uniform float londonV008HasAO;
uniform float londonFamily,lampsOn,damp;
varying vec3 P,N,paint;
varying vec2 coord,fUV;
varying float cell,facadeCell,v008Cell;
vec2 tileUV(float id,vec2 local,vec2 grid){
  // Atlas files are PNG top-down and TextureLoader flips them for WebGL UVs.
  vec2 tile=vec2(mod(id,grid.x),grid.y-1.-floor(id/grid.x));
  vec2 inner=mix(vec2(.035),vec2(.965),fract(local));
  return (tile+inner)/grid;
}
vec3 v008Alb(float k,vec2 uvM,out vec3 nTS,out float rough,out float ao,float mapRough){
  int ti=int(clamp(floor(k+.5),0.,5.));
  vec4 r=londonV008Rect[ti];
  vec2 suv=r.zw-r.xy;
  vec2 uvT=uvM*londonV008Scale[ti];
  vec2 gx=dFdx(uvT),gy=dFdy(uvT);
  vec2 auv=mix(r.xy,r.zw,fract(uvT));
  vec3 albedo=textureGrad(londonV008Albedo,auv,gx*suv,gy*suv).rgb;
  nTS=textureGrad(londonV008Normal,auv,gx*suv,gy*suv).xyz*2.-1.;
  // Roughness from albedo tone and normal tilt: drops one texture sample per
  // masonry/glass fragment while keeping painted stone vs brick response.
  float luma=dot(albedo,vec3(.299,.587,.114));
  rough=clamp(.80-.34*luma+.10*nTS.z,.32,1.);
  // District facade codes spend the authored v008 roughness page where the
  // repo already ships it; default districts keep the cheaper derivation.
  if(mapRough>.5){
    float rm=textureGrad(londonV008Rough,auv,gx*suv,gy*suv).g;
    rough=clamp(mix(rough,rm*1.06+.02,.82),.12,1.);
  }
  ao=1.;
  return albedo;
}
vec3 v008WorldNormal(vec3 n,vec3 view,float k,vec2 uvM,vec3 nTS){
  if(dot(n,view)<0.)n=-n;
  vec2 uvT=uvM*londonV008Scale[int(clamp(floor(k+.5),0.,5.))];
  vec3 dp1=dFdx(P),dp2=dFdy(P);
  vec2 du1=dFdx(uvT),du2=dFdy(uvT);
  vec3 Tt=dp1*du2.y-dp2*du1.y;
  Tt=Tt-n*dot(n,Tt);
  Tt=dot(Tt,Tt)>1.e-10?normalize(Tt):normalize(cross(n,vec3(0.,1.,0.)));
  vec3 Bt=cross(n,Tt);
  return normalize(Tt*nTS.x+Bt*nTS.y+n*max(nTS.z,.25));
}
${lampCode}
${lampSpecularCode}
// Procedural warm room behind a lit window: lamp near the ceiling, darker
// furniture band at the sill, occasional curtain. Reads as an interior, not a
// flat panel, at street distance and in close-ups.
vec3 warmRoom(float h,float bay,float sy){
  // Ceiling lamp + falloff, warm colour temperature per room, soft curtain
  // folds on one side, a blind on some windows, furniture/sill shadow and a
  // per-pane brightness spread so lit panes read as rooms, not flat cards.
  vec3 warm=mix(vec3(1.,.55,.23),vec3(1.,.80,.49),fract(h*5.73));
  warm=mix(warm,vec3(1.,.89,.70),smoothstep(.68,.96,fract(h*3.17))*.45);
  float lamp=exp(-pow((sy-.70)*3.0,2.));
  float glow=.54+.34*lamp;
  float shade=.76+.24*smoothstep(.30,.46,fract(bay*1.7+h*2.3+.18));
  float px=fract(bay);
  float side=step(.5,fract(h*9.1));
  float cx=side>.5?1.-px:px;
  float cw=.17+.15*fract(h*4.3);
  float fold=.5+.5*sin(px*41.+h*17.);
  float curtain=smoothstep(cw,cw-.045,cx)*(.58+.22*fold);
  float bh=step(.62,fract(h*6.7))*(.07+.13*fract(h*7.9));
  float blind=smoothstep(bh+.035,bh-.015,sy);
  float bright=.74+.52*fract(h*11.3);
  float vig=1.-.16*pow(abs(px-.5)*2.,3.);
  vec3 col=warm*(glow*shade*bright*vig);
  col*=mix(1.,.60,clamp(curtain,0.,1.));
  col=mix(col,col*vec3(.74,.72,.68),blind);
  return col;
}
// Cool office interior behind City and Canary glass: suspended ceiling strips,
// glazing mullions, desk-band silhouettes and per-floor brightness so the
// lobby and the upper offices read as lit rooms, not flat panels.
vec3 coolRoom(float h,float bay,float sy,float code){
  vec3 cool=mix(vec3(.72,.86,1.),vec3(.90,.95,1.),fract(h*5.13));
  cool=mix(cool,vec3(.82,.93,1.),smoothstep(.55,.92,fract(h*2.71))*.45);
  float ceiling=exp(-pow((sy-.82)*5.0,2.));
  float glow=.36+.46*ceiling;
  float band=(1.-smoothstep(.24,.36,sy))*.50;
  float px=fract(bay);
  float mull=smoothstep(.085,.0,min(px,1.-px));
  float desk=step(.48,fract(h*9.7))*(1.-smoothstep(.42,.52,sy))*smoothstep(.24,.36,sy);
  float blinds=step(.70,fract(h*6.1))*.13*smoothstep(.55,.9,sy);
  float bright=(code>2.5?.80:.68)+.26*fract(h*11.3);
  float vig=1.-.15*pow(abs(px-.5)*2.,3.);
  vec3 col=cool*(glow*(1.-band)*bright*vig);
  col*=1.-.36*mull;
  col=mix(col,col*vec3(.82,.90,1.),clamp(desk,0.,1.)*.46);
  col*=1.-blinds;
  col*=1.-.12*step(.62,fract(bay*.5+h*3.3));
  return col*1.14;
}
float emissionStrength(float encoded){
  return encoded<.5?0.:encoded<1.5?1.8:encoded<2.5?3.6:encoded<3.5?2.4:encoded<4.5?3.2:4.2;
}
void main(){
  vec3 n=normalize(N);vec3 view=normalize(eyePos-P);
  if(dot(n,view)<0.)n=-n;
  vec2 worldUV=vec2(dot(P.xz,vec2(.7071,.7071)),P.y+dot(P.xz,vec2(-.7071,.7071))*.11)*.5;
  float id=clamp(floor(cell+.5),0.,63.);
  float dataTone=clamp(floor(max(0.,facadeCell)+.5),0.,7.);
  vec3 c=paint;
  float spec=sat(coord.x);
  float emission=0.;
  float poolGain=0.;
  vec3 localLamp=pools(n);
  // London mode: 0 rainy night, 1 overcast dusk, 2 overcast day.
  float night=1.-smoothstep(.45,1.25,londonMode);
  float dayK=smoothstep(1.5,1.9,londonMode);
  float dayEm=1.-dayK;
  float nightMix=smoothstep(.35,1.05,night);
  float rWet=.78,facadeAO=1.,lampSpecGain=0.,fresGain=0.;
  float bay=fUV.x/1.45,storey=(fUV.y+.05)/3.0;
  float cellHash=hash21(vec2(floor(bay+dataTone*.37),floor(storey))+dataTone*7.3);
  // Per-vertex district code lives in the unused uv.y: 0 default, 1 Mayfair
  // edge, 2 City office, 3 Canary Wharf; ground uses 1/2/3 and 11/12/13.
  float dcode=floor(coord.y+.5);
  float glowDay=0.;
  vec3 emitCol=vec3(-1.);
  if(londonFamily<.5){
    if(v008Cell>-.5){
      vec3 nTS;float rough,ao;
      vec3 albedo=v008Alb(v008Cell,fUV,nTS,rough,ao,dcode>0.5?1.:0.);
      if(dcode>0.5){
        float bv=fract(dataTone*.47+.23*dataTone);
        albedo*=mix(vec3(1.),clamp(paint*1.22,vec3(.25),vec3(1.18)),.62);
        if(dcode<1.5){
          // Mayfair edge: restrained cream-grey Bath/Portland tone, limewash
          // lift and matte grain (desaturated so it does not read yellow).
          float g=dot(albedo,vec3(.299,.587,.114));
          albedo=mix(albedo,vec3(g)*vec3(1.03,1.01,.95),.72);
          albedo*=mix(vec3(.95,.94,.91),vec3(1.04,1.025,.99),bv);
          // v008 albedo pages are sRGB-decoded (darker than the raw trim
          // atlas); lift the stone so Mayfair reads cream, not dark grey.
          albedo*=1.42;
          nTS.xy*=1.16;
          rough=clamp(rough*.92+.05,.42,1.);
        }else if(dcode<2.5){
          // City: cool hard grey stone with stronger relief.
          float g=dot(albedo,vec3(.299,.587,.114));
          albedo=mix(albedo,vec3(g)*vec3(.86,.90,.97),.60);
          albedo*=mix(.88,1.04,fract(dataTone*.61+.17));
          albedo*=1.02;
          nTS.xy*=1.34;
          rough=clamp(rough*.94+.035,.36,1.);
        }else{
          // Canary Wharf: pale clean cool limestone cladding, not warm brick.
          float g=dot(albedo,vec3(.299,.587,.114));
          albedo=mix(albedo,vec3(g)*vec3(.90,.955,1.06),.62);
          albedo*=mix(vec3(.95,.96,.975),vec3(1.045,1.035,1.01),bv);
          albedo*=1.16;
          nTS.xy*=1.24;
          rough=clamp(rough*.90+.02,.34,1.);
        }
      }
      n=v008WorldNormal(n,view,v008Cell,fUV,nTS);
      float gloss=1.-rough;
      // Damp brickwork: darker wet base, vertical soak and rain streaks, strongest
      // on the lower storeys and under ledges. Glossy bricks take more wetness.
      float soak=exp(-max(0.,fUV.y)*.55);
      // Rain streaks, weathering patches and ground grime from cheap analytic
      // bands: no fields sample in the masonry fragment loop.
      float streak=smoothstep(.45,.86,.5+.5*sin(fUV.x*.71+dataTone*.57+sin(fUV.x*.19+dataTone)*1.4));
      float wetAmt=damp*(.20+.48*soak+.36*streak);
      float patchA=.5+.5*sin(fUV.x*.31+fUV.y*.17+dataTone*.9);
      float grime=exp(-max(0.,fUV.y)*1.25)*(.55+.45*(.5+.5*sin(fUV.x*.43+dataTone*.31)));
      float splash=exp(-max(0.,fUV.y)*4.5);
      float grimeK=dcode>2.5?.62:dcode>0.5?.84:1.;
      c=albedo*(.80+.20*ao)*(1.-.24*gloss*(.35+.65*damp));
      c*=.90+.16*patchA;
      c=mix(c,c*vec3(.63,.59,.52),clamp((grime*(.35+.65*damp)+.20*splash)*grimeK,0.,.62));
      c*=1.-.12*streak*damp*grimeK;
      spec=mix(.06,.55,gloss);
      rWet=clamp(rough-wetAmt*.46-.08*grime*damp,.05,1.);
      facadeAO=ao;
      lampSpecGain=.45+.55*gloss;
      fresGain=.24+.38*(1.-rough);
      poolGain=.56;
    }else{
      float tone=clamp(floor(id+.5),0.,7.);
      vec2 local=fUV*.52+vec2(dataTone*.37,dataTone*.11);
      vec2 auv=tileUV(tone,local,vec2(4.,2.));
      vec3 masonry=texture2D(londonMasonry,auv).rgb;
      vec4 data=texture2D(londonData,auv);
      float dirt=(data.b-.5);
      c=masonry*(.82+.18*paint)*(1.-dirt*.22);
      spec=mix(spec,.14+data.a*.66,.35);
      vec3 wet=c*(1.-.2*damp)+bounce*.035*damp;
      c=mix(c,wet,.32);
      poolGain=.52;
    }
  }else if(londonFamily<1.5){
    vec4 trim=texture2D(londonTrim,tileUV(id,fUV*.85+vec2(0.,.07),vec2(8.,8.)));
    c=trim.rgb*(.84+.16*paint);
    float tVar=fract(fUV.x*.37+dataTone*.19);
    float tGrime=exp(-max(0.,fUV.y)*1.45)*(.55+.45*smoothstep(.30,.70,tVar));
    c*=.92+.16*tVar;
    c=mix(c,c*vec3(.64,.60,.54),clamp(tGrime*(.35+.65*damp),0.,.55));
    float encoded=floor(trim.a*255./16.+.5);
    emission=emissionStrength(encoded)*mix(.06,1.,night)*dayEm;
    poolGain=.30;
    spec=.15;
    if(dcode>0.5){
      if(dcode<1.5){
        // Mayfair: desaturate the bright cream atlas trims toward cream stone,
        // keeping dark green doors and brass hardware saturated.
        float tl=dot(c,vec3(.299,.587,.114));
        float keep=(id>34.5&&id<35.5)||(id>24.5&&id<25.5)?1.:0.;
        c=mix(c,vec3(tl)*vec3(1.06,1.04,.985),smoothstep(.30,.55,tl)*.58*(1.-keep));
        c*=vec3(.995,1.0,1.005);
      }else c*=dcode>2.5?vec3(1.,1.015,1.035):vec3(.95,.975,1.02);
      float metal=(id>5.5&&id<6.5)||(id>11.5&&id<13.5)||(id>34.5&&id<35.5)?1.:0.;
      if(metal>.5){
        spec=id>34.5&&id<35.5?.78:.52;
        poolGain=dcode<1.5?.42:.48;
      }
    }
  }else if(londonFamily<2.5){
    float office=dcode>1.5?1.:0.;
    vec3 room=office>.5?coolRoom(cellHash,bay,fract(storey),dcode):warmRoom(cellHash,bay,fract(storey));
    float litThr=office>.5?mix(.004,storey<1.08?(dcode>2.5?.24:.17):(dcode>2.5?.18:.13),night):mix(.005,storey<1.05?.13:.10,night);
    float lit=step(cellHash,litThr)*dayEm;
    // Office ground-floor glass panes (glass family) show the cool lobby at day
    // as well, with the same glass-reflect + interior mix as the glow panes.
    float groundGlass=office>.5&&storey<1.08?1.:0.;
    float gmix=groundGlass>.5?mix(.80,.88,nightMix):lit;
    if(v008Cell>-.5){
      vec3 nTS;float rough,ao;
      vec3 albedo=v008Alb(v008Cell,fUV,nTS,rough,ao,dcode>0.5?1.:0.);
      n=v008WorldNormal(n,view,v008Cell,fUV,nTS);
      float fres=pow(1.-sat(dot(n,view)),4.);
      vec3 glassRefl=albedo*(office>.5?.68+.72*fres:.72+.5*fres);
      c=mix(glassRefl,room,gmix);
      rWet=mix(rough,clamp(rough-damp*.12,.08,1.),damp);
      facadeAO=ao;
      lampSpecGain=.55;
      fresGain=office>.5?.78:.5;
    }else{
      vec3 darkGlass=texture2D(londonTrim,tileUV(7.,fUV*.85+vec2(0.,.07),vec2(8.,8.))).rgb;
      c=mix(darkGlass*.72,room,gmix);
    }
    spec=mix(.5,.85,lit);
    emission=lit;
    if(groundGlass>.5){emission=mix(.36,.76,nightMix);glowDay=.14;emitCol=room;}
    poolGain=.12;
  }else if(londonFamily<4.){
    vec4 trim=texture2D(londonTrim,tileUV(id,fUV*.85+vec2(0.,.07),vec2(8.,8.)));
    float encoded=floor(trim.a*255./16.+.5);
    float strength=emissionStrength(encoded);
    float windowGlass=1.-step(.51,abs(id-8.));
    spec=.2;
    if(facadeCell<-1.5&&windowGlass>.5){
      // Cool accent strip from the placeholder generator (no longer used on
      // real chunks; kept so the fallback city still reads).
      vec3 darkGlass=texture2D(londonTrim,tileUV(7.,fUV*.85+vec2(0.,.07),vec2(8.,8.))).rgb;
      c=mix(vec3(.05,.62,.80),darkGlass*.82,dayK);
      emission=1.5*(.6+.4*cellHash)*max(.05,night)*dayEm;
    }else if(windowGlass>.5){
      if(dcode>1.5){
        // City / Canary: use the existing v008 GlassGrid page as the outer
        // glass, cool lit lobby behind the ground-floor panes and sparse cool
        // offices above. Ground floors keep a soft lobby glow in daylight.
        vec3 nTS;float gRough,gAo;
        vec3 gAlb=v008Alb(4.,fUV,nTS,gRough,gAo,1.);
        vec3 gn=v008WorldNormal(n,view,4.,fUV,nTS);
        float gfres=pow(1.-sat(dot(gn,view)),4.);
        vec3 glassRefl=gAlb*(.50+.72*gfres);
        vec3 room=coolRoom(cellHash,bay,fract(storey),dcode);
        float ground=1.-step(1.06,storey);
        float chance=dcode>2.5?.20:.14;
        float upper=step(cellHash,mix(.004,chance,night))*dayEm;
        float interior=ground>.5?mix(.80,.88,nightMix):upper;
        c=mix(glassRefl,room,interior);
        emitCol=room;
        emission=ground>.5?mix(.36,.76,nightMix):upper*.85;
        glowDay=ground>.5?.14:0.;
        spec=.62;
        rWet=clamp(gRough-damp*.14,.10,1.);
        fresGain=.24;
      }else{
        // Lit panes from the pack get a warm procedural interior; a share stay
        // dark so the facade mixes warm rooms with dark glass (~30% lit).
        // Mayfair ground-floor windows show a restrained dim interior by day.
        vec3 room=warmRoom(cellHash,bay,fract(storey));
        float lit=step(cellHash,mix(.015,storey<1.05?.58:.37,night))*dayEm;
        float mayDay=dcode>0.5&&storey<1.08?dayK*.42:0.;
        vec3 darkGlass=texture2D(londonTrim,tileUV(7.,fUV*.85+vec2(0.,.07),vec2(8.,8.))).rgb;
        c=mix(darkGlass*.78,room,max(lit,mayDay));
        emission=mix(0.,1.20,lit);
        spec=.62;
      }
    }else{
      // Lamp glass and sign faces: at midday dark glass, not a colour light.
      vec3 darkGlass=texture2D(londonTrim,tileUV(7.,fUV*.85+vec2(0.,.07),vec2(8.,8.))).rgb;
      c=mix(trim.rgb,darkGlass*.82,dayK);
      emission=strength*mix(.08,1.,night)*dayEm;
    }
    poolGain=.14;
  }else{
    // Damp London paving: slab joints, fine grain and darker wet patches.
    float gc=floor(coord.y+.5);
    c=paint*(.80-.12*damp);
    float g=texture2D(fields,P.xz*.07+.013).g;
    float fine=.5+.5*sin(P.x*.93+P.z*.71+sin(P.x*.37+P.z*.53)*1.3);
    float dampPatch=smoothstep(.38,.7,g);
    c*=.78+.26*g+.16*fine;
    c*=1.-.20*dampPatch*damp;
    if(gc<.5){
      vec2 jf=abs(fract(P.xz*vec2(1.12,.94))-.5);
      float joint=1.-smoothstep(.455,.492,max(jf.x,jf.y));
      c*=1.-.30*joint;
      poolGain=.66;
      spec=.3+.4*damp;
    }else{
      // Coded pavement/kerb: Mayfair York stone flags, City hard granite
      // slabs, Canary pale plaza slabs. Wet response stays on damp + pools +
      // specular; the slab pattern is derived from world position.
      float kerb=step(10.5,gc);
      float pc=kerb>.5?gc-10.:gc;
      if(kerb>.5){
        float kj=1.-smoothstep(.465,.495,abs(fract(coord.x*1.05)-.5));
        c*=.93+.10*sin(floor(coord.x*1.05)*2.3);
        c*=1.-.34*kj;
        if(pc<1.5)c*=vec3(1.12,1.045,.89);
        poolGain=.62;
        spec=.30+.35*damp;
      }else if(pc<1.5){
        vec2 q=vec2(P.x*.70+floor(P.z*.58)*.37,P.z*.58);
        vec2 jf=abs(fract(q)-.5);
        float joint=smoothstep(.455,.492,max(jf.x,jf.y));
        c*=.88+.12*sin(floor(q.x)*2.7+floor(q.y)*4.1);
        c*=1.-.32*joint;
        c=mix(c,c*vec3(.72,.64,.50),joint*.10*(.4+.6*damp));
        c*=vec3(1.12,1.045,.89);
        poolGain=.62;
        spec=.28+.35*damp;
      }else if(pc<2.5){
        vec2 q=P.xz*vec2(.76,1.16);
        vec2 jf=abs(fract(q)-.5);
        float joint=smoothstep(.468,.495,max(jf.x,jf.y));
        c*=.90+.10*fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453);
        c*=1.-.38*joint;
        poolGain=.60;
        spec=.34+.38*damp;
      }else{
        vec2 q=P.xz*.62;
        vec2 jf=abs(fract(q)-.5);
        float joint=smoothstep(.470,.495,max(jf.x,jf.y));
        c*=.93+.07*fract(sin(dot(floor(q),vec2(7.31,19.17)))*2718.28);
        c*=1.-.28*joint;
        c*=1.-.07*(1.-smoothstep(.0,.03,abs(fract(P.x*.155+.21)-.5)));
        poolGain=.64;
        spec=.32+.34*damp;
      }
    }
  }
  vec3 emissionColor=c;
  if(emitCol.x>=0.)emissionColor=emitCol;
  if(lampSpecGain>0.)c+=lampSpecular(n,view,rWet)*lampSpecGain*facadeAO;
  if(fresGain>0.){
    float fres=pow(1.-sat(dot(n,view)),5.);
    c+=bounce*fres*fresGain*mix(.25,1.,damp);
  }
  float sh=surfaceLight(P,n);
  float nl=max(0.,dot(n,sun));
  float shine=pow(max(0.,dot(normalize(view+sun),n)),mix(36.,112.,spec));
  c*=ambientLight(n,P)+(nl+.12)*sh*keyLight;
  c+=localLamp*poolGain;
  c+=spec*(sh*shine*keyLight+.19*shine*bounce);
  if(emission>.0)c+=emissionColor*emission*(.9+.1*lampsOn)*(dayEm+glowDay*dayK);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

let v008=null
const v008Materials=new Set()
function applyV008(m){
  const u=m.uniforms
  u.londonV008Albedo.value=v008?v008.albedo:null
  u.londonV008Normal.value=v008?v008.normal:null
  u.londonV008Rough.value=v008?v008.rough:null
  u.londonV008Rect.value=v008?v008.rects:Array.from({length:6},()=>new T.Vector4(0,0,1,1))
  u.londonV008Scale.value=v008?v008.scales:new Array(6).fill(.5)
  u.londonV008HasAO.value=v008&&v008.hasAO?1:0
}
export function setLondonV008(v){
  const prev=v008
  v008=v&&v.albedo&&v.normal&&v.roughness&&v.tiles?{
    albedo:v.albedo,normal:v.normal,rough:v.roughness,
    rects:v.tiles.map(t=>new T.Vector4(...t.contentRectUV)),
    scales:v.tiles.map(t=>1/t.tileMetres),
    hasAO:!!v.hasAO,
  }:null
  for(const m of v008Materials)applyV008(m)
  return prev
}
export function londonV008State(){return v008}

export function londonMaterial(uniforms,family,atlases){
  const m=new T.ShaderMaterial({
    vertexShader:common+vertex,
    fragmentShader:common+fragment,
    uniforms:{...uniforms,londonMasonry:{value:atlases.masonry},londonData:{value:atlases.data},londonTrim:{value:atlases.trim},lampShadowAtlas:uniforms.lampShadowAtlas,lampShadowVP:uniforms.lampShadowVP,lampPositionRadius:uniforms.lampPositionRadius,lampColourPower:uniforms.lampColourPower,londonMode:uniforms.londonMode??{value:0},londonFamily:{value:family},
      londonV008Albedo:{value:v008?v008.albedo:null},londonV008Normal:{value:v008?v008.normal:null},londonV008Rough:{value:v008?v008.rough:null},
      londonV008Rect:{value:v008?v008.rects:Array.from({length:6},()=>new T.Vector4(0,0,1,1))},
      londonV008Scale:{value:v008?v008.scales:new Array(6).fill(.5)},
      londonV008HasAO:{value:v008&&v008.hasAO?1:0}},
    defaultAttributeValues:{tileCell:[-1]},
    side:T.DoubleSide,
  })
  m.name=['London masonry','London trim','London glass','London glow'][family]||'London surface'
  m.userData.own=false
  v008Materials.add(m)
  return m
}

// Half Light hero facade: the original v001 Half Light front mesh (painted
// windows, lettering, panelled doors) with the authored hero colour, normal
// and roughness maps sampled through its source UVs. The map files are the
// existing pack textures (manifest.textures.half_light_*), no new art.
const heroVertex=`
varying vec3 P,N;
varying vec2 vUv;
void main(){
  P=position;N=normal;vUv=uv;
  vec3 eyeRelative=mat3(viewMatrix)*(P-cameraPosition);
  gl_Position=projectionMatrix*vec4(eyeRelative,1.);
}`
const heroDecl=`
uniform sampler2D halfColor,halfNormal,halfRough;
uniform float lampsOn,damp;
varying vec3 P,N;
varying vec2 vUv;
`
const heroFragment=`
void main(){
  vec3 n=normalize(N),view=normalize(eyePos-P);
  if(dot(n,view)<0.)n=-n;
  // Build a tangent frame from screen-space derivatives of position and UV.
  vec3 dp1=dFdx(P),dp2=dFdy(P);
  vec2 du1=dFdx(vUv),du2=dFdy(vUv);
  vec3 T=dp1*du2.y-dp2*du1.y;
  T=T-n*dot(n,T);
  T=dot(T,T)>1.e-10?normalize(T):normalize(cross(n,vec3(0.,1.,0.)));
  vec3 B=cross(n,T);
  vec3 nm=texture2D(halfNormal,vUv).xyz*2.-1.;
  vec3 wn=normalize(T*nm.x+B*nm.y+n*max(nm.z,.25));
  vec3 albedo=texture2D(halfColor,vUv).rgb;
  float rough=clamp(texture2D(halfRough,vUv).g,0.,1.);
  vec3 local=pools(wn);
  float sh=surfaceLight(P,wn);
  float nl=max(0.,dot(wn,sun));
  float wet=clamp(1.-rough+.22*damp,0.,1.);
  // Damp stone and paint: darker diffuse, glossy lamp highlights.
  vec3 base=albedo*(1.-.16*wet*(.4+.6*damp));
  vec3 c=base*(ambientLight(wn,P)+(nl+.12)*sh*keyLight+bounce*.07);
  c+=base*local*1.85;
  c+=mix(vec3(.95,.96,1.),albedo,.55)*local*wet*(.45+.55*lampsOn);
  c+=lampSpecular(wn,view,mix(rough,.12,damp*.5))*(.35+.65*(1.-rough))*(.5+.5*damp);
  float fres=pow(1.-sat(dot(wn,view)),4.);
  c+=base*bounce*fres*wet*.6;
  gl_FragColor=vec4(aerial(c,P),1.);
}`
export function londonHeroMaterial(uniforms,textures){
  const m=new T.ShaderMaterial({
    vertexShader:heroVertex,
    fragmentShader:common+heroDecl+lampCode+lampSpecularCode+heroFragment,
    uniforms:{...uniforms,londonMode:uniforms.londonMode??{value:0},halfColor:{value:textures.half_light_color},halfNormal:{value:textures.half_light_normal},halfRough:{value:textures.half_light_rough}},
    side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  })
  m.name='London Half Light hero facade'
  m.userData.own=false
  return m
}

// Hero glow pieces (lantern glass, lit sign faces) are flat emissive in the
// source GLB: tone colour drives a warm lamp or sign emission.
const heroGlowVertex=`
attribute vec3 tone;
varying vec3 P,tint;
void main(){
  P=position;tint=tone;
  vec3 eyeRelative=mat3(viewMatrix)*(P-cameraPosition);
  gl_Position=projectionMatrix*vec4(eyeRelative,1.);
}`
const heroGlowFragment=`
uniform float lampsOn;
varying vec3 P,tint;
void main(){
  float strength=tint.b<.8?3.0:1.7;
  float dayDim=mix(1.,.08,smoothstep(.5,1.3,londonMode))*(1.-.96*smoothstep(1.5,1.9,londonMode));
  vec3 c=tint*strength*(.80+.20*lampsOn)*dayDim;
  gl_FragColor=vec4(aerial(c,P),1.);
}`
export function londonHeroGlowMaterial(uniforms){
  const m=new T.ShaderMaterial({
    vertexShader:heroGlowVertex,
    fragmentShader:common+heroGlowFragment,
    uniforms:{...uniforms,londonMode:uniforms.londonMode??{value:0}},
    side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  })
  m.name='London Half Light hero glow'
  m.userData.own=false
  return m
}
