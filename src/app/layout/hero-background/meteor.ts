// Copyright 2027 Leon Xia. MIT License.
import type { Sky } from './conditions';
import type { Light } from './light';

type MeteorClock = (
  dt: number,
  sky: Pick<Sky, 'cloud' | 'rain'> & Pick<Light, 'daylight' | 'warmth'>,
  quiet: boolean,
  frame: Float32Array
) => void;

// Only count foreground time in a dark, reasonably clear sky.
export function meteorClock(
  mode: 'natural' | 'single' = 'natural',
  random: () => number = Math.random
): MeteorClock {
  let delay = mode === 'single' ? 2.8 : 45 + random() * 105;
  let age = -1;
  let duration = 1;
  let shift = 0;
  let slope = 0;
  let intensity = 0;
  return (dt, sky, quiet, frame) => {
    frame[23] = 0;
    if (
      quiet ||
      sky.daylight > 0.035 ||
      sky.warmth > 0.03 ||
      sky.rain > 0.16 ||
      sky.cloud > 0.83
    ) {
      age = -1;
      return;
    }
    if (age < 0) {
      delay -= dt;
      if (delay > 0) {
        return;
      }
      age = 0;
      duration = 1.12 + random() * 0.38;
      shift = random() - 0.5;
      slope = random() - 0.5;
      intensity = 0.88 + random() * 0.24;
      delay = mode === 'single' ? Infinity : 180 + random() * 300;
    }
    age += dt;
    if (age >= duration) {
      age = -1;
      return;
    }
    frame[20] = age / duration;
    frame[21] = shift;
    frame[22] = slope;
    frame[23] = intensity * (1 - sky.cloud * 0.55);
  };
}

// The tail is the fading path already traversed. Both the incandescent tip
// and the trail are behind the cloud field and the moving tree silhouette.
export const shootingStar = /* wgsl */ `
fn meteor(p:vec2f,cloud:f32)->vec3f {
  let a=scene.meteor;
  if(a.w<=0.){return vec3f(0.);}
  let tall=scene.screen.y<1.;
  let top=framing(vec2f(0.)).y;
  let start=select(vec2f(.328,.157),vec2f(.714,.105),tall);
  // Carry the luminous head below the lowest local ridge. The terrain's
  // fractional coverage in seasonal() clips the head, never a time cutoff.
  let end=select(vec2f(.127,.555),vec2f(.291,.594),tall);
  let origin=vec2f(start.x+a.y*.039,max(start.y+a.z*.062,top+.024));
  let finish=vec2f(max(end.x+a.y*.062,framing(vec2f(0.)).x+.022),end.y+a.z*.027);
  if(origin.y>finish.y-.044){return vec3f(0.);}
  let metric=vec2f(scene.screen.y,1.);
  let arc=(finish-origin)*metric;
  let v=(p-origin)*metric;
  let travel=dot(v,arc)/dot(arc,arc);
  let head=a.x*1.28;
  let lag=head-travel;
  if(travel<-.01||lag<-.04||lag>.45){return vec3f(0.);}
  let px=.964*min(1.,scene.screen.y/scene.screen.x)/scene.sizes.y;
  let radius=clamp(.82*px,.00043,.00145);
  let d=(v-travel*arc)/radius;
  let side=dot(d,d);
  let delta=(v-head*arc)/radius;
  let spot=dot(delta,delta);
  let trail=pow(clamp(1.-lag/.45,0.,1.),2.3)*smoothstep(0.,.066,travel)*
     (1.-smoothstep(.735,1.,a.x)) * smoothstep(-.006,.001,lag);
  let shaft=exp(-side*(1.03+lag*2.))+.13*exp(-.091*side);
  let tip=(1.45*exp(-.41*spot)+.24*exp(-.039*spot));
  let light=vec3f(.67,.829,1.)*trail*shaft+vec3f(1.,.974,.898)*tip;
  return light*a.w*smoothstep(0.,.102,a.x)*(1.-cloud*.95);
}
`;
