// Copyright 2027 Leon Xia. MIT License.
import { view } from './sky-view';

// Inverse of StarField.project. The sky and the reflected sky use these
// same rays even after responsive cropping. Keep solar ephemerides in ENU.
export function sunward(): string {
  return /* wgsl */ `
fn skyRay(p:vec2f)->vec3f {
  let side=(p.x-.5)*scene.screen.y;
  let rise=.5-p.y;
  let forward=vec2f(${view.east},${view.north});
  let right=vec2f(forward.y,-forward.x);
  let depth=${view.focal}*${view.cp}-rise*${view.sp};
  let up=${view.focal}*${view.sp}+rise*${view.cp};
  return normalize(vec3f(forward*depth+right*side,up));
}
// +x is east along the wall. +z points out of the doorway to the south.
// Transform the direction TO the Sun, never the incoming ray or camera yaw.
fn cabinSun()->vec3f {
  let s=scene.solar.xyz;
  return vec3f(s.x,s.z,-s.y);
}
// An inverse projection of the facade, distinct from the floor plane. The
// dimensions of the opening and posts are shared with the desk light model.
fn facade(p:vec2f, albedo:vec3f, land:vec3f)->vec3f{
  let tall=scene.screen.y<1.;
  let uv=(p*vec2f(textureDimensions(oldSeason))-
    select(vec2f(f32(textureDimensions(oldSeason).x)*.34375,0.),vec2f(1296.,2112.),tall))/
    vec2f(textureDimensions(timber));
  if(any(uv<vec2f(0.))||any(uv>vec2f(1.))){return land;}
  let weight=textureSampleLevel(timber,linearSampler,uv,scene.plateLod).a;
  if(weight<.02){return land;}
  let local=cabinSun();
  let warm=scene.sun.y*(1.-.88*scene.weather.w);
  let tint=mix(vec3f(1.03,.972,.92),vec3f(1.29,.81,.50),warm);
  let over=scene.weather.x;
  let intensity=scene.solar.w;
  let light=tint*intensity;
  // In registered plate coordinates the soffit's lower boundary is curved.
  // Restrict facade shadows to surfaces below this edge and out of the sky.
  let eave=select(.443-.067*p.x-.061*p.x*p.x,.5585-.030*p.x-.0128*p.x*p.x,tall);
  let seam=select(.678+.1138*p.x,.642+.032*p.x,tall);
  let doorX=select(vec2f(.818,.898),vec2f(.833,.901),tall);
  let progress=smoothstep(doorX.x-.002,doorX.x+.002,p.x)*
     (1.-smoothstep(doorX.y-.002,doorX.y+.003,p.x));
  let extended=clamp((p.x-doorX.x)/(doorX.y-doorX.x),0.,1.);
  let base=seam+progress*extended*select(.023,.010,tall);
  if(p.y>base+.018){return land;}
  let roofN=vec3f(0.,.80,.60);
  let surface=max(0.,dot(roofN,local));
  let roof=land*(vec3f(.735,.785,.844)+light*sqrt(surface)*.406);
  let below=smoothstep(eave-.001,eave+.005,p.y);
  if(below<.001){return mix(land,roof,weight);}
  let u=(p.x-select(.771,.79,tall))/select(.0904,.0825,tall);
  let v=clamp((seam-p.y)/max(.02,seam-eave)*2.52,0.,2.52);
  let hit=vec3f(u,v,.005);
  let vis=porchSunVisibility(hit,local,tall);
  let ambient=mix(vec3f(.64,.706,.809),vec3f(.712,.739,.788),over);
  let direct=light*vis*sqrt(max(0.,local.z));
  // Compress illumination baked into the reflected colour, while retaining
  // the original seams and grain. The mip sample isolates the local detail.
  let wood=textureSampleLevel(timber,linearSampler,uv,4.);
  let broad=dot(wood.rgb,vec3f(.299,.587,.114))/max(.07,wood.a);
  let surfaceColor=albedo*clamp(.73+.27*.47/max(.12,broad),.74,1.51);
  let wet=1.-.31*scene.weather.w;
  let bounce=mix(vec3f(.00),vec3f(.14,.047,.007),warm);
  let corrected=surfaceColor*wet;
  var result=corrected*(ambient+bounce+direct*.59);
  let leaf=box(p,select(vec2f(.819,.401),vec2f(.833,.54),tall),
                  select(vec2f(.896,.805),vec2f(.899,.681),tall),.005);
  let face=max(0.,dot(local,vec3f(-.478,0.,.878)));
  // The door swings toward the porch. Its face is lit from the opening side.
  let threshold=2.52-v;
  let across=vec2f(u,.28)+local.xz*threshold/max(.002,local.y);
  let doorLight=smoothstep(1.8,1.93,across.y)+smoothstep(4.06,4.2,-across.x);
  result=mix(result,corrected*(ambient+bounce+light*sqrt(face)*.57*min(1.,doorLight)),leaf);
  let a=clamp((p.y-eave)/(base-eave),0.,1.);
  let centres=select(mix(vec3f(.442,.637,.962),vec3f(.438,.633,.968),a),
                     mix(vec3f(.466,.652,.952),vec3f(.460,.649,.955),a),tall);
  let widths=select(vec3f(.016,.0137,.024),vec3f(.016,.014,.0215),tall);
  let radial=(p.x-centres)/widths;
  let d=select(select(radial.z,radial.y,abs(radial.y)<abs(radial.z)),radial.x, p.x<.54);
  if(abs(d)<1.1){
    let n=vec3f(d,0.,sqrt(max(0.,1.-d*d)));
    let directPost=max(0.,dot(n,local));
    let reach=select(1.46,1.15,tall)+n.z*.17+local.z*threshold/max(.002,local.y);
    let side=u+local.x*threshold/max(.002,local.y);
    let show=max(smoothstep(1.81,1.93,reach),max(smoothstep(4.04,4.22,-side),smoothstep(3.27,3.43,side)));
    let lit=corrected*(ambient+bounce+light*sqrt(directPost)*.55*show);
    result=mix(result,lit,1.-smoothstep(.86,1.08,abs(d)));
  }
  // Roll off specular highlights in display colour without clipping grain.
  let high=max(result.x,max(result.y,result.z));
  let soft=.81+.19*(1.-exp(-max(0.,high-.81)/.19));
  result*=min(1.,soft/max(.001,high));
  let blend=1.-smoothstep(base+.003,base+.017,p.y);
  return mix(land,mix(roof,result,below),weight*blend);
}
`;
}
