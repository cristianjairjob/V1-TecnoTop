"use client";
import { useState } from "react";
export function ReviewAvatar({photo,x=50,y=50,name,size=40}:{photo?:string;x?:number;y?:number;name:string;size?:number}) {
 const [failed,setFailed]=useState<string|null>(null);
 const source=photo?.trim();
 const position=(n:number)=>Math.max(0,Math.min(100,Number.isFinite(n)?n:50));
 return <span aria-hidden="true" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",flexShrink:0,boxSizing:"border-box",minWidth:size,minHeight:size,maxWidth:size,maxHeight:size,width:size,height:size,borderRadius:"50%",overflow:"hidden",background:"#d8efff",color:"#075aa6",border:"2px solid #b5dfff",fontSize:size/3}}>
 {source&&failed!==source?<img src={source} alt="" width={size} height={size} loading="lazy" onError={()=>setFailed(source)} style={{display:"block",width:"100%",height:"100%",maxWidth:"none",objectFit:"cover",objectPosition:position(x)+"% "+position(y)+"%"}}/>:<span>{name.trim().slice(0,1).toUpperCase()||"●"}</span>}
 </span>;
}

