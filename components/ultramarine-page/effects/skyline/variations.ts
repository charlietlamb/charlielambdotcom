import { fold, foldMode } from "./fold";

export const screen = `#version 300 es
void main(){
  gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
}`;

export const worlds = `#version 300 es
precision highp float;
uniform vec2 resolution,look;
uniform vec3 eye;
uniform float time, boost;
uniform int mode;
out vec4 color;
const float PI=3.14159265;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float sat(float x){return clamp(x,0.,1.);}
float rand(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),
    mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
}
float cloud(vec2 p){
  float f=0.,a=.55;
  for(int i=0;i<5;i++){
    f+=a*noise(p);
    p=mat2(1.6,1.2,-1.2,1.6)*p+3.3;
    a*=.49;
  }
  return f;
}
float line(float x,float w){return 1.-smoothstep(w,w+.003,abs(x));}
float stars(vec2 p){
  vec2 q=p*64., d=abs(fract(q)-.5);
  float seed=rand(floor(q));
  float ray=max(d.x,d.y)+min(d.x,d.y)*7.;
  return step(.85,seed)*line(length(d),.048)+step(.993,seed)*sat(1.3-ray*2.)*(.75+.25*sin(3.*time+seed*5000.));
}
float citySky(vec3 d){
  vec2 uv=vec2(atan(d.x,d.z),d.y);
  float sky=.97-.95*smoothstep(.00,.31,d.y);
  float sun=length((uv-vec2(.018,.123))*vec2(.96,1.));
  float streak=cloud(d.xz*vec2(2.,6.)/(.45+d.y)+vec2(time*.08,0));
  sky+=smoothstep(.43,.87,streak)*.44;
  return max(step(sun,.129),sky+.5*max(0.,1.-sun*3.)+stars(uv));
}

// Front-to-back grid traversal keeps distant blocks behind the street.
float towers(vec3 o,vec3 d,bool alley,inout float limit){
  float cell=alley?8.:14.;
  vec2 id=floor(o.xz/cell),dir=sign(d.xz);
  vec2 span=cell/max(abs(d.xz),vec2(.00001));
  vec2 next=(.5+dir*(.5-fract(o.xz/cell)))*span;
  vec3 inv=1./(d+.00001);
  for(int i=0;i<38;i++){
    float seed=rand(id);
    vec2 center=(id+.5)*cell;
    float top=alley?12.+seed*32.:6.+seed*seed*58.;
    float halfW=cell*(.25+.19*rand(id+4.));
    if(mod(id.x,alley?4.:6.)!=0. && (alley || mod(id.y,7.)!=0.)){
      vec3 c=vec3(center.x,top*.5,center.y);
      vec3 b=vec3(halfW,top*.5,halfW);
      vec3 a=(c-o)*inv, e=abs(inv)*b;
      vec3 n=a-e,m=a+e;
      float hit=max(n.x,max(n.y,n.z));
      if(hit<min(limit,min(m.x,min(m.y,m.z))) && hit>.28){
        limit=hit;
        vec3 p=o+d*hit;
        bool side=n.x>n.z;
        float x=side?p.z-c.z:p.x-c.x;
        float y=p.y,roof=top-y,edge=halfW-abs(x);
        vec2 panel=vec2(x*(alley?2.:1.35),y*1.2);
        vec2 win=fract(panel);
        float light=rand(floor(panel)+id*11.);
        float face=side?.0:.12;
        float on=step(.62+.24*sin(floor(panel.y)*4.+seed*18.),light);
        if(win.x>.21 && win.y>.55 && win.y<.87 && roof>.9)face+=on*.86;
        if(edge<.075 || roof<.16)face=step(.33,seed);
        if(mod(y+seed*6.,8.)<.19)face=seed;
        if(n.y>max(n.x,n.z)){
          vec2 rim=abs(p.xz-c.xz)/halfW;
          face=.83-.66*step(.68,max(rim.x,rim.y))-.42*step(.78,fract(p.z*1.6));
        }else if(alley){
          float signX=x+halfW*.48;
          if(abs(signX)<.73 && y>2.4 && y<10.8){
            vec2 g=vec2((signX+.73)*5.5,(y-2.4)*4.76);
            vec2 index=floor(g);
            float mark=step(.62,rand(index+id))*step(.15,fract(g.x));
            if(mod(index.y,8.)==3. || mod(index.x,8.)==3.)mark=1.;
            if(mod(index.y,8.)==7.)mark=0.;
            face=abs(signX)>.65?1.:abs(mark-step(.45,seed));
          }
          if(y<2.45)face=.8*step(.15,fract(x*1.15))*step(.15,fract(y*1.2));
        }else{
          if(abs(x+halfW*.53)<.16 && roof<17.)face=1.;
          if(seed>.45 && win.x<.09)face=.02;
        }
        return mix(face,alley?.72:1.,smoothstep(3.,alley?100.:165.,hit));
      }
    }
    if(min(next.x,next.y)>limit)break;
    if(next.x<next.y){next.x+=span.x;id.x+=dir.x;}
    else{next.y+=span.y;id.y+=dir.y;}
  }
  return -1.;
}

float metro(vec3 o,vec3 d,bool alley){
  float cell=alley?8.:14.;
  o.xz*=alley?.42:1.;
  o.x+=cell*.5;
  o.y=alley?2.6+2.*sin(o.y*.5):29.+23.*sin(o.y/23.);
  float ground=o.y/max(.0001,-d.y);
  float ink=towers(o,d,alley,ground);
  if(ink<0.){
    if(d.y>=0.)ink=alley?.72*exp(-d.y*8.)+.28*citySky(d):citySky(d);
    else{
      vec3 p=o+ground*d;
      float x=abs(mod(p.x,cell)-cell*.5);
      float wet=noise(p.xz*vec2(1.9,11.)+time*.37);
      float road=line(x-cell*.29,.053)+line(x-.34,.047)*step(.36,fract(p.z*.21));
      float cars=step(abs(x-cell*.18),.15)*step(.47,fract(p.z*.032-time*sign(p.x-cell*.5)*.45));
      ink=alley?.025:.12;
      if(alley){
        vec3 reflected=vec3(d.x+.052*(wet-.5),-d.y,d.z);
        float far=100.;
        float reflection=towers(vec3(o.x,-o.y,o.z),reflected,true,far);
        ink+=max(.0,reflection)*(.13+.81*wet);
      }
      ink=mix(max(ink,road+cars),alley?.72:1.,smoothstep(alley?25.:58.,alley?100.:185.,ground));
    }
  }
  // Hanging cables and rail viaducts intersect the avenue at fixed intervals.
  float interval=alley?13.:42.;
  for(int i=0;i<5;i++){
    float z=floor(o.z/interval)+(d.z>0.?float(i+1):-float(i));
    float dist=(z*interval-o.z)/d.z;
    vec3 q=o+d*dist;
    float x=mod(q.x,cell)-cell*.5;
    if(dist<.3 || dist>min(115.,ground))continue;
    if(alley){
      float h=6.+rand(vec2(z,0))*4.+.055*x*x;
      if(abs(q.y-h)<.028+dist*.001 || abs(q.y-h-.32)<.026)ink=.0;
      if(abs(q.y-h+.34)<.12 && abs(x)<2.5 && fract(x*1.8)<.22)ink=1.;
    }else{
      float y=q.y-18.-sin(z*7.)*6.;
      if(abs(y)<.94)ink=abs(y)>.76 || (abs(y)<.38 && fract((q.x+time*6.)*.86)<.55)?1.:.03;
    }
  }
  return ink;
}
// Oblique contour lines on rolling terrain.
float land(vec2 p){
  return 2.6*sin(p.x*.26+p.y*.18)+1.7*sin(.56*p.x-.21*p.y)+
    .68*sin(.53*p.y+sin(p.x*.44)*3.)+.29*sin(p.x*1.1+p.y*.73+time*.4);
}
float atlas(vec3 o,vec3 d){
  float base=land(o.xz);
  o.y=max(base+1.,5.+2.6*sin(o.y*.39)+base*.38);
  float dist=.08;
  for(int i=0;i<92;i++){
    vec3 p=o+d*dist;
    float h=p.y-land(p.xz);
    if(h<.012+.001*dist){
      vec2 slope=vec2(land(p.xz+vec2(.04,0)),land(p.xz+vec2(0,.04)))-p.y+h;
      float sun=dot(normalize(vec3(slope,.04)),normalize(vec3(-1,.45,.62)));
      float contour=abs(fract(p.y*3.6)-.5);
      float grid=min(abs(fract(p.x*.45)-.5),abs(fract(p.z*.45)-.5));
      float paper=smoothstep(.04,.095,contour)*(.93-.47*sun);
      if(grid<.025 && sun>.2)paper=.04;
      return mix(paper,1.,smoothstep(36.,88.,dist));
    }
    dist+=h*.38;
    if(dist>92.)break;
  }
  vec2 sky=vec2(atan(d.x,d.z),d.y);
  float sun=length(sky-vec2(-.31,.154));
  vec2 wind=d.xz*vec2(.8,2.7)/max(.2,d.y)+time*.052+o.xz*.007;
  float haze=cloud(wind);
  float ink=smoothstep(.14,.46,d.y)*smoothstep(.39,.57,haze);
  float rings=step(.77,fract(haze*16.));
  return min(smoothstep(.165,.17,sun),1.-line(sun-.187,.002)-ink*(.12+.88*rings));
}

float bore(vec3 o,vec3 d){
  vec3 p;
  float dist=.01,r=0.;
  for(int i=0;i<66;i++){
    p=o+d*dist;
    p.xy-=vec2(1.8*sin(p.z*.17),1.1*cos(p.z*.26));
    p.xy=rot(p.z*.115+.4*sin(p.z*.21+time*.4))*p.xy;
    r=max(max(abs(p.x),abs(p.y)),dot(abs(p.xy),vec2(.7071)));
    float gap=4.-r;
    if(gap<.005 || dist>90.)break;
    dist+=gap*.56;
  }
  float a=atan(p.y,p.x)*4./PI+.5;
  float across=fract(a),z=fract(p.z*.41);
  float seam=min(across,1.-across);
  float panel=rand(vec2(floor(a),floor(p.z*.41)));
  float light=seam<.025 || abs(across-.5)<.012 ? 1.:.025;
  if(seam>.09 && seam<.21)light=step(.21,z);
  if(seam>.245 && seam<.39)light=.13+.67*step(.58,panel)*step(.68,fract(z*11.));
  if(z<.028)light=.58;
  if(fract(p.z*.08-time*.58)<.045)light=1.;
  return mix(light,1.,smoothstep(20.,62.,dist));
}

float sea(vec3 o,vec3 d){
  if(mode==4)o.y=2.+abs(10.*sin(o.y*.1));
  float t=o.y/max(.0001,-d.y);
  vec3 p=o+t*d;
  bool water=d.y<0.;
  if(water){
    d.y=-d.y;
    vec2 q=p.xz*vec2(.92,3.);
    d.xy+=vec2(noise(q+time),noise(q*.58-time))*.08-.04;
  }
  vec2 uv=vec2(atan(d.x,d.z),d.y);
  vec2 moon=rot(-.37)*(uv-vec2(-.16,.22));
  float r=length(moon),ring=length(moon*vec2(1,5.3));
  float milky=cloud(rot(.47)*uv*vec2(2.,7.)+time*.017);
  float value=pow(milky,4.)*1.3+stars(uv)+.72*exp(-d.y*8.);
  if(r<.253)value=.99-.86*smoothstep(-.07,.01,length(moon-vec2(-.17,.08))-.27)+.19*sin(66.*moon.y+cloud(moon*8.)*5.);
  if(ring>.32 && ring<.57 && (moon.y<0. || r>.253))
    value=.63+.39*sin(145.*ring)+.16*cos(251.*ring);
  float coast=cloud(vec2(uv.x*5.+o.x*.04,o.z*.09))*.18-.045;
  if(d.y<coast)value=.05;
  if(water)value=value*.84+.15*noise(p.xz*3.);
  return value;
}

float box(vec3 p,vec3 b){
  vec3 q=abs(p)-b;
  return length(max(q,0.))+min(0.,max(q.x,max(q.y,q.z)));
}
float scaffold(vec3 p){
  vec3 q=mod(p,12.)-6.;
  float s=box(q,vec3(5.6));
  float scale=1.;
  for(int i=0;i<3;i++){
    vec3 cell=abs(mod(q*scale+6.,12.)-6.);
    float hole=min(max(cell.x,cell.y),min(max(cell.z,cell.y),max(cell.x,cell.z)));
    s=max(s,(1.96-hole)/scale);
    scale*=3.;
  }
  return s;
}
float blocks(vec3 o,vec3 d){
  float t=.85;
  o.xy+=vec2(6.,6.);
  vec3 p;
  for(int i=0;i<71;i++){
    p=o+d*t;
    float gap=scaffold(p);
    if(abs(gap)<.004+t*.0008 || t>55.)break;
    t+=abs(gap);
  }
  float e=.013;
  vec2 k=vec2(e,0);
  float f=scaffold(p);
  vec3 norm=normalize(vec3(scaffold(p+k.xyy),scaffold(p+k.yxy),scaffold(p+k.yyx))-f+.00001);
  float sun=max(0.,dot(norm,normalize(vec3(-.42,1.,-.24))));
  float shadow=1.;
  for(int i=1;i<7;i++){
    float l=float(i*i)*.09;
    shadow=min(shadow,scaffold(p+norm*.025+vec3(-.42,1.,-.24)*l)/l);
  }
  float lit=.015+.4*abs(norm.x)+.87*sun*smoothstep(-.1,.21,shadow);
  return mix(lit,1.,smoothstep(5.,43.,t));
}

// Alternating sheets of ruled silk with animated crest lines.
float silk(vec3 o,vec3 d){
  float t=.025;
  for(int i=0;i<65;i++){
    vec3 p=o+d*t;
    float a=.54*p.z+.23*p.x+time*.72;
    float b=.26*p.z-.61*p.x-time*.43;
    float wave=sin(a)*1.45+cos(b)*1.24+.57*cos(a*1.5-b);
    float gap=max(1.1-t,abs(mod(p.y-wave+3.5,7.)-3.5));
    if(gap<.005+.001*t){
      float u=p.x*.65+.3*sin(p.z*.59+time);
      float v=p.z*.67+.6*sin(p.x*.37-time*.4);
      float checker=mod(floor(u)+floor(v),2.);
      float bars=step(.48+.45*sin(a+b),fract(5.*u));
      float ink=mix(checker,bars,smoothstep(.12,.5,abs(fract(v)-.5)));
      return mix(ink,.45,smoothstep(14.,57.,t));
    }
    t+=gap*.39;
  }
  return .1;
}

float gyroid(vec3 p){
  p*=1.44;
  p.xy=rot(.27*sin(.47*p.z+time*.55))*p.xy;
  return abs(dot(sin(p),cos(p.yzx))+.29*sin(.85*time+p.y*.4))-.34;
}
float metal(vec3 o,vec3 d){
  float t=1.3;
  vec3 p;
  float fog=0.;
  for(int i=0;i<65;i++){
    p=o+t*d;
    float gap=max(1.45-t,abs(gyroid(p)));
    fog+=exp(-gap*7.)*.012;
    if(gap<.002 || t>16.)break;
    t+=gap*.36;
  }
  vec2 k=vec2(.003,0.);
  vec3 n=normalize(vec3(gyroid(p+k.xyy),gyroid(p+k.yxy),gyroid(p+k.yyx))-gyroid(p)+.00001);
  vec3 r=reflect(d,n);
  float rim=pow(1.-abs(dot(d,n)),2.);
  float strip=sin(10.*r.y+2.*sin(r.x*4.+time*.7));
  float lit=smoothstep(.48,.54,strip)*.82+.18*strip+.18;
  lit+=.93*smoothstep(.82,.84,r.z)+.4*rim;
  return mix(lit,0.,smoothstep(2.,12.,t))+.32*fog;
}

// Differential rotation in the dust and parallax between star layers.
float cosmos(vec3 o,vec3 d){
  vec2 p=vec2(atan(d.x,d.z),asin(d.y));
  vec2 center=.14*vec2(sin(o.x+time*.16),cos(o.y+time*.22));
  vec2 q=rot(.5)*(p-center);
  q.y*=1.55;
  float r=length(q),a=atan(q.y,q.x);
  float flow=3.2*log(.06+r)+time*.24+o.z;
  vec2 uv=rot(flow)*q;
  float arm=cos(2.*(a+flow)+.95*sin(4.*r));
  float dust=cloud(uv*vec2(6.,8.)+time*.033);
  float veil=cloud(q*13.-time*.026);
  float spiral=pow(max(0.,dust+.14*arm+.28*veil-.24),2.)*2.6;
  float v=spiral*(1.-smoothstep(.22,1.3,r))+.035;
  v+=.45*exp(-r*4.)+.64*exp(-abs(r-.087)*55.);
  v*=smoothstep(.07,.087,r);
  v+=line(r-.077,.002);
  vec2 sky=d.xy+vec2(.36,.68)*d.z;
  float dustLane=cloud(sky*vec2(2.8,5.4)+time*.021);
  v+=smoothstep(.65,1.28,r)*pow(dustLane,4.)*2.1;
  for(int i=1;i<=4;i++){
    float layer=float(i);
    vec2 z=p*(.19+.24*layer)+o.xy*.036*layer;
    float pulse=fract(.12*layer-time*.06-o.z*.18);
    v+=stars(z*exp(.3*pulse))*smoothstep(.09,.14,r)*smoothstep(.0,.16,min(pulse,1.-pulse));
  }
  return v;
}
${fold}
void main(){
  vec2 frag=gl_FragCoord.xy;
  vec2 uv=(frag-.5*resolution)/min(resolution.x,resolution.y);
  float focal=.88-boost*.27;
  vec3 o=eye;
  float tilt=0.,roll=0.,fold=1.;
  if(mode==${foldMode}){
    vec3 local=cellPosition(o);
    if(room==0){
      fold=smoothstep(1.,19.,length(local-vec3(0,0,-4.3)));
      focal-=.09*(1.-fold);
    }
    vec3 q=abs(local);
    float nearest=dot(q,q)+span*(.25*span-max(q.x,max(q.y,q.z)));
    float pull=exp(-.016*nearest);
    focal-=.20*pull*(1.-boost);
    roll=.57*pull;
    uv*=1.+pull*.72/(1.+dot(uv,uv)*.65);
  }
  if(mode==1){tilt=-.18;roll=-.15;}
  if(mode==2)tilt=-.125;
  if(mode==5){tilt=-.27;roll=.51;}
  if(mode==8)tilt=.076;
  vec3 d=normalize(vec3(uv,focal));
  d.xy=rot(roll)*d.xy;
  d.zy=rot(look.y+tilt)*d.zy;
  d.zx=rot(look.x)*d.zx;
  float v;
  if(mode==${foldMode}){
    v=passage(o,d,fold);
  }else if(mode==1 || mode==8){
    o*=.09;
    o.z+=time*(mode==1?2.1:1.);
    v=metro(o,d,mode==8);
    if(mode==8){
      vec2 rain=uv*vec2(260.,10.);
      rain.x+=rain.y*2.7;
      rain.y+=time*8.+rand(vec2(floor(rain.x),1.))*20.;
      if(fract(rain.y)<.27 && rand(floor(rain))>.966)v=.94;
    }
  }else if(mode==2){
    v=atlas(o*.052+vec3(0,0,time*.82),d);
  }else if(mode==3){
    o*=.062;
    o.z+=time*4.;
    o.xy=sin(o.xy*.4)*1.35+vec2(.91*sin(o.z*.17),.58*cos(o.z*.26));
    v=bore(o,d);
  }else if(mode==4){
    v=sea(o*.045+vec3(0,0,time*.19),d);
  }else if(mode==5){
    v=blocks(o*.038+vec3(-.8,.4,time*.68),d);
  }else if(mode==6){
    v=silk(o*.032+vec3(0,3.5,time*.73),d);
  }else if(mode==7){
    v=metal(o*.013+vec3(1,2,time*.21),d);
  }else{
    v=cosmos(o*.0025+vec3(.3,.8,time*.074),d);
  }
  color=vec4(mix(vec3(18./255.,0,1),vec3(1.),sat(v)),1.);
}
`;
