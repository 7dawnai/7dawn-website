import { writeFileSync, mkdirSync } from 'node:fs';
import * as k from './anatomy-kit/iso-kit.mjs';

// Anatomy geometry is built offline; no geometry library ships to the browser.
const WIDTH=640, HEIGHT=430;
const base={x:-122,y:-76,w:244,d:152,r:4};
const P=k.fitProjection([...k.boxCorners(base,-8,8),[-112,-60,152],[112,60,152]],WIDTH,HEIGHT,{pad:26,azimuth:40,elevation:32});
const L=(d,tone='lo',free=false)=>k.lineSvg(d,{tone,free});
const styles=k.ISO_CSS.slice(0,k.ISO_CSS.indexOf('@keyframes iso-flow'));
const output={};
const manifest={};

for(const kind of ['reason','optimize','physics','experience','model','company']){
 let count=0; const shapes=[]; let moving='';
 const box=(x,y,w,d,z,h,tone='mid',detail=false)=>{
  count++;
  const plan={x,y,w,d,r:Math.min(1,w/5,d/5)};
  let inner='';
  if(detail){
   inner+=L(k.planOutline(k.insetPlan(plan,2),z+h,P,2),'faint');
   inner+=k.dotsSvg(k.corners(plan,3).map(([a,b])=>k.iso([a,b,z+h],P)),{size:.65,tone:'mid'});
  }
  return k.solidSvg(k.slabOf(plan,z,h,P,2,.5),{tone,crease:'lo',lit:tone==='hi',inner});
 };
 const add=(...a)=>shapes.push(box(...a));
 const slot=(x,y,w,d,z)=>L(k.planOutline({x,y,w,d,r:.7},z,P,3),'lo');
 const bolts=(x,y,w,d,z)=>{ for(const [a,b] of [[x,y],[x+w-3,y],[x,y+d-3],[x+w-3,y+d-3]])add(a,b,3,3,z,1,'mid'); };
 const fins=(x,y,w,n,z)=>{for(let i=0;i<n;i++)add(x,y+i*4,w,1.4,z,4,'lo');};
 const ruler=(x,y,w,z)=>{
  add(x,y,w,5,z,.6,'lo');
  const ticks=k.topTicks(x+2,x+w-2,4,5,y,z+.6,[2,4],P);
  shapes.push(L(ticks.minor,'lo'),L(ticks.major,'mid'));
 };
 const panel=(x,y,w,d,z,h)=>{add(x,y,w,d,z,h,'mid',true);bolts(x+3,y+3,w-6,d-6,z+h);};
 const move=(html,vector)=>{
  const [x0,y0]=k.iso([0,0,0],P),[x1,y1]=k.iso(vector,P);
  moving=`<g data-moving style="--travel-x:${(x1-x0).toFixed(2)}px;--travel-y:${(y1-y0).toFixed(2)}px">${html}</g>`;
 };
 // The foot and base stack supports every assembly above it.
 for(const [x,y] of k.corners(base,18).sort((a,b)=>k.depthOf([...a,0],P)-k.depthOf([...b,0],P)))add(x-5,y-5,10,10,-8,8,'lo');
 add(base.x,base.y,base.w,base.d,0,8,'mid',true);
 bolts(-113,-67,226,134,8);
 ruler(-99,62,142,8);
 add(62,57,37,12,8,.8,'lo');
 for(let i=0;i<3;i++)shapes.push(L(k.lineOnTop([66,60+i*3],[90-i*4,60+i*3],8.8,P),'lo',true));

 if(kind==='reason'){
  for(const x of [-82,-18,46]){
   panel(x,-52,43,84,8,5);
   add(x+2,-50,3,80,13,6,'mid');add(x+38,-50,3,80,13,6,'mid');
   add(x+5,-49,33,4,13,8,'mid');
   add(x+7,-38,29,56,13,1,'hi');
   for(let r=0;r<6;r++)for(let c=0;c<3;c++)if((r+c)%3!==1)shapes.push(slot(x+11+c*7,-32+r*7,3,3,14));
   for(let c=0;c<3;c++)add(x+9+c*9,23,5,6,13,3,'mid');
  }
  for(const y of [-53,37]){panel(-107,y,17,12,8,8);add(-103,y+3,9,6,16,86,'mid',true);}
  add(-105,-50,13,93,102,9,'mid',true);
  let head=box(-107,-34,17,20,111,6,'hi',true)+box(-92,-32,163,16,104,8,'mid',true);
  for(let i=0;i<7;i++)head+=box(-82+i*20,-30,10,12,112,2,'lo');
  move(head,[0,43,0]);
 }
 if(kind==='optimize'){
  for(const y of [-45,31]){panel(-101,y,202,10,8,5);add(-94,y+3,188,4,13,5,'hi');}
  for(const x of [-104,96]){add(x,-49,8,94,8,20,'mid',true);bolts(x+2,-44,4,84,28);}
  ruler(-92,-59,183,8);
  for(const x of [-64,0,64])for(const y of [-23,0,23]){add(x-7,y-7,14,14,8,2,'lo');shapes.push(slot(x-3,y-3,6,6,10));}
  // A rectangular carriage remains on its rails throughout its stroke.
  let head=box(-62,-47,42,88,18,8,'mid',true);
  head+=box(-60,-24,38,41,26,7,'hi',true);
  for(const y of [-42,28])for(const x of [-58,-30])head+=box(x,y,5,7,26,3,'mid');
  for(let i=0;i<7;i++)head+=box(-57+i*5,-15,2,25,33,2,'mid');
  move(head,[78,0,0]);
 }
 if(kind==='physics'){
  ruler(-91,-54,178,8);
  for(const x of [-87,66]){panel(x,-25,23,40,8,9);add(x+5,-18,13,26,17,100,'mid',true);add(x+2,-22,19,34,117,8,'mid',true);}
  panel(-85,-22,171,34,125,12);
  for(let i=0;i<8;i++)shapes.push(slot(-66+i*17,-17,9,5,137));
  panel(-33,-20,66,36,8,11);
  for(const x of [-31,20])add(x,-17,11,30,19,12,'mid',true);
  // A gridded coupon is clamped between the supports.
  add(-20,-14,40,24,19,2,'hi');
  for(let i=1;i<8;i++)shapes.push(L(k.lineOnTop([-20+i*5,-14],[-20+i*5,10],21,P),'mid'));
  for(let i=1;i<4;i++)shapes.push(L(k.lineOnTop([-20,-14+i*6],[20,-14+i*6],21,P),'mid'));
  let head=box(-6,-5,12,10,39,52,'hi')+box(-16,-10,32,20,35,4,'hi',true);
  move(head,[0,0,0]);
  shapes.push(moving);moving='';
  add(-16,-11,32,22,91,34,'mid',true);
  panel(65,35,34,18,8,14);fins(68,38,28,3,22);
 }
 if(kind==='experience'){
  add(-88,-44,176,8,8,108,'mid',true);
  for(const x of [-88,80])add(x,-36,8,80,8,108,'mid',true);
  for(const z of [8,42,76,110])add(-80,-36,160,80,z,6,'mid',true);
  for(const z of [14,48,82])for(const x of [-74,8]){
   const isMoving=x===8&&z===48;
   let drawer=box(x,-30,66,63,z,22,'mid',true)+box(x-2,33,70,4,z-1,25,isMoving?'hi':'mid',true);
   drawer+=box(x+17,37,32,4,z+8,5,'hi');
   for(let i=0;i<7;i++)drawer+=box(x+7+i*7,-22,1.4,45,z+22,4,'lo');
   if(isMoving)move(drawer,[0,23,0]);else shapes.push(drawer);
  }
  // The moving drawer is inserted at its vertical layer, below the top drawer.
  shapes.splice(shapes.length-2,0,moving);moving='';
 }
 if(kind==='model'){
  const moduleStart=shapes.length;
  for(const x of [-92,-30,32]){
   panel(x,-32,52,71,8,8);
   add(x+4,-28,44,60,16,40,'mid',true);
   for(let i=0;i<6;i++)add(x+7+i*6,-24,1.6,43,56,7,'mid');
   for(let i=0;i<5;i++)add(x+7+i*8,33,3,6,16,4,'hi');
  }
  const modules=shapes.splice(moduleStart);
  for(const x of [-109,97]){panel(x,-59,13,19,8,7);add(x+3,-55,7,11,15,91,'mid',true);}
  add(-106,-55,210,11,106,8,'mid',true);ruler(-101,-54,198,114);
  shapes.push(...modules);
  let head=box(-83,-60,39,22,114,9,'hi',true)+box(-76,-38,25,8,96,27,'mid',true)+box(-76,-30,25,26,96,12,'mid',true);
  head+=box(-73,-20,19,15,90,6,'hi');
  move(head,[116,0,0]);
 }
 if(kind==='company'){
  const wing=(x)=>{
   add(x<0?-100:29,-3,71,6,42,5,'mid');add(x,-32,54,64,47,3,'mid',true);
   for(let row=0;row<4;row++)for(let col=0;col<3;col++)add(x+4+col*16,-28+row*14,13,11,50,.8,'hi');
  };
  wing(-100);
  for(const [x,y]of [[-38,-30],[24,-30],[-38,19],[24,19]])add(x,y,14,14,8,12,'mid',true);
  panel(-38,-30,76,63,20,7);
  panel(-29,-24,58,50,27,55);
  for(const z of [43,64])shapes.push(L(k.sideSeam({x:-29,y:-24,w:58,d:50,r:1},z,P,2),'mid'));
  for(const x of [-25,21])add(x,-24,4,50,82,3,'mid');
  for(const y of [-20,18])add(-21,y,42,4,82,3,'mid');
  panel(-18,-14,36,28,82,5);fins(-14,-11,28,6,87);
  wing(46);
  panel(-84,42,59,14,8,4);
  for(let i=0;i<4;i++)add(-79+i*12,45,8,8,12,3,'mid',true);
  let cap=box(-23,-19,46,40,91,3,'hi',true);
  move(cap,[0,0,18]);
 }
 const svg=k.figureSvg({width:WIDTH,height:HEIGHT,label:kind+' — conceptual instrument',body:shapes.join('')+moving}).replace('viewBox="0 0 640 430"', 'viewBox="80 65 480 345"');
 output[kind]=svg;manifest[kind]={solids:count};
 for(const theme of ['dark','light']){
  mkdirSync('.playwright-mcp/anatomy',{recursive:true});
  writeFileSync(`.playwright-mcp/anatomy/${kind}-${theme}.html`,k.pageHtml({title:kind,theme,body:k.plateHtml({fig:'7dawn',title:kind,hint:'Conceptual instrument',readout:`${count} parts`,body:svg})}));
 }
}
writeFileSync('components/figures/art.json',JSON.stringify(output));
writeFileSync('components/figures/anatomy.css',styles);
writeFileSync('components/figures/manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log(manifest);
