// Passageways sit at the face centers of a repeating cube. Use the same
// dimensions for camera crossings and rays looking into adjacent spaces.
export const foldMode = 10;
const span = 48;
const radius = 7;

const exits = [2, 3, 1];

export function cross(room: number, from: number[], to: number[]) {
  for (let axis = 0; axis < 3; axis++) {
    const cell = Math.round(from[axis] / span);
    const step = Math.round(to[axis] / span) - cell;
    if (!step) continue;
    // Test the point on the plane, even if a boosted step ends past the rim.
    const t =
      ((cell + step * 0.5) * span - from[axis]) / (to[axis] - from[axis]);
    const offset = (i: number) => {
      const value = from[i] + t * (to[i] - from[i]);
      return value - span * Math.round(value / span);
    };
    if (Math.hypot(offset((axis + 1) % 3), offset((axis + 2) % 3)) < radius)
      return (room + step * exits[axis] + 4) % 4;
  }
  return room;
}

export const fold = `
uniform int room;
const float span=${span}.0;
const float radius=${radius}.0;

vec3 cellPosition(vec3 p){return mod(p+span*.5,span)-span*.5;}

float ether(vec3 d) {
  vec2 p=d.xy+d.z*vec2(.27,.46);
  float haze=cloud(2.8*p+vec2(.02*time,0));
  float filament=cloud(p*vec2(3.,11.)+haze*1.6-time*.028);
  float lane=abs(d.y-.23*d.x+.35*haze-.22);
  float dust=pow(filament,3.)*(.38+3.6*exp(-lane*6.));
  return dust+stars(p)+stars(p*1.7)*.55;
}

// Two banks of cut, floating slabs curl around the route as you approach.
float canyon(vec3 o,vec3 d,float fold){
  float t=.6;
  float farLight=.13+.16*fold+(.09+.26*fold)*ether(d);
  for(int i=0;i<88;i++){
    vec3 p=o+t*d;
    float bend=(.014+.046*fold)*p.z+.16*sin(.13*p.z+.25*time);
    p.xy=rot(bend)*p.xy;
    p.y=abs(mod(p.y+24.,48.)-24.);
    vec2 lot=floor(p.xz/3.);
    vec2 q=mod(p.xz,3.)-1.5;
    float seed=rand(lot);
    float height=6.5+8.*seed+.42*sin(time*.45+lot.x+.7*lot.y);
    float width=.36+.93*rand(lot+3.);
    float cut=p.y-height-.64*q.x-.32*q.y;
    vec3 delta=vec3(abs(q)-vec2(width,1.36),-cut);
    float gap=max(delta.x,max(delta.y,delta.z));
    if(gap<.01+t*.0006 && gap>-.2){
      float face=delta.x>delta.y?.095:.008;
      if(delta.z>=max(delta.x,delta.y))face=.06+.26*seed;
      // Fine luminous channels continue up each cut face and across its cap.
      vec2 uv=delta.z>=max(delta.x,delta.y)?q:vec2(delta.x>delta.y?q.y:q.x,cut);
      vec2 groove=abs(fract(uv*vec2(3.,.47))-.5);
      float trace=exp(-groove.x*22.);
      float pulse=pow(.5+.5*cos(uv.y*2.1-time*1.6+seed*18.),7.);
      face+=(.26+.52*fold)*(trace*(.38+pulse)+.57*exp(-groove.y*54.));
      float seam=abs(cut-.26);
      float glint=exp(-abs(cut-2.-sin(time*.38+seed*6.))*13.);
      face+=.75*exp(-seam*38.)+.27*glint;
      face+=.64*exp(-abs(delta.x-delta.y)*24.);
      return mix(face,farLight,smoothstep(9.,59.,t));
    }
    float edge=1.5-max(abs(q.x),abs(q.y));
    t+=max(.06,max(5.-p.y,min(edge+.12,abs(gap))))*.62;
    if(t>78.)break;
  }
  return farLight;
}

float aperture(vec2 p,float f){
  float r=length(p);
  float edge=abs(r-1.);
  float a=atan(p.y,p.x);
  float arc=pow(.5+.5*cos(a+time*.23+.2),3.);
  float v=exp(-edge*6.)*(.11+.52*arc)+(.69+.8*arc)*exp(-edge*94.);
  v+=.83*exp(-abs(r-1.035)*230.)*(.25+.75*arc);
  v+=.36*exp(-abs(r-1.23)*240.)*arc;
  vec2 disk=rot(.14+.027*sin(.3*time))*p;
  float h=abs(disk.y-.95*exp(-1.16*disk.x*disk.x));
  float w=abs(disk.y+.13*exp(-disk.x*disk.x));
  float ray=(.73+.25*sin(125.*h+4.*sin(6.*disk.x-time*.84)))*exp(-h*14.);
  v+=smoothstep(.91,1.14,r)*ray*exp(-r*.36);
  v+=smoothstep(.97,1.12,r)*exp(-h*165.)*.84;
  v+=exp(-r*.51)*exp(-w*110.)*(.16+.47*f);
  return v;
}
// Sheaves of suspended threads and interlocking beams in three directions.
float vault(vec3 o,vec3 d){
  float light=0.,transmit=1.;
  float spin=-.16+.12*sin(.34*time);
  d.xy=rot(spin)*d.xy;
  o.xy=rot(spin)*o.xy;
  vec3 dir=sign(d),stride=6./max(abs(d),vec3(.0001));
  vec3 next=(.5+dir*(.5-fract(o/6.+.5)))*stride;
  for(int i=0;i<24;i++){
    float t=min(next.x,min(next.y,next.z));
    vec3 axis=step(next,vec3(t));
    next+=axis*stride;
    vec3 p=o+d*t;
    vec2 q=axis.x>0.?p.zy:axis.y>0.?p.xz:p.xy;
    vec2 frame=abs(mod(q,6.)-3.);
    float rim=min(frame.x,frame.y);
    float beam=1.-smoothstep(.19,.21,rim);
    float gleam=exp(-abs(rim-.19)*42.);
    float thread=fract(q.x*3.);
    float drop=fract(q.y*.11+rand(vec2(floor(q.x*3.),axis.z))-.28*time);
    float wire=(1.-smoothstep(.035,.115,thread))*pow(drop,5.)*(1.-smoothstep(4.,37.,t));
    float v=.6*gleam+wire+.075*exp(-rim*2.);
    if(rim<.063)v+=.67;
    if(rim<.48 && fract(q.x*2.+time*.21)<.08)v+=.43;
    light+=transmit*(v+beam*(.04+.6*step(.86,fract(q.y*3.))));
    transmit*=(1.-beam)*.817;
    if(transmit<.01)break;
  }
  return light+transmit*(.04+.38*ether(d));
}

// A moving stream of dust wraps the flight axis in a loose double helix.
float orbit(vec3 o,vec3 d){
  float light=ether(d)*.56;
  float dir=sign(d.z);
  for(int i=0;i<10;i++){
    float z=(floor(o.z/4.)+(dir>0.?float(i+1):-float(i)))*4.;
    float t=(z-o.z)/d.z;
    if(t>55.)break;
    vec2 p=rot(.067*z-.21*time)*(o.xy+t*d.xy);
    float h=abs(p.y+sin(p.x*.47+.18*z+time*.46)*1.4);
    float veil=exp(-.35*h)*smoothstep(1.,9.,abs(p.x));
    float wave=.5+.5*sin(4.*h+.46*p.x-time*.92);
    float strand=abs(fract(2.8*h+.23*sin(p.x*.54+time))-.5);
    float dust=.78*stars(p*.065)+veil*(.04+.11*wave+.42*exp(-8.*h));
    dust+=veil*exp(-strand*21.)*(.16+.53*wave);
    light+=dust*smoothstep(0.,6.,t)*(1.-smoothstep(19.,55.,t));
  }
  return light;
}

float tide(vec3 o,vec3 d){
  o.y=4.+2.8*sin(.13*o.y);
  float seaLevel=o.y/max(.0001,-d.y);
  float v=sea(o,d);
  if(d.y<0.){
    vec2 p=o.xz+seaLevel*d.xz;
    float wave=noise(p*vec2(.92,3.)+time)-.5;
    float ripple=abs(fract(length(p-vec2(0,12.))*.61+wave*.43-time*.5)-.5);
    v+=.47*exp(-ripple*17.)*exp(-seaLevel*.026);
  }
  for(int i=0;i<6;i++){
    float z=floor(o.z/9.)+(d.z>0.?float(i+1):-float(i));
    float t=(9.*z-o.z)/d.z;
    if(t<.15 || t>92.)continue;
    vec3 p=o+t*d;
    float x=abs(mod(p.x+12.,24.)-12.);
    float y=abs(p.y);
    float h=13.+18.*rand(vec2(z,2.))+.8*sin(time+z);
    if(t>seaLevel)x+=.74*(noise((o.xz+seaLevel*d.xz)*vec2(.92,3.)+time)-.5);
    float rim=abs(x-8.);
    float arch=abs(length(vec2(x,y-4.))-(8.+.38*sin(time*.3+z)));
    v+=.72*exp(-arch*24.-.03*t)*smoothstep(4.,6.,y);
    if(rim<1.13 && y<h){
      float flute=abs(fract(x*4.)-.5);
      float pulse=pow(.5+.5*cos(y-time*1.65+z),5.);
      float lit=.04+.23*pow(rim*.88,3.)+.87*exp(-abs(rim-1.)*22.);
      lit+=exp(-flute*18.)*(.38+.62*pulse);
      lit+=.82*exp(-abs(y-h+.18)*20.)+.27*exp(-abs(fract(y*.31)-.5)*41.);
      if(t>seaLevel)lit=mix(lit,v,.55);
      return mix(lit,.6,smoothstep(4.,88.,t));
    }
  }
  return v;
}

float passage(vec3 o,vec3 d,float fold){
  vec3 dir=sign(d),stride=span/max(abs(d),vec3(.00001));
  vec3 next=(.5+dir*(.5-fract(o/span+.5)))*stride;
  int space=room;
  float halo=0.,tint=1.;
  vec3 start=o,lens=vec3(0);
  for(int i=0;i<6;i++){
    float t=min(next.x,min(next.y,next.z));
    if(t>74.)break;
    vec3 axis=step(next,vec3(t));
    next+=axis*stride;
    vec3 hit=o+t*d;
    vec3 q=cellPosition(hit)*(1.-axis);
    vec2 p=(axis.x>0.?q.zy:axis.y>0.?q.xz:q.xy)/radius;
    vec3 center=t*d-q;
    float distance=max(.001,length(center));
    float fade=(1.-smoothstep(31.,65.,distance))*
      mix(1.,smoothstep(.52,.88,abs(dot(axis,center))/distance),smoothstep(8.,25.,distance));
    if(fade<.01)continue;
    p/=sqrt(fade);
    float r=length(p),a=atan(p.y,p.x);
    float edge=abs(r-1.);
    float pull=smoothstep(0.,13.,t)*fade*exp(-edge*2.8);
    lens+=fold*pull*(.44*cross(axis,q)-.27*q)/radius;
    float swirl=sin(9.*a+17.*log(.1+r)-time*1.5);
    float glow=.95*exp(-edge*42.)+.24*exp(-edge*6.);
    glow+=line(edge-.074-.013*swirl,.005)*.77;
    if(space==1 || space==0){
      vec2 disk=rot(.27+.08*sin(time*.3))*p;
      float y=disk.y+.04*sin(3.*disk.x+time*.4);
      float band=abs(y-.86*exp(-disk.x*disk.x*1.03));
      float stream=sin(77.*band+5.*sin(4.*disk.x-time)+time*4.);
      glow+=smoothstep(.92,1.,r)*exp(-r*.36)*(1.4+.62*stream)*exp(-band*6.);
      glow+=.72*exp(-abs(y)*43.)*smoothstep(.96,1.09,r);
      glow+=.44*exp(-abs(r-1.13)*80.);
    }else if(space==2){
      glow+=.8*exp(-abs(r-1.18)*43.)*step(.75,fract(a*32.+time*.9));
    }else{
      glow+=.55*exp(-abs(r-1.22)*24.)*(.5+.5*sin(a*50.+time*1.5));
    }
    float border=max(abs(q.x),max(abs(q.y),abs(q.z)));
    glow*=1.-smoothstep(17.,24.,border);
    if(space==0)tint*=mix(smoothstep(.98,1.95,r),1.,fold);
    halo+=fade*glow*smoothstep(.15,4.,t);
    if(r>=1.)continue;
    space=(space+4+int(dot(axis*dir,vec3(${exits.join(",")}))))%4;
    start=hit;
    tint=mix(.075, mix(1.,space==2?.41:.82,smoothstep(0.,19.,t)),fold);
  }
  // Project the first ring across the full horizon without repeating its trail.
  if(fold<1. && d.z>.1){
    vec3 local=cellPosition(o);
    vec2 plane=local.xy+d.xy*(.5*span-local.z)/d.z;
    halo=mix(halo,aperture(plane/radius,fold),smoothstep(.1,.54,d.z)*(1.-fold*fold));
  }
  float v;
  d=normalize(d+lens);
  if(space==0)v=canyon(start,d,fold)*(.73+.22*fold);
  else if(space==1)v=orbit(start,d);
  else if(space==2)v=vault(start,d);
  else v=tide(start,d);
  return halo+tint*v;
}
`;
