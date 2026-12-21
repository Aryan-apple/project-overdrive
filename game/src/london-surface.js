import * as T from 'three'
import {common} from './light.js'

const vertex=`
invariant gl_Position;
attribute vec3 tone;
attribute float atlasCell;
varying vec3 P,N,paint;
varying vec2 coord;
varying float cell;
void main(){
  P=position;N=normal;paint=tone;coord=uv;cell=atlasCell;
  vec3 eyeRelative=mat3(viewMatrix)*(P-cameraPosition);
  gl_Position=projectionMatrix*vec4(eyeRelative,1.);
}`

const fragment=`
uniform sampler2D londonMasonry,londonData,londonTrim;
uniform sampler2DShadow lampShadowAtlas;
uniform mat4 lampShadowVP[4];
uniform vec4 lampPositionRadius[8];
uniform vec4 lampColourPower[8];
uniform vec4 lampShadowSlot[2];
uniform float londonFamily,lampsOn,damp;
varying vec3 P,N,paint;
varying vec2 coord;
varying float cell;
vec2 tileUV(float id,vec2 local,vec2 grid){
  vec2 tile=vec2(mod(id,grid.x),floor(id/grid.x));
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
    float radius=max(1.,lampPositionRadius[i].w);
    float dist=length(delta);
    float fall=pow(max(0.,1.-dist/radius),2.);
    float floorFacing=.34+.66*max(0.,dot(n,safeNorm(-delta)));
    float sh=1.;
    float slot=lampColourPower[i].w;
    if(slot>.5){
      int si=int(slot-.5);
      sh=lampShadow(si);
    }
    outLight+=lampColourPower[i].rgb*fall*floorFacing*sh;
  }
  return outLight*(.46+.54*dusk)*(.45+.55*lampsOn);
}
void main(){
  vec3 n=normalize(N);vec3 view=normalize(eyePos-P);
  if(dot(n,view)<0.)n=-n;
  vec2 worldUV=vec2(dot(P.xz,vec2(.7071,.7071)),P.y+dot(P.xz,vec2(-.7071,.7071))*.11)*.5;
  float id=clamp(floor(cell+.5),0.,63.);
  vec3 c=paint;
  float spec=sat(coord.x);
  float emission=0.;
  if(londonFamily<.5){
    float tone=clamp(floor(id+.5),0.,7.);
    vec2 auv=tileUV(tone,worldUV,vec2(4.,2.));
    vec3 masonry=texture2D(londonMasonry,auv).rgb;
    vec4 data=texture2D(londonData,auv);
    float dirt=(data.b-.5);
    c=masonry*(.72+.28*paint)*(1.-dirt*.17);
    spec=mix(spec,.12+data.a*.68,.35);
    vec3 wet=c*(1.-.24*damp)+bounce*.027*damp;
    c=mix(c,wet,.28);
    c+=pools(n)*smoothstep(-.2,3.4,P.y);
  }else if(londonFamily<1.5){
    vec2 auv=tileUV(id,worldUV,vec2(8.,8.));
    vec4 trim=texture2D(londonTrim,auv);
    c=trim.rgb;
    emission=trim.a;
    c+=pools(n)*smoothstep(-.2,3.4,P.y);
  }else if(londonFamily<2.5){
    // Dark panes retain a cool wet specular edge; the packed R channel is
    // the pane mask and B carries grime/roughness.
    vec4 mask=texture2D(londonData,tileUV(0.,worldUV,vec2(4.,2.)));
    vec3 trim=texture2D(londonTrim,tileUV(id,worldUV,vec2(8.,8.))).rgb;
    float pane=mask.r;
    float fresnel=pow(1.-sat(dot(n,view)),4.);
    c=mix(paint,trim,pane)*(.68+.24*mask.b)+vec3(.025,.045,.062)*fresnel;
    spec=mix(.34,.9,mask.a);
    c+=pools(n)*.17;
  }else if(londonFamily<4.){
    vec4 mask=texture2D(londonData,tileUV(0.,worldUV,vec2(4.,2.)));
    vec4 trim=texture2D(londonTrim,tileUV(id,worldUV,vec2(8.,8.)));
    float lit=max(mask.g,.68);
    spec=mix(.08,.7,mask.a);
    c=trim.rgb;
    emission=lit;
  }else{
    c=paint*(.82-.16*damp);
    c+=pools(n)*smoothstep(-.4,1.5,P.y);
  }
  float sh=surfaceLight(P,n);
  float nl=max(0.,dot(n,sun));
  float shine=pow(max(0.,dot(normalize(view+sun),n)),mix(36.,112.,spec));
  c*=ambientLight(n,P)+(nl+.12)*sh*keyLight;
  c+=spec*(sh*shine*keyLight+.19*shine*bounce);
  if(emission>.0)c+=paint*emission*(londonFamily>2.5&&londonFamily<4.?2.2:1.25)*(.65*dusk+.35*lampsOn);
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
