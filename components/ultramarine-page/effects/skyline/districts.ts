import { codeStart } from "./city";

export const districts = `
float localTime(float id){return time+hash(id*1.345)*54.;}
float density(float id){
  float sparse=outskirts.x+outskirts.z;
  return 1.-sparse*smoothstep(.14,.4,hash(id*4.731));
}
float dissolving(float id){
  return zones.w*smoothstep(-.7,.5,sin(time*.85+id*11.));
}
float folding(float id){
  return smoothstep(.9,.99,sin(localTime(id)*.18))*step(.79,hash(id*4.3));
}
vec3 towerPoint(vec3 center,vec3 p,float id){
  float hinge=terrace(id)-36.;
  if(p.y>hinge)p.xy=vec2(0,hinge)+turn(folding(id)*2.53)*(p.xy-vec2(0,hinge));
  float nearWall=1.-smoothstep(12.,55.,length(center.xz));
  p.xz*=1.+.096*nearWall*sin(p.y*.19-6.*time);
  p.y+=zones.x*.15*max(p.y,0.)+weather.y*(9.+6.*sin(id+time));
  p.y=mix(p.y,-p.y,outskirts.y);
  p.y=mix(p.y,.52*p.y+20.*sin(id+time*.29),outskirts.z);
  return center+p;
}

void stroke(vec3 pos,float intensity){
  vec3 d=view(pos);
  gl_Position=vec4(d.xy*lens,d.z-2.,d.z);
  ink=intensity;
  symbol=0.;
}
void speck(vec3 pos,float intensity,float glyph,float size){
  vec3 d=view(pos);
  if(d.z<2.)return;
  gl_Position=vec4(d.xy*lens/d.z,0.,1.);
  gl_PointSize=size;
  symbol=glyph;
  trail=vec2(0.);
  ink=intensity;
}
void scenery(bool glyph){
  float range=length(detail.xyz);
  float alpha=detail.w*smoothstep(5.,23.,range)*(1.-smoothstep(128.,212.,range))*(1.-boost*.58);
  if(glyph)speck(detail.xyz,alpha,${codeStart}.+mod(float(gl_VertexID),6.),clamp(730./max(1.,range),3.,12.));
  else stroke(detail.xyz,alpha);
}

vec3 flock(vec3 center,float id,float bird){
  float a=time*.24+id-.08*bird;
  vec2 orbit=vec2(cos(a),sin(a));
  center.xz+=orbit*(27.+bird*2.);
  center.y+=height(id)-78.+4.*sin(a*3.)+bird;
  float panic=1.-smoothstep(12.,55.,length(center));
  center.xz+=orbit*panic*(11.+bird*5.);
  center.y+=panic*(9.+bird*4.);
  return center;
}
float binary(float id){return smoothstep(.66,.95,sin(id*1.51+time*.61));}

void fittings(){
  vec3 center=lots[gl_VertexID/128];
  float range=length(center);
  if(range>206.)return;
  float id=building(center);
  float fade=density(id)*(1.-smoothstep(114.,206.,range))*smoothstep(18.,46.,range)*(1.-boost*.76);
  if(fade<.01)return;
  int edge=gl_VertexID%128/2;
  float f=float(gl_VertexID%2);
  float roof=height(id)-97., width=span(id);
  float seed=hash(id*.453);
  float hub=26.*sin(id*1.53);
  vec3 p;
  float a=.6;
  if(edge<16){
    // Whole floors switch between night shifts.
    float floorId=floor(float(edge)/4.);
    float windowId=mod(float(edge),4.);
    float lit=sin(time*.42+id*7.+floorId*2.5);
    if(hash(id+float(edge)*5.)<.28)return;
    p=vec3(width*(windowId*.43-.78+f*.24),mix(-62.,terrace(id)-9.,.12+.23*floorId),-width);
    a=.09+.64*smoothstep(-.24,.13,lit);
  }else if(edge<32){
    if(zones.z>.15){
      // Air intakes set in the factory walls.
      float theta=6.283*(float(edge-16)+f)/16.;
      p=vec3(cos(theta)*width,hub+sin(theta)*width,-width-.6);
      a=zones.z*.76;
    }else{
      if(seed>.37 && outskirts.z<.3)return;
      float tree=floor(float(edge-16)/8.);
      float branch=mod(float(edge),8.);
      float angle=branch*2.4+id;
      float reach=branch==0.?0.:f*(2.+sin(branch));
      float h=branch==0.?f*8.:2.+branch*.7+f*2.;
      p=vec3((tree-.5)*6.+cos(angle)*reach+h*.16*sin(time+id),roof+h,sin(angle)*reach);
    }
  }else if(edge<44){
    if(zones.z<.01)return;
    float blade=float(edge-32);
    float theta=floor(blade*.5)*1.0472+time*1.4+mod(blade,2.)*.28+f*.3;
    float r=width*mix(.13,.89,f);
    p=vec3(cos(theta)*r,hub+sin(theta)*r,-width-.6);
    a=zones.z*.8;
  }else if(edge<52){
    if(zones.z<.01 || seed>.5)return;
    float pipe=floor(float(edge-44)/2.);
    float offset=mod(float(edge),2.)+f;
    p=vec3(width+pipe*1.45,-82.+offset*45.,pipe-2.);
    if(offset==2.)p.x+=33.;
    a=zones.z*.52;
  }else{
    if(outskirts.z<.01)return;
    // Stepped service decks and short hanging cables.
    int k=(edge+int(f))%4;
    float x=k<2?-1.:1., z=k==1 || k==2?1.:-1.;
    if(edge<60){
      float lower=step(56.,float(edge));
      p=vec3(x*(width+1.8-3.*lower),-97.-lower*4.,z*(width+1.-3.*lower));
      a=outskirts.z*(.61-.31*lower);
    }else{
      float t=hash(id+float(edge)*1.53);
      p=vec3((t-.5)*width*1.4,-101.-f*(6.+t*19.),2.-width);
      a=outskirts.z*.31*(1.-f);
    }
  }
  stroke(towerPoint(center,p,id),fade*a*(1.-dissolving(id)));
}

float opening(vec3 p){
  vec3 pos=p+camera+sector*period;
  float gap=1.;
  for(int i=0;i<8;i++){
    float age=time+1.-recent[i].w;
    if(age>=1.)continue;
    float radius=mix(31.,0.,smoothstep(.25,.93,age));
    gap=min(gap,smoothstep(radius,radius+10.,length(pos-recent[i].xyz)));
  }
  return gap;
}

void atmosphere(){
  vec3 center=lots[gl_VertexID/80];
  float r=length(center);
  if(r>228.)return;
  float id=building(center);
  float k=mod(float(gl_VertexID),80.);
  float seed=hash(id*2.3+k*1.786);
  float alpha=(1.-smoothstep(168.,228.,r))*(1.-.64*boost);
  float glyph=${codeStart}.+floor(seed*6.);
  vec3 p;
  if(k<32.){
    if(weather.x<.01)return;
    float h=fract(seed-time*(.29+.13*hash(k)));
    p=center+vec3(57.*(hash(id+k*1.178)-.5)+6.*h,240.*(h-.5),58.*(hash(id+k*2.79)-.5));
    alpha*=weather.x*.68*sin(3.14159*h);
  }else if(k<51.){
    // Low banks of ASCII mist.
    float a=k*2.4+id;
    p=center+vec3(31.*cos(a)+14.*sin(id+time*.26),-67.+10.*sin(id+time*.34)+seed*3.,24.*sin(a));
    glyph=1.+floor(seed*6.);
    alpha*=.23;
  }else if(k<65.){
    if(hash(id*13.)>.39)return;
    float h=fract(seed+time*.34);
    vec3 vent=vec3(0,height(id)-97.,0);
    p=towerPoint(center,vent,id)+vec3(h*(sin(k+time)*4.+7.),h*18.,h*cos(k)*4.);
    glyph=1.+floor(seed*4.);
    alpha*=density(id)*.46*(1.-h);
  }else if(k<77.){
    if(hash(id*5.5+8.*13.1)>.14)return;
    float a=binary(id);
    p=flock(center,id,mod(k,4.))+a*vec3(8.*(seed-.5),-9.*hash(k*7.),0.);
    glyph=${codeStart}.+mod(k,2.);
    alpha*=a;
  }else{
    // Loose particles lift away from the pavement during a gravity shift.
    if(weather.y==0.)return;
    p=center+vec3(38.*(seed-.5),-97.+weather.y*(86.+53.*sin(k+time)),13.);
    alpha*=weather.y;
  }
  float range=length(p);
  if(range>155.)return;
  if(k<51.)alpha*=opening(p);
  speck(p,alpha*smoothstep(12.,34.,range)*(1.-smoothstep(77.,155.,range)),glyph,clamp(830./max(1.,range),5.,13.));
}
`;
