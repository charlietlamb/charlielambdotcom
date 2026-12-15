import { PERIOD } from "./city";

export const vertex = `#version 300 es
precision highp float;
uniform vec3 camera, velocity;
uniform bool outline;
uniform int stride;
uniform vec2 lens, look, cursor, resolution;
uniform float time, boost, launch;
out float ink, symbol;
out vec2 trail;

const float period=${PERIOD}.0;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hash(float x) {return fract(52.982*fract(x*.06711056));}
vec2 lot(float id){return vec2(mod(id,8.)-3.5,floor(id/8.)-3.)*60.;}
float height(float id){return 110.+hash(id*29.3)*101.;}
vec3 wrap(vec3 p){return mod(p-camera+period*.5,period)-period*.5;}
vec3 view(vec3 d){
  d.zx=turn(-look.x)*d.zx;
  d.zy=turn(-look.y)*d.zy;
  return d;
}

void skyline(float id){
  vec2 block=lot(id);
  vec3 center=wrap(vec3(block.x,60.,block.y));
  float range=length(center);
  float fade=smoothstep(48.,105.,range)*(1.-smoothstep(152.,234.,range));
  if(fade==0.)return;
  int edge=gl_VertexID/2;
  float end=float(gl_VertexID%2);
  const float base=-97.;
  float roof=base+height(id);
  float width=7.+6.*hash(5.3*id);
  float tier=roof-8.-22.*hash(id*7.);
  vec3 p;
  if(edge<16){
    // Each corner runs up the shaft, across a setback, then around the crown.
    int stepIndex=edge%4+gl_VertexID%2;
    vec2 corner=vec2[4](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,1))[edge/4];
    if(stepIndex==4)corner=vec2(-corner.y,corner.x);
    p.xz=corner*width*(stepIndex>=2?.62:1.);
    p.y=float[5](base,tier,tier,roof,roof)[stepIndex];
    fade*=1.-.48*smoothstep(-32.,32.,dot(center.xz,corner));
  } else if(edge==16){
    p=vec3(.32*width,roof+end*(8.+hash(id*13.)*28.),0.);
  } else {
    if(hash(id*11.)>.46)return;
    p=vec3(60.*end,hash(id*3.)*39.-34.+3.*float(edge-17),0.);
  }
  vec3 d=view(center+p);
  gl_Position=vec4(d.xy*lens,d.z-2.,d.z);
  ink=fade*(.18-.09*boost)*smoothstep(-98.,-35.,p.y);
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
  if(outline){skyline(layer);return;}
  int id=gl_VertexID*stride;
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
  ink=min(1.,ink*(1.+ripple+wave));
  if(symbol==0. && stride==2)size*=1.28;
  size=clamp(floor(size+.5),1.,32.);
  vec2 flow=(xy*velocity.z-lens*velocity.xy)*resolution*.5/max(d.z,15.);
  vec2 blur=flow*(dust?.038:.009);
  trail+=blur/max(size,length(blur)/3.);
  if(dust)trail+=xy*2.5+blur/max(size,length(blur)/12.);
  gl_PointSize=min(64.,size*(1.+length(trail)));
}`;

export const fragment = `#version 300 es
precision highp float;
uniform bool light, outline;
uniform sampler2D atlas;
in float ink, symbol;
in vec2 trail;
out vec4 color;
void main(){
  color=vec4(light?vec3(18./255.,0,1):vec3(1),ink);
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
