import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, useCurrentFrame, interpolate} from 'remotion';
import {Visual} from './visuals.jsx';
import {TeachingVisual, animatedTypes} from './TeachingVisual.jsx';
export const COMP={id:'Lesson',width:1280,height:720,fps:30};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'};
const ink='#142b43', accent='#087e89';
function Scene({s,caps,volume,showImageCredits,index,total}){
 const f=useCurrentFrame(), p=f/Math.max(1,s.frames), reveal=(at)=>interpolate(p,[at,at+.06],[0,1],clamp);
 const layout=s.k==='i'?'intro':s.k==='a'?'answer':s.layout||(['network','flow','cycle','demonstration','backprop','agent'].includes(s.vis?.type)?'process':'concept');
 const points=(s.bul?.length?s.bul:[]).slice(0,3);
 const sentences=(s.say||'').match(/[^.!?।]+[.!?।]?/g)||['']; let remaining=p*(s.say||'').length, caption=sentences[sentences.length-1]; for(const line of sentences){remaining-=line.length;if(remaining<=0){caption=line;break;}}
 const items=(s.vis?.items||[]).slice(0,4);
 const active=Math.min(items.length-1,Math.floor(Math.min(.999,f/Math.max(1,s.frames-1))*items.length));
 const stepImage=s.stepImages?.[active];
 const image=stepImage||s.img||Object.values(s.stepImages||{})[0];
 const item=stepImage?items[active]:null;
 const visual=<div style={{height:350,display:'flex',alignItems:'center',justifyContent:'center'}}><div style={{width:'100%',maxWidth:420}}><Visual v={s.vis||{type:'icon',icon:'book'}} /></div></div>;
 const picture=animatedTypes.includes(s.vis?.type)&&items.length>=2?<TeachingVisual v={s.vis} progress={p} image={s.img} stepImages={s.stepImages}/>:animatedTypes.includes(s.vis?.type)&&!items.length?<div style={{background:'#18354e',borderRadius:18,padding:18}}>{visual}</div>:image?<div style={{height:400,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:8,minWidth:0}}><Img src={image} style={{width:'100%',height:item?365:390,objectFit:'contain',display:'block'}}/>{item&&<div style={{fontSize:18,lineHeight:1.2,textAlign:'center',fontWeight:600,color:ink,maxWidth:'100%'}}>{item.label}</div>}{showImageCredits&&s.imageCredit&&<div style={{fontSize:10,color:ink,textAlign:'center',overflowWrap:'anywhere'}}>{s.imageCredit} {s.imageSource} {s.imageLicenseUrl}</div>}</div>:visual;
 const bullets=<div style={{display:'grid',gap:14}}>{points.map((x,i)=><div key={i} style={{display:'flex',gap:16,alignItems:'center',opacity:reveal(i/Math.max(1,points.length)),transform:`translateY(${12*(1-reveal(i/Math.max(1,points.length)))}px)`,fontSize:25,lineHeight:1.35,fontWeight:600}}><span style={{background:'#e1f2f2',color:accent,borderRadius:10,padding:'8px 13px',fontSize:20}}>{String(i+1).padStart(2,'0')}</span>{x}</div>)}</div>;
 return <AbsoluteFill style={{background:'#f5f8fa',color:ink,fontFamily:'Inter, system-ui, sans-serif'}}>
 {s.audio&&<Audio src={s.audio} volume={volume}/>}
 <div style={{position:'absolute',top:38,left:48,right:48,bottom:115,opacity:interpolate(f,[0,10],[0,1],clamp)}}>
 {layout==='intro'?<div style={{height:'100%',display:'grid',gridTemplateColumns:s.img?'1fr 1fr':'1fr',gap:42,alignItems:'center'}}><div><div style={{fontSize:20,color:accent,fontWeight:700,letterSpacing:3}}>COURSE INTRODUCTION</div><h1 style={{fontSize:(s.title||'').length>65?38:52,lineHeight:1.25,margin:'20px 0',overflowWrap:'anywhere'}}>{s.title}</h1><div style={{fontSize:28,lineHeight:1.4,overflowWrap:'anywhere'}}>{s.overview}</div></div>{s.img&&picture}</div>:<>
 <div style={{fontSize:17,fontWeight:700,letterSpacing:2,color:accent,textTransform:'uppercase'}}>{layout==='example'?'Worked example':layout==='process'?'How it works':layout==='recap'?'Knowledge check':layout==='compare'?'Compare concepts':layout==='answer'?'Tutor response':'Core concept'}</div>
 <h1 style={{fontSize:(s.lb||s.q||s.title||'').length>42?34:43,lineHeight:1.25,margin:'8px 0 20px',paddingBottom:4,overflowWrap:'anywhere',color:ink}}>{s.lb||s.q||s.title||'Key idea'}</h1>
 {layout==='recap'?<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:32}}><div>{bullets}</div><div style={{background:'#102d49',color:'white',padding:30,borderRadius:20,fontSize:30,lineHeight:1.35}}><div style={{color:'#7de0df',fontSize:18,marginBottom:18}}>CHECK YOUR UNDERSTANDING</div>{s.think||s.ex||points[0]||s.txt}</div></div>:<div style={{display:'grid',gridTemplateColumns:'1fr 1.15fr',gap:34,alignItems:'center'}}><div>{bullets}{!points.length&&<div style={{fontSize:25,lineHeight:1.4,maxHeight:260,overflow:'hidden'}}>{s.txt||s.say}</div>}{s.ex&&<div style={{marginTop:20,padding:18,background:'#e1f2f2',borderRadius:12,fontSize:20,lineHeight:1.35,opacity:reveal(.35)}}><b style={{color:accent,fontSize:16,display:'block',marginBottom:6}}>IN PRACTICE</b>{s.ex}</div>}</div>{picture}</div>}
 </>}
 </div>
 {caps&&<div style={{position:'absolute',bottom:20,left:90,right:90,background:'#102438',color:'white',borderRadius:12,padding:'12px 24px',textAlign:'center',fontSize:23,lineHeight:1.3,overflowWrap:'anywhere'}}>{caption}</div>}
 </AbsoluteFill>;
}
export function Lesson({scenes,caps=true,volume=1,showImageCredits=false}){return <AbsoluteFill>{scenes.map((s,i)=><Sequence key={i} from={s.from} durationInFrames={s.frames} premountFor={Math.min(30,s.frames)}><Scene {...{s,caps,volume,showImageCredits,index:i,total:scenes.length}}/></Sequence>)}</AbsoluteFill>}
