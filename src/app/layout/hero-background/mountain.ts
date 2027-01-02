// Copyright 2027 Leon Xia. MIT License.
// A photographic diorama. Distances are in units of the camera's focal length.
// All times are accumulated clocks. Weather changes never reset a trajectory.
import { lanterns } from './lanterns';
import { sunward } from './sunward';
import { shootingStar } from './meteor';
import { layers } from './layers';
import { porch } from './porch';
import { squallLight } from './squall';
import { lamplight } from './lamplight';
import { starlight } from './starlight';
export function mountain(): string {
  return /* wgsl */ `
struct Scene {
  screen: vec4f, // screen aspect, photo aspect, seconds, transition
  movement: vec4f, // eye x,y, branch phase and cloud advection
  weather: vec4f, // cloud cover, mean wind, gusts, precipitation
  sun: vec4f, // daylight, golden light, morning, altitude
  sizes: vec4f, // viewport css width/height, daylight progress, winter weight
  meteor: vec4f, // progress, offset, slope, strength
  birdAlpha: f32,
  plateLod: f32,
  targetSize: vec2f,
  canopy: vec4f, // two spring responses, gust front, cyclone
  storm: vec4f, // lightning intensity, source position, channel seed, age
  solar: vec4f, // local east, north, up, attenuated direct irradiance
  lanterns: f32,
}
@group(0) @binding(0) var<uniform> scene: Scene;
@group(0) @binding(1) var linearSampler:sampler;
@group(0) @binding(2) var oldSeason:texture_2d<f32>;
@group(0) @binding(3) var newSeason:texture_2d<f32>;
@group(0) @binding(4) var turbulence:texture_2d<f32>;
@group(0) @binding(5) var repeatSampler:sampler;

struct Vary { @builtin(position) pos:vec4f, @location(0) uv:vec2f, }
fn vertex(p:vec2f) -> Vary {
  return Vary(vec4f(p,0.,1.),p*vec2f(.5,-.5)+.5);
}
@vertex fn ground(@builtin(vertex_index) i:u32) -> Vary {
  let v = array(vec2f(-1.,-1.),vec2f(3.,-1.),vec2f(-1.,3.));
  return vertex(v[i]);
}
@vertex fn swift(@location(0) pos:vec2f) -> Vary {
  let lift = select(0.,.16,scene.screen.y<1.);
  return vertex(pos-vec2f(0.,lift));
}
fn noise(p:vec2f)->f32 {
  return textureSampleLevel(turbulence,repeatSampler,(p+.5)/256.,0.).r;
}
${layers}

// A plane of turbulent vapour with perspective compression at the horizon.
// Domain rotation on every octave suppresses the noise texture's grid.
fn vapour(p:vec2f)->f32{
  let basis=mat2x2f(vec2f(1.63,1.22),vec2f(-1.22,1.63));
  var q=p;
  var f=0.;
  var a=.515;
  for(var i=0;i<6;i++){
    f+=a*noise(q);
    q=basis*q+vec2f(17.7,31.8);
    a*=.503;
  }
  return f;
}
fn box(p:vec2f,a:vec2f,b:vec2f,feather:f32)->f32{
  let edge=smoothstep(a-feather,a,p)*(1.-smoothstep(b,b+feather,p));
  return edge.x*edge.y;
}
${lamplight}
${sunward()}
// Relight the registered daytime plate. Using the same geometry at dusk keeps
// the timber, porch and branches in the same place through every light change.
fn nightLand(p:vec2f,c:vec3f)->vec3f{
  let tall=scene.screen.y<1.;
  let grey=dot(c,vec3f(.2126,.7152,.0722));
  let moon=mix(c,vec3f(grey),.52)*vec3f(.188,.302,.535)+vec3f(.009,.019,.045);
  if(p.x<.36 || p.y<select(.27,.431,tall)){return moon;}
  let doorBase=select(vec2f(.773,.744),vec2f(.792,.659),tall);
  let q=(p-doorBase)/select(vec2f(.089,.35),vec2f(.082,.117),tall);
  let pane=(p-select(vec2f(.593,.508),vec2f(.615,.578),tall))/
      select(vec2f(.086,.167),vec2f(.082,.056),tall);
  let inside=box(q,vec2f(-.52,-1.),vec2f(.54,0.),.044);
  let jamb=(q+vec2f(-.11,.44))*vec2f(.71,1.58);
  let wood=smoothstep(.0,.22,c.r-c.b);
  let warm=(.31*exp(-dot(jamb,jamb))+.26*exp(-dot(pane,pane)))*wood;
  let glow=warm+.39*inside;
  let reflected=vec3f(1.02,.59,.236)*mix(c,vec3f(grey),.32);
  let cabin=moon*(1.-.68*min(glow,1.))+reflected*glow;
  return cabin;
}

${shootingStar}
fn timedSky(p:vec2f,source:vec3f,density:f32,shade:f32)->vec3f{
  let day=scene.sun.x;
  let rain=scene.weather.w;
  let hot=scene.sun.y*(1.-rain*.89)*(1.-.43*scene.weather.x);
  let dawn=scene.sun.z;
  let height=select(.473,.52,scene.screen.y<1.);
  let direction=skyRay(p);
  let facing=clamp(dot(direction,scene.solar.xyz),-1.,1.);
  let separation=max(0.,1.-facing);
  let horizon=1.-smoothstep(.026,.46,height-p.y);
  // The glow can extend around the frame even when the sun itself is out
  // of view. Use angular distance, never clamp the disc to a screen edge.
  let scattering=exp(-2.62*separation);
  let glow=exp(-12.*separation);
  let gradient=clamp(.46+.54*facing,0.,1.);
  let horizonColor=mix(vec3f(.68,.52,.615),mix(vec3f(1.13,.453,.149),vec3f(1.08,.679,.44),dawn),gradient);
  let twilight=mix(vec3f(.292,.346,.58),horizonColor,horizon);
  let evening=twilight*(1.-.44*density*shade)+
      (vec3f(.29,.16,.049)*scattering+vec3f(.52,.41,.24)*glow)*(1.-density*.64);
  let blue=mix(vec3f(.018,.063,.171),vec3f(.053,.201,.386),smoothstep(.02,.55,p.y));
  let dark=mix(blue,vec3f(.153,.204,.302)+.09*horizon-.081*shade,density*.78+rain*.13)+meteor(p,density);
  let altitude=sin(scene.sizes.z*3.141593);
  let lowSun=mix(vec3f(1.12,.931,.845),vec3f(1.027,.977,.957),dawn);
  let daylight=mix(dark,source*mix(lowSun,vec3f(.966,.995,1.006),altitude),day);
  let rim=vec3f(1.,.75,.42)*glow*glow*glow*mix(.54,.32,dawn);
  let halo=hot*(.53+.47*gradient);
  let lit=mix(daylight,evening,halo*.94)+hot*rim*(1.-density*.89);
  // Half-angle ~0.266 degrees. Chord distance is stable for tiny discs.
  let arc=length(direction-scene.solar.xyz);
  let aa=clamp(1./scene.targetSize.y,.00016,.002);
  let disc=1.-smoothstep(.00465-aa,.00465+aa,arc);
  let beam=scene.solar.w*(1.-smoothstep(.02,.96,density));
  // Reserve the brightest value for the disc and compress only the aureole.
  // The remaining sky keeps its colour when the Sun goes behind the ridge.
  let sky=lit+beam*vec3f(.27,.142,.038)*exp(-128.*separation);
  let ceiling=vec3f(.99,.898,.782);
  let knee=vec3f(.808,.664,.548);
  let shoulder=knee+(ceiling-knee)*(1.-exp(-max(vec3f(0.),sky-knee)/(ceiling-knee)));
  let strength=smoothstep(.01,.46,hot)*smoothstep(.55,.976,facing);
  let soft=mix(sky,min(sky,shoulder),strength);
  return mix(soft,vec3f(1.,.999,.961),disc*beam);
}

fn cloudField(p:vec2f)->vec3f{
  let cover=scene.weather.x;
  let z=1./max(.18,.74-p.y);
  let time=scene.movement.w;
  let at=vec2f((p.x-.36)*z*select(8.,2.72,scene.screen.y<1.) - time+38.2, z*5.25+8.8+.095*time);
  let body = vapour(at + vec2f(0.,noise(at*.71+time*.06)*.77));
  let threshold=mix(.764,.24,cover);
  let density=smoothstep(threshold-.055,threshold+.195,body);
  let shade=smoothstep(.42,.77,body);
  let high= smoothstep(.43,.75,noise(at*vec2f(.35,.74)+time*.26));
  return vec3f(density,shade,high);
}
${starlight}
fn atmosphere(p:vec2f,original:vec3f)->vec3f{
  let cover=scene.weather.x;
  let field=cloudField(p);
  let density=field.x;
  let shade=field.y;
  let high=field.z;
  let silver=mix(vec3f(1.,.992,.955),vec3f(.57,.65,.75),shade*cover+.04);
  let storm=scene.weather.w;
  let cloudColor=mix(silver,vec3f(.44,.50,.56)-.16*shade,.64*storm);
  let haze=mix(mix(original,vec3f(.68,.77,.86),cover*.23+.12*high),vec3f(.48,.56,.64),storm*.96);
  let skyline = mix(haze,cloudColor,density*.92);
  let squall=scene.canopy.w;
  let front=(high*.26+.62+.22*shade)*squall;
  let lit=mix(skyline,vec3f(.80,.85,.90),smoothstep(.28,.55,p.y)*.32);
  let base=timedSky(p,lit,density,shade);
  return base*(1.-.34*front);

}
${squallLight}
${porch}
${lanterns}
@fragment fn scenery(in:Vary)->@location(0) vec4f{
  let f=planes(in.uv);
  let p=f.p;
  let layer=seasonal(f);
  let color=layer.rgb;
  let sky=layer.sky;
  let rain=scene.weather.w;
  let over=scene.weather.x;
  var land=color;
  let luma=dot(color,vec3f(.2126,.7152,.0722));
  let altitude=sin(scene.sizes.z*3.141593);
  let tone=(1.-.135*over*over-.34*rain)*(.836+.164*altitude);
  let lowSun=mix(vec3f(1.126,.958,.86),vec3f(1.056,.996,.957),scene.sun.z);
  let grade=mix(lowSun,vec3f(1.),altitude);
  land=mix(color,vec3f(luma),.095*over+.43*rain)*tone*grade;
  let valley=(1.-smoothstep(.255,.347,p.x))*smoothstep(.02,.077,p.x)*
      (1.-smoothstep(.57,.81,p.y))*smoothstep(.41,.52,p.y);
  let mist=rain*(.083+valley*(.14+.17*noise(p*vec2f(6.,11.)-vec2f(scene.movement.w*.9,0.))))+
          scene.sizes.w*valley*.075*(1.-rain)*scene.sun.x;
  land=mix(land*vec3f(1.-.072*rain,1.,1.+rain*.08),vec3f(.56,.63,.70),mist);
  if(scene.sun.x>.0001 && p.x>.338 && p.y<.81 && sky<.998){
    land=facade(p,color,land);
  }
  if(scene.sun.x<.9999 || scene.sun.y>.0001){
    let moon=nightLand(p,color);
    let eye=skyRay(p);
    let lightSide=clamp(.50+.50*dot(eye,scene.solar.xyz),0.,1.);
    let evening=scene.sun.y*(1.-rain*.88)*(.52+.48*lightSide);
    let tint=mix(vec3f(1.18,.756,.504),vec3f(1.1,.856,.746),scene.sun.z);
    let day=land*mix(vec3f(1.),tint,evening);
    let dark=moon*(1.-.16*over-.22*rain);
    land=mix(dark,day,scene.sun.x);
    // Light in the valley and specular reflection on the lake.
    let water=select(.687,.624,scene.screen.y<1.);
    let glow=exp(-abs(p.y-water)*102.);
    let reflected=smoothstep(.025,.19,color.b-color.r);
    let reflectedSun=vec3f(scene.solar.xy,-scene.solar.z);
    let spec=exp(-14.*max(0.,1.-dot(eye,reflectedSun)));
    land+=valley*evening*vec3f(.29,.113,.045)*(.28*lightSide+glow*reflected*(.25+spec*2.));
    land+=mist*vec3f(.1,.13,.18)*(1.-scene.sun.x);
  }
  if(p.x>.37 && p.y>.61){
    land=porchLighting(p,color,land);
    if(scene.lanterns>.5){land=halloween(p,land);}
  }
  if(sky>.001) {
    let v=clamp(p.y,0.,.55);
    let clearWide=vec3f(111.,172.,240.)+v*(vec3f(80.,59.,33.)+v*vec3f(155.,93.,0.));
    let clearTall=vec3f(104.,163.,229.)+v*(vec3f(130.,98.,48.)+v*vec3f(90.,43.,0.));
    let clearSky=min(select(clearWide,clearTall,scene.screen.y<1.)/255.,vec3f(1.));
    land=mix(land,atmosphere(project(p,40.),clearSky),sky);
  }
  if(rain>.008){
    land=rainBank(p,f.horizon,sky,land,color);
    // Fine wind-driven wet sheen over the roof, no glints in the window.
    let wide=1.-smoothstep(.277,.389,p.y);
    let tall=1.-smoothstep(.456,.55,p.y);
    let roof=select(wide,tall,scene.screen.y<1.)*smoothstep(.35,.56,p.x)*smoothstep(.018,.145,color.r-color.b);
    land+=vec3f(.085,.112,.15)*roof*rain*(.33+.67*scene.sun.x)*luma;
  }
  if(scene.storm.x>0.){
    land=flashLight(p,sky,land,luma,valley);
  }
  return vec4f(room(p,land),1.);
}
@fragment fn bird(in:Vary)->@location(0) vec4f {
  let alpha=scene.birdAlpha*seasonal(planes(in.uv)).sky;
  return vec4f(.066,.092,.12,alpha);
}

// World-space precipitation is projected in three depth ranges. Each drop
// has an individual size, velocity, wind angle and shutter-length trail.
fn hash(x:f32)->f32{
  var p = fract(vec3f(x)*vec3f(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
struct RainVary { @builtin(position) pos:vec4f, @location(0) local:vec2f, @location(1) opacity:f32 }
@vertex fn drop(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->RainVary{
  let corner=array(vec2f(-1.,0.),vec2f(1.,0.),vec2f(1.,1.),vec2f(-1.,0.),vec2f(1.,1.),vec2f(-1.,1.));
  let a=corner[i];
  let seed=f32(id)+1.;
  let invZ=.22+pow(hash(seed+7.3),3.)*.92;
  let t=scene.screen.z;
  let velocity=.65+invZ*.98+hash(43.+seed)*.3;
  let rain=scene.weather.w;
  let gust=scene.canopy.z;
  let storm=scene.canopy.w;
  let wind=scene.weather.y;
  let h=hash(seed+4.6)*9.+t*velocity;
  let b=fract(h)*1.11-.055;
  // Hold lateral velocity for an individual trajectory. Wind changes
  // feed the next band of drops rather than teleporting existing streaks.
  let burst=sin(floor(h)*.67+seed*.028);
  let slope=(.025+.66*wind*wind+.43*storm+.08*burst*wind+.12*gust*wind)*(.83+hash(seed+37.32)*.32);
  let x=fract(hash(floor(h)*87.7+seed*1.7)+b*slope/scene.screen.x);
  let len=(7.+invZ*24.)*velocity*(.34+.41*rain+.08*storm);
  let xy=vec2f(x,b)+vec2f(a.x*(.46+.46*invZ)+a.y*slope*len,a.y*len)/scene.sizes.xy;
  return RainVary(vec4f(xy*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),a,
    (.14+.30*invZ)*(.48+.52*hash(seed+33.5))*(.67+.57*rain)*(.92+storm*.22*burst));
}
@fragment fn rainPixel(in:RainVary)->@location(0) vec4f{
  let a=(1.-abs(in.local.x))*sin(in.local.y*3.14159);
  return vec4f(.8,.88,.97,a*in.opacity*(.41+.59*scene.sun.x+.33*scene.storm.x));
}
`;
}
