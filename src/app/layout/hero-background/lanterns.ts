// Copyright 2027 Leon Xia. MIT License.
// The pair sits between the west and middle posts. The floor and the
// camera plate share this registration, including in the portrait crop.
export const lanterns = /* wgsl */ `
@group(0) @binding(10) var pumpkins:texture_2d<f32>;
fn halloween(p:vec2f, base:vec3f)->vec3f {
  let tall=scene.screen.y<1.;
  let plate=select(vec2f(2400.,1350.),vec2f(1200.,2133.3333),tall);
  let foot=select(vec2f(1338.5,1043.),vec2f(692.5,1424.),tall);
  let width=select(213.,113.,tall);
  let pt=(p*plate-foot)/width;
  if(abs(pt.x)>.68 || pt.y<-.64 || pt.y>.16){return base;}
  let q=vec2f(pt.x+.5,1.+(pt.y-.061*pt.x)*1.777);
  let night=1.-scene.sun.x;
  let t=scene.screen.z;
  let pulse=vec2f(1.)+.044*sin(t*vec2f(5.4,6.1))+.024*sin(t*vec2f(11.1,9.7)+1.1)
                     +.016*sin(t*vec2f(24.7,18.4));
  let big=ellipse(q,vec2f(.32,.98),vec2f(.326,.083));
  let small=ellipse(q,vec2f(.797,.985),vec2f(.22,.062));
  let shade=1.-.76*min(1.,big+small);
  let glowA=ellipse(q,vec2f(.32,1.038),vec2f(.253,.087));
  let glowB=ellipse(q,vec2f(.802,1.022),vec2f(.162,.063));
  let spread=dot(vec2f(glowA,.73*glowB),pulse);
  let rim=ellipse(q,vec2f(.24,.672),vec2f(.366,.41))+
          .72*ellipse(q,vec2f(.82,.716),vec2f(.237,.269));
  let grain=.54+min(.68,base.r*4.);
  let spill=vec3f(1.,.394,.094)*night*grain*(.042*rim+.32*spread);
  let plank=base*shade+spill;
  if(!unit(q)){return plank;}
  let scale=scene.screen.x/scene.screen.y;
  let fit=min(1.,scale)*.964;
  let lod=clamp(log2(1672.*plate.x*fit/(width*scene.targetSize.x))-.36,0.,5.);
  let sprite=textureSampleLevel(pumpkins,linearSampler,q,lod);
  if(sprite.a<.001){return plank;}
  let c=sprite.rgb/sprite.a;
  let cut=smoothstep(.36,.75,c.g)*smoothstep(.76,.99,c.r)*(1.-smoothstep(.22,.39,c.b));
  let wick=mix(pulse.x,pulse.y,smoothstep(.56,.62,q.x));
  let sun=cabinSun();
  let n=mix((q.x-.31)/.31,(q.x-.8)/.2,smoothstep(.56,.62,q.x));
  let face=vec3f(n,0.,sqrt(max(0.,1.-n*n)));
  let direct=max(0.,dot(face,sun))*scene.solar.w;
  let tint=mix(vec3f(1.,.963,.92),vec3f(1.14,.733,.495),scene.sun.y);
  let sky=vec3f(.706,.722,.763)*(1.-scene.weather.w*.31);
  let bounce=vec3f(.105,.033,.005)*rim*wick;
  let rind=c*mix(sky+tint*direct*.315,vec3f(.208,.243,.425)+bounce,night);
  let edge=vec3f(.24,.036,.0)*night*smoothstep(.2,.66,c.g)*smoothstep(.72,.98,c.r);
  let flame=vec3f(1.16,.935,.439)*wick;
  let colour=mix(rind+edge,mix(c*vec3f(1.,.83,.63),flame,night),cut);
  return mix(plank,colour,sprite.a);
}
`;
