import {createFastMedia} from "./fast-media.mjs";
import {clearThumbnailCache} from "./fast-thumbs.mjs";

const key="InfiniteStudio.fastMode.v1";
function release(el){
  el.onerror=null;
  if(el.tagName==="VIDEO")el.pause();
  el.removeAttribute("src");
  if(el.tagName==="VIDEO")el.load();
}

// Only presentation elements are registered here. Player, importer, upload,
// export, reference paths and generation requests retain the full source.
export function setupMode(root,notify){
  const button=root.querySelector('[data-do="fastMode"]');
  let enabled=true;
  try{enabled=localStorage.getItem(key)!=="off"}catch{}
  const supported=typeof IntersectionObserver!=="undefined";
  let fast=enabled&&supported?createFastMedia():null;
  const entries=new WeakMap();
  const style=document.createElement("style");
  style.textContent=`
    #zoom [data-do=fastMode]{margin-left:3px;padding:0 8px;gap:4px;font-size:12px}
    #zoom [data-do=fastMode].active svg{fill:currentColor;stroke-width:1.4}
    @media(max-width:1480px){#zoom [data-do=fastMode] span{display:none}}
    dialog.library #zoom [data-do=fastMode] span{display:none}
    @media(max-width:1350px){#zoom{top:70px;bottom:auto;left:70px}#map{top:118px;bottom:auto;left:70px}}
    @media(max-width:1660px){dialog.library #zoom{top:70px;bottom:auto;left:70px}dialog.library #map{top:118px;bottom:auto;left:70px}}
    dialog:has(#dock.wide) #zoom{top:70px;bottom:auto;left:70px}
    dialog:has(#dock.wide) #map{top:118px;bottom:auto;left:70px}
  `;
  root.append(style);
  function indicate(){
    button.classList.toggle("active",!!fast);
    button.setAttribute("aria-pressed",String(!!fast));
    button.title=fast?"高性能模式已开启 · 按需加载缩略图和视频封面，双击查看原件":"高性能模式已关闭 · 点击开启按需预览";
    button.disabled=!supported;
  }
  indicate();
  function make(src,video,primary=false,alt=""){
    let el;
    if(fast)el=fast.make(src,video,primary);
    else{
      el=document.createElement(video?"video":"img");
      if(video){el.muted=true;el.playsInline=true;el.preload="metadata"}
      else{el.decoding="async";if(!primary)el.loading="lazy"}
      if(primary)el.onerror=()=>el.closest(".item")?.classList.add("missing");
      el.src=src+(video&&!src.includes("#")?"#t=0.05":"");
    }
    if(el.tagName==="IMG")el.alt=alt;
    el.draggable=false;
    el.dataset.studioPreview="";
    entries.set(el,{src,video,primary});
    return el;
  }
  function toggle(){
    if(!supported)return;
    const prev=fast;
    fast=prev?null:createFastMedia();
    indicate();
    try{localStorage.setItem(key,fast?"on":"off")}catch{}
    for(const el of root.querySelectorAll("[data-studio-preview]")){
      const entry=entries.get(el);
      if(!entry)continue;
      const {src,video,primary}=entry;
      if(primary)el.closest(".item")?.classList.remove("missing");
      const next=make(src,video,primary,el.alt||"");
      el.replaceWith(next);
      if(!prev)release(el);
    }
    prev?.dispose();
    fast?.refresh();
    notify(fast?"高性能模式已开启，双击可查看原件":"已切换到普通预览");
  }
  return {make,toggle,get active(){return !!fast},refresh:()=>fast?.refresh(),
    clear:()=>clearThumbnailCache().catch(()=>{})};
}

// A still from a full-resolution video, or the full image, is decoded only
// while the user composites it. Never read a scaled poster into the export.
export async function drawSource(ctx,o,src,video){
  const m=document.createElement(video?"video":"img");
  try{
    if(video){
      m.muted=true;m.playsInline=true;m.preload="auto";
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>done(new Error("读取视频画面超时，请稍后重试")),20000);
        function done(error){
          clearTimeout(timer);
          m.onloadeddata=m.onseeked=m.onerror=null;
          error?reject(error):resolve();
        }
        m.onerror=()=>done(new Error("无法读取视频原件"));
        m.onloadeddata=m.onseeked=()=>{if(!m.seeking&&m.readyState>=2)done()};
        m.src=src+"#t=0.05";
      });
    }else{
      m.src=src;
      await m.decode();
    }
    ctx.drawImage(m,o.x,o.y,o.w,o.h);
  }finally{release(m)}
}
