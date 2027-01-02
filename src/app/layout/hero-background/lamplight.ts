// Copyright 2027 Leon Xia. MIT License.
// Analytic direct illumination of a local 3D proxy. One unit is the width
// of the opening. +x follows the wall, +y is up, +z points onto the deck.
export const lamplight = /* wgsl */ `
@group(0) @binding(9) var boards:texture_2d<f32>;

// Cast a finite shadow ray from a plank to a point on the lamp diffuser.
// The opening is recessed, with a raised sill. The chair back interrupts
// light on the left. The hinge is at x=0.5 and the door opens outwards.
fn lampRay(hit:vec3f, emitter:vec3f, pier:vec2f, thickness:f32)->f32 {
  let ray=emitter-hit;
  let gate=hit+ray*(-hit.z/ray.z);
  let spread=.003+.014*hit.z;
  let aperture=1.-smoothstep(.50-spread,.50+spread,abs(gate.x));
  let threshold=smoothstep(.046-spread,.051+spread,gate.y);
  if(aperture*threshold<.001){return 0.;}
  let reveal=hit+ray*((-.087-hit.z)/ray.z);
  let jamb=1.-smoothstep(.503-spread,.503+spread,abs(reveal.x));
  let section=hit+ray*((-.455-hit.z)/ray.z);
  let back=1.-smoothstep(.197-spread,.208+spread,abs(section.x+.273));
  let crest=1.-smoothstep(.816-spread,.845+spread,section.y);
  let chair=1.-back*crest;
  // The intersection with the swing of the door is bounded by its width.
  let normal=vec2f(.65,-.76);
  let dist=dot(hit.xz-vec2f(.5,0.),normal);
  let side=dot(ray.xz,normal);
  var leaf=1.;
  if(dist>0. && side<-.00001){
    let u=-dist/side;
    let plane=hit.xz+u*ray.xz;
    if(u<1. && plane.y>=0.){leaf=smoothstep(.632,.673,plane.y);}
  }
  // The nearest point on the finite floor ray resolves the round post.
  let t=clamp(dot(pier-hit.xz,ray.xz)/dot(ray.xz,ray.xz),0.,1.);
  let clearance=length(hit.xz+ray.xz*t-pier);
  let post=smoothstep(thickness-.006,thickness+.012,clearance);
  return aperture*threshold*jamb*chair*leaf*post;
}
fn postEdge(q:vec2f, foot:vec2f, w:f32)->f32{
  let d=(q-foot)/vec2f(w,4.);
  return max(abs(d.x)-1.,d.y-.46+.58*d.x*d.x);
}

// Trace towards the Sun, never along the incident light direction. The
// half-angle of the solar disc is ~0.00465 rad. Project its opening onto
// each blocker, including foreshortening when the ray grazes a surface.
fn solarCone(t:f32)->f32 {
  return .005+.00465*t;
}
fn porchPillarRay(hit:vec3f, dir:vec3f, top:f32, post:vec3f)->f32 {
  let t=clamp(dot(post.xy-hit.xz,dir.xz)/max(dot(dir.xz,dir.xz),.000001),0.,top);
  let d=length(hit.xz+dir.xz*t-post.xy)-post.z;
  let cone=solarCone(t);
  return smoothstep(-cone,cone,d);
}
fn porchSunVisibility(hit:vec3f, sunDir:vec3f, tall:bool)->f32 {
  if(sunDir.y<=0. || scene.solar.w<=0.){return 0.;}
  let up=max(.0001,sunDir.y);
  let ceiling=max(0.,2.52-hit.y)/up;
  let roof=hit.xz+ceiling*sunDir.xz;
  let margin=max(vec2f(-4.12,-.1)-roof,roof-vec2f(3.35,1.87));
  let blur=solarCone(ceiling)*sqrt(vec2f(1.)+sunDir.xz*sunDir.xz/(up*up));
  var unblocked=smoothstep(-1.,1.,max(margin.x/blur.x,margin.y/blur.y));
  if(unblocked<=.0001){return 0.;}
  // Opaque wall. Light entering the opening from behind the building is
  // stopped by the rest of the cabin, even when the door is open.
  if(sunDir.z<-.0001){
    let t=max(hit.z,0.)/(-sunDir.z);
    let atWall=hit.xy+sunDir.xy*t;
    let side=max(-3.2-atWall.x,atWall.x-3.6);
    let spread=solarCone(t)/(-sunDir.z);
    unblocked*=smoothstep(-spread,spread,max(side,atWall.y-2.52));
  }
  if(unblocked<=.0001){return 0.;}
  // Project the open leaf onto the ray's transverse axis. Clipping its
  // segment to the floor-to-lintel interval keeps grazing rays finite.
  let hinge=vec2f(.5,0.);
  let swing=select(vec2f(1.01,.55),vec2f(.965,.48),tall);
  let ortho=vec2f(-sunDir.z,sunDir.x);
  let a=dot(hinge-hit.xz,ortho);
  let b=dot(hinge+swing-hit.xz,ortho);
  let crossing=clamp(a*sign(a-b)/max(abs(a-b),.000001),0.,1.);
  let nearest=hinge+swing*crossing;
  let doorLimit=max(0.,2.2-hit.y)/up;
  let t=clamp(dot(nearest-hit.xz,sunDir.xz)/max(dot(sunDir.xz,sunDir.xz),.000001),0.,doorLimit);
  let delta=hit.xz+sunDir.xz*t-hinge;
  let clearance=length(delta-swing*clamp(dot(delta,swing)/dot(swing,swing),0.,1.))-.016;
  let spread=solarCone(t);
  unblocked*=smoothstep(-spread,spread,clearance);
  let east=select(vec3f(2.60,1.74,.255),vec3f(2.29,1.39,.26),tall);
  let west=select(vec3f(-3.35,1.33,.19),vec3f(-3.80,.95,.22),tall);
  let mid=select(vec3f(-1.16,1.43,.151),vec3f(-1.46,1.14,.166),tall);
  return unblocked*porchPillarRay(hit,sunDir,ceiling,east)*
         porchPillarRay(hit,sunDir,ceiling,west)*porchPillarRay(hit,sunDir,ceiling,mid);
}
fn porchLighting(p:vec2f, original:vec3f, land:vec3f)->vec3f{
  let tall=scene.screen.y<1.;
  let q=select(p*vec2f(2400.,1350.)-vec2f(900.,850.),
               p*vec2f(1200.,2133.3333)-vec2f(468.,1260.),tall);
  let x=q.x;
  let y=q.y;
  if(y<134. || x<select(48.,31.,tall) || y>377.){return land;}
  let day=scene.sun.x;
  let damp=scene.weather.w;
  let cloud=scene.weather.x;
  let moonAttenuation=1.-.16*cloud-.22*damp;
  let sunDir=cabinSun();
  let heat=scene.sun.y*(1.-.88*damp);
  let sunTint=mix(vec3f(1.,.947,.851),mix(vec3f(1.18,.625,.342),vec3f(1.1,.756,.54),scene.sun.z),heat);
  let skyTint=mix(vec3f(.52,.556,.626),vec3f(.65,.655,.665),cloud)*(1.-.36*damp);
  let front=select(190.+.060*x+.000011*x*x,162.8+.060*x+.000015*x*x,tall);
  let back=select(184.+.064*(x-950.),159.+.057*(x-480.),tall);
  let hinge=select(1063.,531.,tall);
  let tip=select(1256.,615.,tall);
  let door=mix(select(181.,155.,tall),select(229.,181.,tall),clamp((x-hinge)/(tip-hinge),0.,1.));

  let reveal=select(230.-.102*(x-tip),182.+.014*(x-tip),tall);
  let beyond=mix(door,reveal,smoothstep(tip,tip+1.,x));
  let exposed=mix(back,max(back,beyond),smoothstep(hinge,hinge+1.,x));
  let pile=select(155.+.074*(x-300.),144.+.065*(x-160.),tall);
  let rear=max(exposed,mix(pile,back,smoothstep(select(696.,355.,tall),select(737.,380.,tall),x)));
  let edge=select(190.-.159*(x-49.),164.-.145*(x-32.),tall);
  let foot=select(vec2f(618.,232.),vec2f(311.,184.),tall);
  let middle=postEdge(q,foot,select(36.,18.,tall));
  let right=postEdge(q,select(vec2f(1420.,294.),vec2f(678.,213.),tall),select(65.,28.,tall));
  let left=postEdge(q,select(vec2f(151.,194.),vec2f(84.,165.),tall),select(42.,22.,tall));
  let support=min(middle,min(left,right));
  let floorMask=smoothstep(-.008,.049,support)*smoothstep(-.3,1.4,y-max(rear,edge))*
              (1.-smoothstep(-1.6,.55,y-front));
  if(floorMask<.001){
    // Suppress the remaining stripes on the vertical fascia, keeping joints.
    let face=smoothstep(0.,4.,y-front)*(1.-smoothstep(.78,1.,(y-front)/select(51.,27.,tall)))*
             smoothstep(48.,53.,x);
    let grain=dot(original,vec3f(.28,.6,.12));
    var trim=land;
    if(face>.0){
      // Retain fascia joints but suppress baked illumination on the riser.
      let plinth=vec3f(.064,.082,.134)*(.55+.89*grain)*moonAttenuation;
      let timber=vec3f(.562,.452,.371)*(.52+.75*grain);
      let sunlit=scene.solar.w*max(0.,sunDir.z);
      trim=mix(land,mix(plinth,timber*(skyTint+sunTint*sunlit),day),face*.86);
    }
    let sillWidth=select(119.,55.,tall);
    let rim=1.-smoothstep(.79,1.,abs(x-select(951.,480.,tall))/sillWidth);
    let lip=1.-smoothstep(.0,select(21.,10.,tall),abs(y-back));
    return trim+vec3f(.41,.204,.061)*rim*lip*(.11+.79*grain)*(1.-day)*moonAttenuation;
  }
  let z=max(0.,(y-back)/select(46.,30.,tall));
  let hit=vec3f((x-select(950.,480.,tall)+z*select(54.,21.,tall))/select(217.,99.,tall),0.,z);
  let pier=select(vec2f(-1.16,1.43),vec2f(-1.46,1.14),tall);
  let radius=select(.151,.166,tall);
  let lamp=vec3f(.13,1.23,-1.02);
  let delta=lamp-hit;
  let d2=dot(delta,delta);
  let fall=delta.y/(d2*sqrt(d2));
  var direct=0.;
  if(day<.9999 && abs(hit.x)<1.85){
    // Fixed quadrature over the shade. No frame noise or history buffers.
    let disk=array(vec2f(0.,0.),vec2f(-.82,.24),vec2f(.82,-.24),vec2f(.33,.85),
      vec2f(-.33,-.85),vec2f(-.74,-.53),vec2f(.74,.53),vec2f(-.29,.48),vec2f(.29,-.48));
    for(var i=0;i<9;i++){
      let xy=disk[i]*vec2f(.166,.104);
      direct+=lampRay(hit,lamp+vec3f(xy,0.),pier,radius);
    }
    direct=direct/9.;
  }
  let u=hit.x*.277+.577;
  let uv=1.-abs(fract(vec2f(u,z*.617+.025)*.5)*2.-1.);
  // The grazing viewing angle compresses the boards in depth. A short
  // anisotropic footprint resolves plank seams without dotted grain.
  let footprint=select(1350.,2133.,tall)/scene.targetSize.y;
  let lod=clamp(log2(footprint*select(3.35,5.7,tall)),0.,3.);
  let dy=vec2f(.0011,.0046)*min(2.4,footprint);
  let albedo=(textureSampleLevel(boards,linearSampler,uv,lod).rgb*.44+
     (textureSampleLevel(boards,linearSampler,uv+dy,lod).rgb+
      textureSampleLevel(boards,linearSampler,uv-dy,lod).rgb)*.28);
  let ao=.72+.28*smoothstep(.0,.185,z);
  let contact=1.-.45*exp(-max(length(hit.xz-pier)-radius,0.)*21.);
  let bounce=.31*exp(-1.65*abs(hit.x)-1.4*z);
  let gloss=exp(-9.*(hit.x-.11)*(hit.x-.11))*.17*damp;
  let light=vec3f(1.,.575,.261)*(1.82*sqrt(fall)*direct+bounce+gloss*direct);
  let ambient=vec3f(.154,.224,.36)*(1.-.19*cloud);
  let nightBoards=albedo*(ambient+light)*ao*contact*moonAttenuation;
  if(day<.0001){return mix(land,nightBoards,floorMask);}
  let visibility=porchSunVisibility(hit,sunDir,tall);
  let incidence=max(0.,sunDir.y);
  // The plates use display-referred colour. Compress the cosine response
  // into the same range. Scattered skylight stays visible in cast shadows.
  let sunlight=sunTint*visibility*scene.solar.w*sqrt(incidence)*1.08;
  let width=select(217.,99.,tall);
  let nearPost=max(0.,min(abs(x-select(151.,84.,tall))-select(42.,22.,tall),
                         abs(x-select(1420.,678.,tall))-select(65.,28.,tall)))/width;
  let grounding=1.-.39*exp(-nearPost*21.)*smoothstep(.64,1.42,z);
  let indirect=skyTint*(.88+.12*smoothstep(.04,1.39,z))+
      vec3f(.108,.055,.023)*exp(-1.8*z)*scene.solar.w;
  let dayBoards=albedo*(indirect+sunlight)*ao*contact*grounding;
  let reflected=vec3f(.069,.098,.142)*damp*smoothstep(.32,1.54,z);
  return mix(land,mix(nightBoards,dayBoards+reflected,day),floorMask);
}
`;
