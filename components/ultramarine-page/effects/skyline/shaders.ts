import { codeStart, PERIOD } from "./city";

import { districts } from "./districts";

export const vertex = `#version 300 es
precision highp float;
layout(location=1) in vec4 detail;
uniform vec4 zones, recent[8];
uniform vec3 outskirts, weather;
uniform vec4 whale;
uniform vec3 camera, velocity, sector;
uniform int stride, passId, lotCount;
uniform vec3 lots[128];
uniform vec2 lens, look, cursor, resolution;
uniform float time, boost, launch;
out float ink, symbol;
out vec2 trail;

const float period=${PERIOD}.0;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hash(float x) {return fract(52.982*fract(x*.06711056));}
vec2 lot(float id){return vec2(mod(id,8.)-3.5,floor(id/8.)-3.)*60.;}
float height(float id){return 110.+hash(id*29.3)*101.;}
float span(float id){return 7.+5.*hash(5.3*id);}
float terrace(float id){return height(id)-97.-(mod(id,3.)==0.?48.:12.+mod(id,3.)*12.);}
bool hasBridge(float id){return hash(id*11.)<=.46;}
float deck(float id){return hash(id*3.)*39.-31.;}
vec3 wrap(vec3 p){return mod(p-camera+period*.5,period)-period*.5;}
vec3 blockCenter(float slot){
  vec2 block=lot(mod(slot,64.));
  return vec3(block.x,60.+floor(slot/64.)*240.,block.y);
}
// Keep each lot's identity when the local coordinates wrap around the camera.
float building(vec3 center){
  vec3 cell=round((center+camera+vec3(210,-60,180))/vec3(60,240,60))+sector*vec3(8,2,8);
  vec3 district=floor(cell/vec3(8,1,8));
  float seed=fract(dot(fract(district*vec3(.1031,.11369,.13787)),vec3(17.7,31.5,23.6)));
  return mod(cell.x,8.)+8.*mod(cell.z,8.)+64.*floor(seed*53.);
}
vec3 view(vec3 d){
  d.zx=turn(-look.x)*d.zx;
  d.zy=turn(-look.y)*d.zy;
  return d;
}

${districts}

void skyline(){
  vec3 center=lots[gl_InstanceID%lotCount];
  float range=length(center);
  float fade=smoothstep(24.,66.,range)*(1.-smoothstep(106.,224.,range));
  if(stride<4 && gl_InstanceID<lotCount*2)fade*=(1.-smoothstep(110.,158.,range))*(1.-boost);
  float id=building(center);
  fade*=density(id)*(1.-dissolving(id))*(1.+.8*weather.z+.12*zones.x);
  if(fade==0.)return;

  int edge=gl_VertexID/2;
  int end=gl_VertexID%2;
  float next=building(center+vec3(60,0,0));
  float roof=height(id)-97.;
  float width=span(id);
  float side=mod(id,2.)*2.-1.;
  float type=mod(id,3.);
  float tier=terrace(id);
  vec3 p;
  if(edge<32){
    // Projecting shoulders, recessed crowns and sloping rooflines.
    int part=edge%8;
    vec2 corner=vec2[4](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,1))[edge/8];
    if(part>=5 && end==1)corner=vec2(-corner.y,corner.x);
    int k=part<5?part+end:part==5?2:part==6?3:5;
    float top=roof+corner.x*side*(type==1.?6.:0.);
    float crown=.38+.18*type;
    p.xz=corner*width*float[6](1.,1.,1.18,1.18,crown,crown)[k];
    if(k>3)p.x+=side*width*(.85-crown);
    p.y=float[6](-97.,tier-6.,tier-4.,tier,tier,top)[k];
    fade*=1.-.92*smoothstep(-14.,36.,dot(center.xz,corner));
    if(k==0)fade*=.32;
  } else if(edge<35){
    float mast=float(edge-32);
    p=vec3(side*(width*.55-1.25*mast),roof-2.+float(end)*(28.-10.*mast),0.);
  } else if(edge<59){
    // A pair of slack cables between the crowns.
    float u=float((edge-35)%12+end)/12.;
    float sag=edge<47?10.:14.;
    p=vec3(60.*u,mix(roof,height(next)-97.,u)*.68-4.*sag*u*(1.-u),0.);
    fade*=.55*density(next)*(1.-dissolving(next));
  } else if(edge<65){
    if(!hasBridge(id))return;
    fade*=density(next)*(1.-dissolving(next));
    int k=(edge-59)%3+end;
    float brace=k==0 || k==3?5.:0.;
    p=vec3(float[4](width,17.,43.,60.-span(next))[k],deck(id)-(edge<62?3.+brace:0.),0.);
  } else if(type==1.) {
    // Neon sign projecting from the side of the shaft.
    int i=edge-65;
    vec2 a=vec2[4](vec2(0,0),vec2(6,0),vec2(6,24),vec2(0,24))[(i+end)%4];
    if(i>=4){
      const vec2 strokes[24]=vec2[24](
        vec2(3,22),vec2(3,21), vec2(1,20),vec2(5,20), vec2(5,20),vec2(1,17),
        vec2(3,18.5),vec2(3,16), vec2(3,18.5),vec2(5,17),
        vec2(1,13),vec2(5,13), vec2(4,15),vec2(4,9), vec2(4,9),vec2(3,9),
        vec2(4,13),vec2(1,10), vec2(1,6),vec2(3,5), vec2(1,2),vec2(4,3), vec2(4,3),vec2(5,6));
      a=strokes[(i-4)*2+end];
    }
    p=vec3(a.x-3.-side*(width+3.),min(35.,tier-9.)+a.y-24.,-width);
    p.x+=1.7*(1.-smoothstep(14.,56.,length(center+p)))*sin(a.y*2.3+time*11.);
    fade*=i>=4?1.38:.79;
  } else {
    // Split light strips running up the two front corners.
    float lane=edge<73?-1.:1.;
    float u=(float((edge-65)%8)+float(end)*.83)/8.;
    p=vec3(lane*(width-.84),mix(tier-7.,-76.,u),-width);
    fade*=.35+pow(.5+.5*cos(u*9.+time*2.+id+lane),3.);
  }
  vec3 d=view(towerPoint(center,p,id));
  gl_Position=vec4(d.xy*lens,d.z-2.,d.z);
  ink=fade*(.74-.26*boost);
  symbol=0.;
  // One background pixel either side keeps bright particles from erasing the lines.
  if(stride<4 && gl_InstanceID<lotCount*2){
    gl_Position.xy+=vec2(1,-1)*(gl_InstanceID<lotCount?2.:-2.)*d.z/resolution;
    symbol=-1.;
    ink*=.72;
  }
}

void traffic(float slot){
  bool reflection=slot>=512.;
  slot=mod(slot,512.);
  bool across=mod(slot,256.)<128.;
  bool flying=slot>=256.;
  vec3 block=blockCenter(mod(slot,128.));
  if(!across)block.xz=block.zx;
  block.z+=30.;
  block.y-=97.;
  int edge=gl_VertexID/2;
  int end=gl_VertexID%2;
  float side=edge%2==0?-1.:1.;
  vec3 p;
  if(edge>=22){
    if(flying || reflection)return;
    p=vec3(48.*(float(end)-.5),0.,side*6.);
    ink=.22;
  } else {
    float dir=mod(floor(block.x/60.),2.)*2.-1.;
    float seed=hash(slot*13.7);
    // Cross streets pass through the junction half a block apart.
    float offset=flying?seed*26.:(across?0.:30.)+8.*seed;
    block.x+=dir*(time*(flying?28.:14.)+offset);
    block.z+=dir*(flying?7.:2.7);
    float phase=time+slot;
    if(flying)block.y+=(across?103.:153.)+22.*(seed-.5)+3.*sin(phase);
    // Trace the two side profiles, then join them across the windscreen and hood.
    const vec2 profile[7]=vec2[7](vec2(-2.8,.3),vec2(-2.8,1.1),vec2(-1.4,1.65),
      vec2(.6,1.65),vec2(1.65,1.),vec2(2.9,.8),vec2(2.6,.3));
    int k=edge<14?(edge/2+end)%7:edge-14;
    p=vec3(profile[min(k,6)],(edge<14?side:float(end*2-1))*1.15);
    ink=.63;
    if(edge>=20 && flying){
      p=vec3(-2.8-float(end)*6.,.76,side*.89);
      ink=end==0?.9:0.;
    } else if(edge>=20){
      p=vec3(side*1.8,.13,float(end*2-1)*1.1);
    }
    if(flying)p.xy=turn(.105*cos(phase))*p.xy;
    p.x*=dir;
    if(reflection){
      p.y=-.83*p.y-.54+.09*sin(time*4.+p.x*2.);
      ink*=(.14+.26*weather.x)*(1.-weather.y);
    }else block.y+=weather.y*(21.+11.*sin(phase));

  }
  if(!across){block.xz=block.zx;p.xz=p.zx;}
  vec3 center=wrap(block);
  float range=length(center);
  if(range<19. || range>172.)return;
  ink*=1.-.78*outskirts.x-(flying?.4:.97)*(outskirts.z+outskirts.y);
  ink*=smoothstep(19.,46.,range)*(1.-smoothstep(90.,172.,range))*(1.-.65*boost);
  vec3 d=view(center+p);
  gl_Position=vec4(d.xy*lens,d.z-2.,d.z);
  symbol=0.;
}

void rain(){
  vec3 center=lots[gl_InstanceID];
  float id=building(center);
  float visibility=1.-smoothstep(145.,175.,length(center));
  if(hash(id*7.13+.16)>.31 || gl_VertexID>=24)visibility*=zones.w;
  if(visibility==0.)return;
  float column=floor(float(gl_VertexID)/12.);
  float row=mod(float(gl_VertexID),12.);
  float seed=hash(id*3.91+column*29.);
  float head=fract(time*(.14+seed*.08)+seed);
  float side=1.-2.*mod(id,2.);
  vec3 p=center+vec3(side*(span(id)+2.+column*2.8),height(id)-97.-head*115.+row*3.,-span(id));
  if(column>=2.)p.x=center.x+(column-4.5)*3.7;
  vec3 d=view(p);
  float range=length(p);
  if(d.z<1. || range>146.)return;
  ink=visibility*(.9-.07*row)*smoothstep(0.,.19,head)*(1.-smoothstep(.74,1.,head));
  ink*=density(id)*opening(p)*smoothstep(10.,24.,range)*(1.-smoothstep(92.,146.,range))*(1.-.78*boost);
  symbol=${codeStart}.+floor(hash(seed*319.+row*2.7+floor(time*5.))*6.);
  trail=vec2(0.);
  gl_PointSize=clamp(floor(resolution.y*lens.y*1.35/d.z),7.,14.);
  gl_Position=vec4(d.xy*lens/d.z,0.,1.);
}

vec3 walker(int edge, int end, float distance, vec2 heading){
  float phase=distance/1.52;
  float bob=-.04*cos(12.566*phase);
  vec2 right=vec2(cos(look.x),-sin(look.x));
  float side=edge%2==0?-1.:1.;
  vec3 p;
  if(edge<8){
    // Head and jacket stay legible even when the walker is seen in profile.
    int i=(edge+end)%4;
    float x=i<2?-1.:1.;
    bool upper=i==1 || i==2;
    p=edge<4?vec3(.08,upper?1.98:1.63,x*.16):vec3(upper?.06:0.,upper?1.57:.97,x*(upper?.23:.16));
    p.y+=bob;
  } else {
    // Plant one foot while the other swings through.
    float stepTime=fract(phase+(side>0.?.5:0.));
    float lift=max(0.,-sin(6.283*stepTime));
    float strideX=.38-1.52*min(stepTime,1.-stepTime);
    int joint=(edge/2)%2+end;
    if(joint>0)right=vec2(-heading.y,heading.x);
    if(edge<12){
      vec2 hip=vec2(0.,.97+bob), foot=vec2(strideX,.02+.2*lift);
      vec2 knee=mix(hip,foot,.5)+vec2(.08+.19*lift,0.);
      p=vec3(joint==0?hip:joint==1?knee:foot,side*.12);
    } else {
      p=vec3(float[3](.06,-strideX*.5,-strideX+.09)[joint],1.57+bob-.32*float(joint),side*.23);
    }
  }
  p.xz=heading*p.x+right*p.z;
  return p;
}

void activity(){
  int slot=gl_VertexID/32;
  vec3 center=lots[slot%lotCount];
  float group=float(slot/lotCount);
  float blockRange=length(center);
  float visibility=1.-smoothstep(189.,224.,blockRange);
  if(visibility==0.)return;
  if(group<5. && length(center-vec3(0,97,0))>156.)return;
  float id=building(center);
  float seed=hash(id*5.5+group*13.1);
  int edge=gl_VertexID%32/2;
  int end=gl_VertexID%2;
  float f=float(end);
  vec3 p;
  ink=.78*density(id)*(1.-.9*outskirts.y);
  if(group<7.){
    float dir=mod(group,2.)*2.-1.;
    float travel=time*(1.35+seed*.63);
    vec2 heading;
    if(group<3.){
      // Approach together, pause at the curb, then walk in a staggered group.
      float cycle=mod(time+id*2.3-group*.64,32.);
      float u=min(cycle/5.,1.)+clamp((cycle-8.)/10.,0.,1.)*2.+clamp((cycle-18.)/6.,0.,1.);
      travel=u*9.;
      center+=vec3(12.+travel,-97.,17.+(group-1.)*(1.12+2.*abs(u*.5-1.)));
      ink*=smoothstep(0.,4.,min(travel,36.-travel));
      heading=vec2(1,0);
    }else if(group<5.){
      // Follow the pavement around the block, outside the traffic lanes.
      float r=19.+dir*.65;
      float lengthSide=2.*r+3.141593;
      float path=seed*4.+dir*travel/lengthSide;
      float along=fract(path)*lengthSide;
      mat2 side=turn(floor(path)*1.570796);
      mat2 corner=turn(.5*max(0.,along-2.*r));
      center.xz+=side*(vec2(min(along-r,r),-r)+corner*vec2(0,-2));
      center.y-=97.;
      heading=side*corner*vec2(dir,0.);
    } else {
      if(!hasBridge(id))return;
      ink*=smoothstep(24.,66.,blockRange)*density(building(center+vec3(60,0,0)));
      float start=span(id), stop=60.-span(building(center+vec3(60,0,0)));
      float x=mod(seed*(stop-start)+dir*travel,stop-start);
      ink*=smoothstep(0.,2.,min(x,stop-start-x));
      center+=vec3(start+x,deck(id),.5*dir);
      heading=vec2(dir,0.);
    }
    if(group<5.)ink*=1.-outskirts.z;
    center.y+=weather.y*(17.+8.*sin(time+seed*11.));
    if(length(center)>124. || view(center).z<1.)return;
    float scale=.94+.2*seed;
    p=walker(edge,end,travel/scale+seed*7.,heading)*scale;
  } else if(group==7.){
    // A glass lift on the outside of selected towers, pausing at each end.
    if(seed>.44)return;
    float top=terrace(id)-10.;
    float y=mix(-95.,top,smoothstep(-.85,.85,sin(time*.32+id)));
    float x=edge%2==0?-1.:1.;
    center=towerPoint(center,vec3(0,y,-span(id)-1.5),id);
    if(edge<12){
      int k=(edge+(edge<8?end:0))%4;
      p=vec3(k<2?-1.5:1.5,edge<8?(edge<4?-2.:2.):4.*f-2.,k==1 || k==2?1.2:-1.2);
    } else if(edge<14){
      p=vec3(x*1.35,mix(-97.,top,f)-y,1.2);
      ink=.16;
    } else p=vec3(3.*f-1.5,x*1.45,-1.2);
    ink*=.72*smoothstep(24.,66.,blockRange);
  } else if(group==8.){
    // Four birds bank together above the roofline.
    if(seed>.14)return;
    float bird=floor(float(edge)/4.);
    float angle=time*.24+id-.08*bird;
    float wing=float(edge%4+end)-2.;
    vec2 orbit=vec2(cos(angle),sin(angle));
    center=flock(center,id,bird);
    p.xz=orbit*wing*.85-orbit.yx*vec2(-1,1)*abs(wing)*.32;
    p.y=abs(wing)*(.15+.37*sin(7.*time+bird))+(abs(wing)==1.?.32:0.);
    ink=.48*(1.-binary(id));
  } else {
    if(seed>.22)return;
    vec3 other=center+vec3(60,0,0);
    float next=building(other);
    float u=smoothstep(-.89,.89,sin(time*.32+id));
    ink*=density(next);
    center=mix(towerPoint(center,vec3(0,height(id)-97.,0),id),
               towerPoint(other,vec3(0,height(next)-97.,0),next),u);
    center.y+=3.+25.*sin(u*3.14159)+.4*sin(time*4.);
    // A parcel beneath four spinning rotors.
    int k=(edge+end)%4;
    if(edge<8)p=vec3(k<2?-.69:.69,edge<4?-1.:0.,k==1 || k==2?.6:-.6);
    else {
      float a=float(edge%4)*1.5708+.7854;
      p=vec3(cos(a),.2,sin(a))*2.;
      if(edge<12)p*=f;
      else p.xz+=turn(time*18.+a)*vec2(f*1.82-.91,0.);
    }
  }
  float range=length(center);
  ink*=visibility*smoothstep(9.,24.,range)*(1.-smoothstep(54.,124.,range))*(1.-smoothstep(.2,.9,boost));
  vec3 d=view(center+p);
  gl_Position=vec4(d.xy*lens,d.z-2.,d.z);
  symbol=0.;
}

vec3 city(float id, float strand, float h, float t) {
  vec2 block=lot(id);
  float pulse=sin(h*8.-t*1.6+id);
  float angle=6.283185*strand/15.;
  vec2 corner=vec2(cos(angle),sin(angle));
  corner/=max(abs(corner.x),abs(corner.y));
  float y=h*(height(id)+13.*sin(id+t))-37.;
  vec2 offset=turn(h*h*(1.62*pulse+.61*sin(t+id)))*corner;
  offset*= (5.+5.*hash(5.3*id))*(1.+.34*pulse);
  offset+=h*h*13.*vec2(sin(4.*h+t+id),cos(5.*h-t+id));
  return vec3(block.x+offset.x,y,block.y+offset.y);
}

float project(vec2 xy) {
  float ripple=0.;
  if(cursor.x>0.) {
    vec2 delta=(xy*.5+.5)*resolution-cursor;
    float r=length(delta)*760./resolution.x;
    ripple=exp(-r*r/16000.);
    float pulse=sin(.07*r-3.*time);
    vec2 spiral=turn(ripple*(.7+.28*pulse))*delta;
    xy+=(spiral*(1.+ripple*(.2+.1*pulse))-delta)*2./resolution;
  }
  gl_Position=vec4(xy,0.,1.);
  return ripple;
}

vec3 current(float row, float k, float t, float layer) {
  float bank=floor(row/8.);
  float strand=mod(row,8.)-3.5;
  float z, radius, angle;
  if(layer>=17.) {
    float path=k*.019635+bank*1.57;
    float curl=path*3.-t+strand*.24;
    float x=bank*60.+36.*sin(path+t)+8.*cos(curl);
    float y=52.*sin(path*2.+t+bank)+16.*sin(curl)+strand;
    float u=k*1.5+time*28.;
    return layer==17.?vec3(x,209.+y,u):vec3(-u,-108.+y,x);
  }
  if(layer==16.) {
    float a=k*.019635;
    float lobe=3.+mod(bank,4.);
    float knot=a*lobe+t+strand*.24;
    angle=a+.34*sin(bank+t*.64);
    radius=22.+7.*cos(bank+t)+strand*.86+6.*sin(knot);
    z=bank*60.+27.+8.*cos(knot)-time*13.;
  } else {
    z=k*1.5-240.;
    float a=z*.01309;
    angle=bank*.7854+3.*a-t+.65*sin(5.*a+.8*t+bank)+.046*strand;
    radius=31.+11.*sin(4.*a-.85*t+bank*1.571)+strand*.9;
  }
  float phase=z*.01309;
  vec2 spine=vec2(10.*sin(2.*phase+.56*t),72.+9.*cos(3.*phase-.43*t));
  return vec3(spine+radius*vec2(cos(angle),sin(angle)),z);
}

void main(){
  gl_Position=vec4(2,2,2,1);
  gl_PointSize=1.;
  float layer=float(gl_InstanceID);
  if(passId==1){skyline();return;}
  if(passId==2){traffic(layer);return;}
  if(passId==3){rain();return;}
  if(passId==4){activity();return;}
  if(passId==5 || passId==6){scenery(passId==6);return;}
  if(passId==7){fittings();return;}
  if(passId==8){atmosphere();return;}
  int id=gl_VertexID*stride;
  if(stride>2)id+=(id/320)%stride;
  float row=float(id/320);
  float k=float(id%320);
  bool helix=layer>=15.;
  float seed=hash(float(id)+layer*1111.);
  float u=(k-160.)*1.5;
  float v=(row-31.5)*1.14;
  float phase=layer*2.37;
  float a=u*.028+phase;
  float t=time*.72;
  bool dust=gl_InstanceID==10;
  bool tower=layer>10. && layer<14.;
  bool bridge=layer==14.;
  float block=floor(k/5.);
  float strand=mod(k,5.)*3.+layer-11.;
  float fold=0., packet=0.;
  vec3 p;
  if(helix){
    p=current(row,k,t,layer);
    float band=layer==15.?k*.137+time*3.:k*.079-time*3.6;
    packet=pow(.5+.5*cos(band+floor(row/8.)*3.+row*.07),4.);
  } else if(layer<10.) {
    fold=a+.85*sin(a*1.64-t)+.42*cos(t*.7+phase);
    vec2 section=turn(fold)*vec2(v,8.*sin(.12*v+a-t));
    p=vec3(u,section.x+20.*sin(a-t*.73),section.y+14.*cos(a*1.46+t));
    if(layer<8.) {
      p.xy=turn(layer==0.?.27:phase)*p.xy;
      p+=vec3(0,72.+(layer<3.?0.:150.*sin(phase)),85.+layer*120.);
    } else {
      p.yz=turn(phase)*p.yz;
      p=p.zyx+vec3(layer==8.?136.:-136.,72.+u*.48,0.);
    }
  } else if(tower){
    float h=fract(row/64.+t*(.11+.05*hash(strand)));
    p=city(block,strand,h,t);
    packet=smoothstep(0.,.045,min(h,1.-h));
  } else if(bridge){
    if(mod(row,8.)==7.)return;
    float f=floor(k/3.)/106.;
    float h=.51+.16*hash(row);
    p=mix(city(row,0.,h,t),city(row+1.,7.,h,t),f);
    float arc=mod(k,3.)*2.094395+f*9.-t*2.+row;
    p.yz+=sin(f*3.14159)*vec2(7.+3.*cos(arc),3.*sin(arc));
    packet=pow(.5+.5*cos(6.28318*(f-t*.81)+row),22.);
  } else {
    vec3 key=fract(vec3(float(id))*vec3(.1031,.11369,.13787));
    key+=dot(key,key.yzx+19.19);
    p=period*fract((key.xxy+key.yxx)*key.zyx);
    p.y+=time*8.;
  }
  if(!dust && !helix) {
    vec2 q=p.xy-vec2(0,72);
    float whirl=exp(-dot(q,q)/2300.);
    float angle=whirl*(3.2+1.72*sin(t*1.1+p.z*.022));
    if(tower || bridge)angle*=.025+.36*smoothstep(15.,53.,q.y);
    else {
      float radius=length(q);
      q*=1.+(12.+4.*sin(t*1.7))*exp(-radius*.046)/max(.1,radius);
    }
    q=turn(angle)*q;
    p.xy=q+vec2(0,72);
  }
  vec3 d=view(wrap(p));
  float depth=length(d);
  float wave=0.;
  if(boost>0. && depth<180.){
    vec3 axis=velocity/max(1.,length(velocity));
    float front=depth-176.*(time-launch);
    wave=exp(-front*front/230.)*(1.-smoothstep(110.,180.,depth));
    vec3 radial=d-dot(d,axis)*axis;
    float push=boost*exp(-depth*.025)+wave*.65;
    d+=push*(radial*.5+cross(axis,radial));
  }
  if(d.z<1. || depth>229. || any(greaterThan(abs(d.xy*lens),vec2(d.z*1.5))))return;
  vec2 xy=d.xy*lens/d.z;
  float ripple=project(xy);
  float scale=resolution.y*lens.y*.5/d.z;
  float size, line;
  trail=vec2(0.);
  symbol=0.;
  if(helix){
    float edge=abs(mod(row,8.)-3.5);
    size=clamp(scale*.23+packet*1.15,1.,4.);
    line=(.23+.77*packet)*(1.-.15*edge);
    if(layer>=17.){
      size=clamp(scale*.64+packet*2.,2.,8.);
      line=.38+.75*packet;
    }
    if(mod(row,8.)==0. && mod(k,4.)==0. && scale>3.){
      symbol=floor(3.+6.*packet);
      size=min(scale*1.65,14.);
    }
  } else if(layer<10.){
    float crest=.5+.5*cos(fold*2.+v*.085-t);
    float strength=pow(crest,3.);
    size=scale*(.32+strength*.44);
    if(mod(row,8.)==0. && mod(k,2.)==0. && scale>2.){
      symbol=floor(3.+6.*strength+seed);
      size=max(7.,scale*2.1);
    }
    line=mod(row,8.)==0.?1.:.32+.55*strength;
  } else if(tower){
    float flash=pow(.5+.5*cos(row*.24+time*1.7+block*8.+strand),10.);
    float edge=step(.77,hash(strand*7.+block));
    size=clamp(scale*(.28+edge*.15),1.,4.);
    if(edge==1. && scale>2. && mod(row,2.)==0.){
      symbol=floor(2.+seed*7.);
      size=max(8.,scale*2.3);
    }
    if(symbol==0.)trail.y=(2.+3.*flash)*(1.-boost);
    line=(.17+.42*edge+.7*flash)*packet;
  } else if(bridge){
    size=1.+packet*3.;
    line=.32+.68*packet;
  } else {
    size=seed>.984?10.:clamp(scale*.38,1.,4.);
    symbol=seed>.984?5.:0.;
    line=.2+.53*seed;
  }
  ink=line*(1.-smoothstep(64.,229.,depth))*smoothstep(2.,18.,depth);
  ink*=.75+.25*sin(a*2.+v*.12-time);
  ink*=1.18-boost*.45;
  if(!dust){
    float quiet=dot(zones.yzw,vec3(.38,.42,.36))+dot(outskirts,vec3(.69,.36,.46));
    ink*=1.-quiet*(1.-.64*boost);
    if(whale.w>0.){
      vec3 toWhale=view(whale.xyz);
      vec2 gap=abs(xy*toWhale.z/lens-toWhale.xy);
      ink*=1.-.77*whale.w*(1.-smoothstep(.65,1.6,length(gap/vec2(46,18))));
    }
  }
  ink=min(1.,ink*(1.+ripple+wave));
  if(symbol==0. && stride>1)size*=stride==2?1.28:(stride==4?1.56:1.94);
  size=clamp(floor(size+.5),1.,32.);
  vec2 flow=(xy*velocity.z-lens*velocity.xy)*resolution*.5/max(d.z,15.);
  vec2 blur=flow*(dust?.038:.009);
  trail+=blur/max(size,length(blur)/3.);
  if(dust)trail+=xy*2.5+blur/max(size,length(blur)/12.);
  gl_PointSize=min(64.,size*(1.+length(trail)));
}`;

export const fragment = `#version 300 es
precision highp float;
uniform bool light;
uniform highp int passId;
uniform sampler2D atlas;
in float ink, symbol;
in vec2 trail;
out vec4 color;
void main(){
  bool outline=passId==1 || passId==2 || passId==4 || passId==5 || passId==7;
  bool blue=light!=(outline && symbol<0.);
  color=vec4(blue?vec3(18./255.,0,1):vec3(1),ink);
  if(outline)return;
  vec2 q=gl_PointCoord-.5;
  float len=length(trail);
  q*=1.+len;
  if(len>.001) {
    vec2 dir=vec2(trail.x,-trail.y)/len;
    q-=dir*clamp(dot(q,dir),-.5*len,.5*len);
  }
  if(max(abs(q.x),abs(q.y))>.5)discard;
  if(symbol>0.){
    vec2 uv=q*vec2(7,7)+vec2(2,3);
    if(uv.x<0.||uv.x>=4.||uv.y<0.||uv.y>=6.)discard;
    if(texelFetch(atlas,ivec2(uv)+ivec2(int(symbol)*5,0),0).a<.5)discard;
  }
}`;
