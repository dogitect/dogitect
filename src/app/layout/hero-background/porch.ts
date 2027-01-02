// Copyright 2027 Leon Xia. MIT License.
// The study is recessed behind the doorway and window.
export const porch = /* wgsl */ `
fn ellipse(p:vec2f, centre:vec2f, radius:vec2f)->f32{
  let q=(p-centre)/radius;
  return exp(-dot(q,q));
}
fn unit(q:vec2f)->bool { return all(q>=vec2f(0.)) && all(q<=vec2f(1.)); }
fn room(p:vec2f,land:vec3f)->vec3f{
  if(p.x<.55 || p.x>.85 || p.y<.38 || p.y>.76){return land;}
  let tall=scene.screen.y<1.;
  let daylight=scene.sun.x;
  // Original registration grid, independent of the exterior plate's resolution.
  let plate=select(vec2f(1671.,941.),vec2f(941.,1671.),tall);
  let pixels=p*plate;
  let doorOrigin=select(vec2f(1220.,372.),vec2f(708.,906.),tall);
  let doorSize=select(vec2f(146.,331.),vec2f(76.,196.),tall);
  var door=(pixels-doorOrigin)/doorSize;
  door.y+=.016*door.x*(1.-door.y*1.9);
  let paneSize=select(vec2f(87.,135.),vec2f(43.,80.),tall);
  let window=(pixels-select(vec2f(946.,409.),vec2f(557.,925.),tall))/paneSize;
  let glass=unit(window);
  if(!unit(door)&&!glass){return land;}
  let q=select(door,window,glass);
  let penumbra=box(q,vec2f(.018,.021),vec2f(.983,.98),.019);
  // Native plates in the 1920-square atlas, padded through the last mip.
  let origin=select(vec2f(12.,16.),vec2f(888.,16.),glass);
  let extent=select(vec2f(836.,1881.),vec2f(1005.,1566.),glass);
  let uv=(origin+q*extent)/vec2f(textureDimensions(study));
  let ratio=scene.screen.x/scene.screen.y;
  let fit=min(vec2f(ratio,1./ratio),vec2f(1.))*.964;
  let projected=select(doorSize,paneSize,glass)*scene.targetSize/(plate*fit);
  let footprint=extent/projected;
  let lod=clamp(log2(max(footprint.x,footprint.y))-.48,0.,5.);
  let surface=textureSampleLevel(study,linearSampler,uv,lod).rgb;
  if(glass){
    // The clear interior plate contains no fixed outdoor reflection.
    // Borrow the relit exterior glass only inside the four panes.
    let pane=smoothstep(vec2f(.017,.013),vec2f(.037,.032),abs(q-.5));
    let reflection=(.16+.19*daylight+.22*(1.-smoothstep(.25,.62,q.y)))*pane.x*pane.y;
    let shelf=surface*mix(vec3f(1.11,1.13,1.14),vec3f(.88,.93,1.),daylight);
    return mix(land,mix(shelf,land,reflection),penumbra);
  }
  let lamp=ellipse(q,vec2f(.86,.368),vec2f(.27,.13));
  let warm=surface*mix(vec3f(1.03,.98,.91),vec3f(.76,.75,.82),daylight);
  let emitted=warm+vec3f(.13,.12,.077)*lamp*(1.-.57*daylight);
  let bounce=vec3f(.077,.04,.016)*ellipse(q,vec2f(.59,.85),vec2f(.54,.23));
  return mix(land,emitted+bounce*(1.-daylight),penumbra);
}
`;
