"use client";
import { useState } from "react";
const defaults = ["/buyers/profile-1.png", "/buyers/profile-2.jpg", "/buyers/profile-3.png"];
const placeholder = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="42" height="42"><rect width="42" height="42" fill="#d8efff"/><circle cx="21" cy="15" r="8" fill="#2474b5"/><ellipse cx="21" cy="40" rx="17" ry="15" fill="#2474b5"/></svg>');
function Avatar({src,fallback}:{src:string;fallback:string}) {
 const [failed,setFailed]=useState(0);
 return <img src={failed===0?src:failed===1?fallback:placeholder} onError={()=>setFailed(n=>Math.min(2,n+1))} alt="" width={42} height={42} loading="lazy"/>;
}
export function BuyerAvatars({urls}:{urls:string[]}) {
 return <div className="buyer-avatars" aria-hidden="true">{defaults.map((fallback,i)=><Avatar key={(urls[i]||fallback)+i} src={urls[i]||fallback} fallback={fallback}/>)}</div>;
}
