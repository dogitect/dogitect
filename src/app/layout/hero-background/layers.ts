// Copyright 2027 Leon Xia. MIT License.
// The registered timber cutout is shared by all four seasons.
export const layers = /* wgsl */ `
@group(0) @binding(6) var travelGuard:texture_2d<f32>;
@group(0) @binding(7) var timber:texture_2d<f32>;
@group(0) @binding(8) var study:texture_2d<f32>;

struct Planes { p:vec2f, shift:vec2f, horizon:f32, }
struct Sample { rgb:vec3f, sky:f32, }

fn framing(uv:vec2f)->vec2f {
  let aspect=scene.screen.x/scene.screen.y;
  let size=min(vec2f(aspect,1./aspect),vec2f(1.))*.964;

  // Protect the doorstep in panoramic crops, and the open door in a square.
  let base=max(.5*(1.-size),vec2f(.824-size.x,.937-size.y));
  let tallBase=vec2f(.50,.577)*(1.-size);
  return uv*size+select(base,tallBase,scene.screen.y<1.);
}
fn project(p:vec2f,depth:f32) -> vec2f {
  return p + scene.movement.xy*vec2f(.016,.012)/depth;
}
// Branch loading is measured from each trunk, not from a horizontal band.
// The trunk silhouettes and roots remain rigid, including at the roof edge.
fn planes(uv:vec2f)->Planes {
  let p=framing(uv);
  let tall=scene.screen.y<1.;
  let h=select(.469,.518,tall);
  if(p.y>=h){return Planes(p,vec2f(0.),h);}
  let t=scene.movement.z;
  let wind=scene.weather.y;
  let area=scene.canopy;
  let axisA=select(.412-.017*p.y,.613-.028*p.y,tall);
  let axisB=select(.531-.044*p.y,.762+.039*p.y,tall);
  let d=abs(p.x-vec2f(axisA,axisB));
  let radius=select(vec2f(.011,.019),vec2f(.019,.033),tall);
  let reach=select(vec2f(.071,.103),vec2f(.127,.166),tall);
  let free=smoothstep(radius,reach,d);
  let flex=free.x*free.y;
  let opening=select(.329-.117*smoothstep(.01,.35,p.y),
                     .718-.341*smoothstep(.015,.337,p.y),tall);
  let near=1.-smoothstep(opening-.035,opening+.035,p.x);
  // The same pressure travels across the canopy with a phase delay.
  // Keep displacement continuous at the top and inside the texture overscan.
  let edge=smoothstep(vec2f(0.),vec2f(.081,.047),p);
  let extension=smoothstep(select(.012,.024,tall),select(.242,.52,tall),p.x);
  let load=mix(area.x,area.y,extension*.78);
  let amplitude=.035+.83*wind*wind+.34*area.w;
  let wave=sin(t*1.33-14.*p.x+15.*p.y);
  let flutter=amplitude*(.61*sin(2.51*t+51.*p.y-22.*p.x)+.39*wave);
  let span=select(1.,2.05,tall);
  let lift=.0052*load+.0026*flutter;
  let pine=edge*extension*vec2f(-span*(.0102*load+.0017*flutter),lift)
           +edge*vec2f(.0046,.0032)*scene.movement.xy;
  let upper=1.-smoothstep(h-.139,h-.008,p.y);
  // Leaders tilt through a small angle around their root. Most movement is
  // confined to branch ends. The shared timber safety mask is applied last.
  let crown=1.-smoothstep(select(.0,.244,tall),h-.016,p.y);
  let lean=area.x*.00155*crown;
  let response=mix(area.x,area.y,flex*.76)+.22*amplitude*wave;
  let drift=flex*(.0077*response+.0013*flutter);
  let fir=upper*vec2f(-span*(lean+drift),
      edge.y*flex*(.0036*response*sin(16.*p.y+.54*t)+.002*flutter));
  let leftAxis=select(1.-(1.-smoothstep(.004,.063,abs(p.x-.021)))*
               smoothstep(.264,.422,p.y),1.,tall);
  let tree=mix(fir,pine*upper*leftAxis,near);
  return Planes(p,tree,h);
}
fn seasonal(f:Planes)->Sample {
  // Pixel-accurate packing bounds in the 8K landscape / 6K portrait coordinate system.
  let tall=scene.screen.y<1.;
  let ratio=vec2f(textureDimensions(oldSeason));
  let offset=select(vec2f(ratio.x*.34375,0.),vec2f(1296.,2112.),tall);
  let raster=ratio;
  let local=(f.p*raster-offset)/vec2f(textureDimensions(timber));
  var front=vec4f(0.);
  if(all(local>=vec2f(0.)) && all(local<=vec2f(1.))){
    front=textureSampleLevel(timber,linearSampler,local,scene.plateLod);
    if(front.a>.9999){return Sample(front.rgb,0.);}
  }
  var uv=f.p;
  if(f.p.y<f.horizon){
    let pinned=textureSampleLevel(travelGuard,linearSampler,f.p,0.).r;
    uv+=f.shift*(1.-smoothstep(0.,.98,pinned));
  }
  var back=textureSampleLevel(oldSeason,linearSampler,uv,scene.plateLod);
  if(scene.screen.w>.0001){
    back=mix(back,textureSampleLevel(newSeason,linearSampler,uv,scene.plateLod),scene.screen.w);
  }
  // Premultiplied edges survive filtering. The sky is rendered behind both layers.
  let layer=front+back*(1.-front.a);
  return Sample(layer.rgb/max(.004,layer.a),1.-layer.a);
}
`;
