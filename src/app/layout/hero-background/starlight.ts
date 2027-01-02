// Copyright 2027 Leon Xia. MIT License.
export const starlight = /* wgsl */ `
struct StarVertex {
  @builtin(position) pos:vec4f,
  @location(0) local:vec2f,
  @location(1) uv:vec2f,
  @location(2) tint:vec4f,
}
@vertex fn starVertex(@builtin(vertex_index) i:u32,@location(0) source:vec4f)->StarVertex {
  let corner=array(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,-1.),vec2f(1.,1.),vec2f(-1.,1.));
  let origin=framing(vec2f(0.));
  let size=framing(vec2f(1.))-origin;
  let center=(source.xy-origin)/size;
  let vmag=source.z;
  let bright=1.-smoothstep(-1.5,5.5,vmag);
  let core=max(.72/scene.targetSize.y,(.49+.78*bright*bright)/min(scene.sizes.y,1512.));
  let pixel=vec2f(scene.sizes.y/scene.sizes.x,1.)*core;
  let q=corner[i]*(3.5+3.5*bright);
  let uv=center+q*pixel;
  let white=vec3f(1.,.982,.945);
  let cool=mix(vec3f(.737,.845,1.),white,smoothstep(-.28,.61,source.w));
  let tint=mix(cool,vec3f(1.,.739,.494),smoothstep(.61,1.82,source.w));
  let wave=scene.screen.z;
  let phase=source.x*1731.+source.y*2156.;
  let flutter=1.+.041*sin(phase+wave*3.8)+.037*sin(phase*.57+wave*5.1);
  let light=clamp(1.52*exp(-.315*vmag),0.,1.)*(1.-smoothstep(4.4,6.35,vmag));
  return StarVertex(vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),q,uv,vec4f(tint,light*flutter));
}

@fragment fn starLight(in:StarVertex)->@location(0) vec4f {
  let r=dot(in.local,in.local);
  let intensity=in.tint.w;
  let spot=exp(-r*.82)+intensity*.146*exp(-r*.098);
  if(spot*intensity<.002){discard;}
  let f=planes(in.uv);
  let sky=seasonal(f).sky;
  if(sky<=.001){discard;}
  let cover=scene.weather.x;
  let cloud=cloudField(project(f.p,40.)).x;
  let transmission=(1.-cloud)*(1.-smoothstep(.5,.95,cover))*(1.-smoothstep(0.,.23,scene.weather.w));
  let night=(1.-smoothstep(.018,.32,scene.sun.x))*(1.-smoothstep(.04,.72,scene.sun.y));
  return vec4f(in.tint.rgb,clamp(spot*intensity*night*sky*transmission,0.,1.));
}
`;
