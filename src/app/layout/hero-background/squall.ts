// Copyright 2027 Leon Xia. MIT License.
export const squallLight = /* wgsl */ `
// A single moving extinction field on both sides of the ridge. Depth is
// highest in the gap between the pines, falls through the lake and clears
// before the porch. Near branches are excluded by their edge coverage.
fn rainBank(p:vec2f, h:f32, sky:f32, base:vec3f, plate:vec3f)->vec3f {
  let tall=scene.screen.y<1.;
  let depth=p.y-h;
  let rain=scene.weather.w;
  let cyclone=scene.canopy.w;
  let speed=scene.movement.w;
  let gust=scene.canopy.z;
  let day=scene.sun.x;
  let tint=mix(vec3f(.104,.142,.208),vec3f(.426,.484,.535),day);
  let wet=base*(1.-rain*.074-cyclone*.062);
  let nearRain=mix(wet,tint,(.034*rain+.056*cyclone)*(1.-sky));
  if(depth<-.215 || depth>.343){return nearRain;}
  let x=p.x*scene.screen.y;
  let gap=select(smoothstep(.018,.073,p.x)*(1.-smoothstep(.285,.35,p.x)),
                 1.-smoothstep(.345,.426,p.x),tall);
  let blue=smoothstep(.018,.125,plate.b-plate.r);
  let behind=mix(gap,1.,blue*(1.-smoothstep(.025,.085,depth)));
  let falloff=1.-smoothstep(.025,select(.336,.21,tall),depth);
  let extent=mix(behind*smoothstep(-.045,.008,depth),1.,sky);
  if(extent<.001){return nearRain;}
  // Crosswind shears the lower cloud deck and carries narrower threads
  // of spray through the valley. No horizontal bands or hard cut at y=h.
  let q=vec2f(3.1*x-speed*.62,12.4*depth-speed*.061);
  let low=noise(q);
  let wisp=noise(q*vec2f(2.1,2.94)+vec2f(-.52*speed,4.1*low));
  let spray=noise(vec2f((x-depth)*9.4-speed*2.15,22.*depth+2.6*low));
  let vapor=.52*low+.33*wisp+.15*spray;
  let thickness=smoothstep(-.21,-.027,depth+.061*(vapor-.5))*falloff;
  let cloud=mix(vec3f(.095,.141,.204),vec3f(.394,.449,.502),day)
           +(.036+.098*day)*(vapor-.44);
  let bank=rain*rain*(.25+.29*vapor)+cyclone*(.36+.19*vapor+.047*gust);
  let fog=min(.945,bank)*extent*thickness;
  return mix(nearRain,cloud,fog);
}

// Keep a stroke fixed in world space while its channel cools. Multiple
// scales of irregularity plus two forks which share their parent's origin.
fn channel(y:f32, seed:f32)->f32 {
  return (noise(vec2f(y*16.,seed))-.5)*.051+
         (noise(vec2f(y*44.,seed+11.))-.5)*.023+
         (noise(vec2f(y*129.,seed+17.))-.5)*.009+
         (noise(vec2f(y*349.,seed+29.))-.5)*.0035+
         (noise(vec2f(y*801.,seed+33.))-.5)*.0013;
}
fn filament(d:f32, r:f32)->f32 {
  let z=abs(d)/r;
  return .94*exp(-z*z)+.39*exp(-z*.36)+.125*exp(-z*.074);
}
fn flashLight(p:vec2f, sky:f32, base:vec3f, luma:f32, valley:f32)->vec3f {
  let tall=scene.screen.y<1.;
  let phase=scene.storm;
  let night=1.-scene.sun.x;
  let center=select(phase.y,.386+1.46*(phase.y-.21),tall);
  let x=(p.x-center)*scene.screen.y;
  let y=p.y-select(0.,.052,tall);
  let seed=phase.z;
  let source=vec2f(x*3.7,(y-.275)*4.15);
  let reach=exp(-dot(source,source));
  let blue=vec3f(.725,.841,1.);
  let halo=(.32+.24*night)*reach*(.65+.5*noise(p*vec2f(17.,26.)+seed));
  let terrain=(.014+.096*luma+.122*valley)*(.57+.73*night)*(.39+1.6*reach);
  var brightness=mix(terrain,halo,sky);
  if(sky>.001 && abs(x)<.19 && y>.07 && phase.w<.57){
    let bend=(fract(seed)-.5)*.63;
    let dis=x-(y-.31)*bend-channel(y,seed);
    let width=clamp(.86/scene.sizes.y,.00072,.00168);
    let leader=filament(dis,width);
    let k=.206+.047*fract(seed*7.);
    let l=.302+.043*fract(seed*13.);
    let left=dis+(y-k)*.61+.73*(channel(y,seed+47.)-channel(k,seed+47.));
    let right=dis-(y-l)*.85+.65*(channel(y,seed+61.)-channel(l,seed+61.));
    let forks=.58*filament(left,.63*width)*smoothstep(k-.001,k+.002,y)*(1.-smoothstep(k+.033,k+.143,y))
             +.47*filament(right,.52*width)*smoothstep(l-.001,l+.002,y)*(1.-smoothstep(l+.016,l+.11,y));
    let release=1.-smoothstep(.21,.57,phase.w);
    brightness+=sky*(leader+forks)*smoothstep(.087,.193,y)*release;
  }
  // Cloud and reflected light have a bounded response. Only the tiny hot
  // core of the stroke can approach white. Room lighting is composited next.
  let energy=brightness*phase.x;
  return mix(base,vec3f(.95,.97,1.),clamp(blue*energy,vec3f(0.),vec3f(1.)));
}
`;
