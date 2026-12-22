import * as T from 'three'
import {common} from './light.js'

const vertex=`
invariant gl_Position;
attribute vec3 tone;
attribute float atlasCell;
attribute float dataCell;
attribute vec2 facadeUV;
varying vec3 P,N,paint;
varying vec2 coord,fUV;
varying float cell,facadeCell;
void main(){
  P=position;N=normal;paint=tone;coord=uv;cell=atlasCell;facadeCell=dataCell;fUV=facadeUV;
  vec3 eyeRelative=mat3(viewMatrix)*(P-cameraPosition);
  gl_Position=projectionMatrix*vec4(eyeRelative,1.);
}`

const fragment=`
uniform sampler2D londonMasonry,londonData,londonTrim;
uniform sampler2DShadow lampShadowAtlas;
uniform mat4 lampShadowVP[4];
uniform vec4 lampPositionRadius[8];
uniform vec4 lampColourPower[8];
uniform float londonFamily,lampsOn,damp;
varying vec3 P,N,paint;
varying vec2 coord,fUV;
varying float cell,facadeCell;
vec2 tileUV(float id,vec2 local,vec2 grid){
  // Atlas files are PNG top-down and TextureLoader flips them for WebGL UVs.
  vec2 tile=vec2(mod(id,grid.x),grid.y-1.-floor(id/grid.x));
  vec2 inner=mix(vec2(.035),vec2(.965),fract(local));
  return (tile+inner)/grid;
}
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
  return outLight*(.5+.5*dusk)*(.55+.45*lampsOn);
}
// Procedural warm room behind a lit window: lamp near the ceiling, darker
// furniture band at the sill, occasional curtain. Reads as an interior, not a
// flat panel, at street distance and in close-ups.
vec3 warmRoom(float h,float bay,float sy){
  vec3 warm=mix(vec3(1.,.58,.25),vec3(1.,.80,.50),fract(h*5.73));
  float lamp=exp(-pow((sy-.70)*3.1,2.));
  float glow=.58+.34*lamp;
  float shelf=.84+.16*smoothstep(.30,.46,fract(bay*1.7+h*2.3+.18));
  float curtain=step(.80,fract(bay+h*3.7));
  return warm*glow*mix(1.,.68,curtain)*shelf;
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
  float bay=fUV.x/1.45,storey=(fUV.y+.05)/3.0;
  float cellHash=hash21(vec2(floor(bay+dataTone*.37),floor(storey))+dataTone*7.3);
  vec3 room=warmRoom(cellHash,bay,fract(storey));
  if(londonFamily<.5){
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
  }else if(londonFamily<1.5){
    vec4 trim=texture2D(londonTrim,tileUV(id,fUV*.85+vec2(0.,.07),vec2(8.,8.)));
    c=trim.rgb*(.84+.16*paint);
    float encoded=floor(trim.a*255./16.+.5);
    emission=emissionStrength(encoded);
    poolGain=.28;
    spec=.15;
  }else if(londonFamily<2.5){
    vec3 darkGlass=texture2D(londonTrim,tileUV(7.,fUV*.85+vec2(0.,.07),vec2(8.,8.))).rgb;
    float lit=step(cellHash,storey<1.05?.13:.10);
    c=mix(darkGlass*.72,room,lit);
    spec=mix(.5,.85,lit);
    emission=lit;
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
      c=vec3(.05,.62,.80);
      emission=1.5*(.6+.4*cellHash);
    }else if(windowGlass>.5){
      // Lit panes from the pack get a warm procedural interior; a share stay
      // dark so the facade mixes warm rooms with dark glass (~30% lit).
      float lit=step(cellHash,storey<1.05?.58:.37);
      vec3 darkGlass=texture2D(londonTrim,tileUV(7.,fUV*.85+vec2(0.,.07),vec2(8.,8.))).rgb;
      c=mix(darkGlass*.78,room,lit);
      emission=mix(0.,1.15,lit);
      spec=.62;
    }else{
      c=trim.rgb;
      emission=strength;
    }
    poolGain=.14;
  }else{
    // Damp London paving: slab joints, fine grain and darker wet patches.
    c=paint*(.80-.12*damp);
    float g=texture2D(fields,P.xz*.07+.013).g;
    float fine=texture2D(fields,P.xz*.9+.21).b;
    float dampPatch=smoothstep(.38,.7,g);
    c*=.78+.26*g+.16*fine;
    c*=1.-.20*dampPatch*damp;
    vec2 jf=abs(fract(P.xz*vec2(1.12,.94))-.5);
    float joint=1.-smoothstep(.455,.492,max(jf.x,jf.y));
    c*=1.-.30*joint;
    poolGain=.66;
    spec=.3+.4*damp;
  }
  vec3 emissionColor=c;
  float sh=surfaceLight(P,n);
  float nl=max(0.,dot(n,sun));
  float shine=pow(max(0.,dot(normalize(view+sun),n)),mix(36.,112.,spec));
  c*=ambientLight(n,P)+(nl+.12)*sh*keyLight;
  c+=localLamp*poolGain;
  c+=spec*(sh*shine*keyLight+.19*shine*bounce);
  if(emission>.0)c+=emissionColor*emission*(.9+.1*lampsOn);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

export function londonMaterial(uniforms,family,atlases){
  const m=new T.ShaderMaterial({
    vertexShader:common+vertex,
    fragmentShader:common+fragment,
    uniforms:{...uniforms,londonMasonry:{value:atlases.masonry},londonData:{value:atlases.data},londonTrim:{value:atlases.trim},lampShadowAtlas:uniforms.lampShadowAtlas,lampShadowVP:uniforms.lampShadowVP,lampPositionRadius:uniforms.lampPositionRadius,lampColourPower:uniforms.lampColourPower,londonFamily:{value:family}},
    side:T.DoubleSide,
  })
  m.name=['London masonry','London trim','London glass','London glow'][family]||'London surface'
  m.userData.own=false
  return m
}
