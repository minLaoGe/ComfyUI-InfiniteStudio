import {pcmWav} from "./sound.mjs?v=studio18-cast1";

// Some imported boards mark images as C (character), P (prop) or S (scene).
export const role=o=>o?.syImage&&/\/[PS]\d+[a-z]*\.\w+$/i.test(o.path)?"":o?.name?.trim()||"";
export function castPairs(f,items){
  if(f?.draft?.mode!=="ref2video")return [];
  const bank=items.filter(o=>o.kind==="voice"&&o.castRole);
  if(!bank.length)return [];
  const map=new Map(items.map(o=>[o.id,o]));
  const taken=new Set(f.inputs.map(id=>f.voiceTargets?.[id]).filter(Boolean));
  const used=new Set(f.inputs),pairs=[];
  for(const id of f.inputs){
    const actor=map.get(id);
    if(actor?.kind!=="image"||!role(actor)||taken.has(id)||f.castOff?.includes(role(actor)))continue;
    const clip=bank.find(v=>v.castRole===role(actor));
    if(!clip||used.has(clip.id))continue;
    used.add(clip.id);pairs.push({actor,clip});
  }
  return pairs;
}
export function setRole(items,actorName,clip){
  for(const a of items)if(a.kind==="voice"&&a.castRole===actorName)delete a.castRole;
  if(clip)clip.castRole=actorName;
}

export function openCast({board,initial,dialog,popup,dismiss,upload,voiceItem,url,place,remember,sync,save,notify}){
  popup("角色音色库",`
    <div class="cast-panel">
      <p>当前画布中，所有使用同名角色图的「参考图生视频」镜头会共享样音。已手动指定的音色优先。</p>
      <div class="cast-grid">
        <div class="cast-sidebar"><input type="search" placeholder="搜索角色图" aria-label="搜索角色图"><div class="cast-list"></div></div>
        <div class="cast-edit">
          <b class="cast-name"></b><p class="cast-stats"></p>
          <label>样音来源<select class="cast-select" aria-label="样音来源"></select></label>
          <div class="cast-pick"><button type="button">导入音频或视频</button><input type="file" accept="audio/*,video/*,.wav,.mp3,.mp4,.m4a,.flac,.mov,.webm" hidden></div>
          <div class="cast-trim" hidden><label>开始（秒）<input type="number" step="0.05" min="0" value="0"></label><label>时长（秒）<input type="number" step="0.05" min="1" max="12" value="4"></label></div>
          <audio controls preload="metadata" hidden></audio>
          <p class="cast-info"></p>
          <div class="row"><button class="cast-clear">解除绑定</button><span class="fill"></span><button class="cast-apply">绑定到当前画布</button></div>
        </div>
      </div>
      <p>每镜最多 3 个参考音色。选取 3–6 秒单人干声，视频截取会保留原有环境声。更改只对后续生成生效。</p>
    </div>`);
  const $=s=>dialog.querySelector(s),items=board.items,voices=items.filter(o=>o.kind==="voice");
  const panel=$(".cast-panel"),list=$(".cast-list"),search=$(".cast-sidebar input"),source=$(".cast-select");
  const file=$(".cast-pick input"),player=$(".cast-edit audio"),apply=$(".cast-apply"),clear=$(".cast-clear");
  const trim=$(".cast-trim"),[start,duration]=trim.querySelectorAll("input"),info=$(".cast-info");
  const counts=new Map(),map=new Map(items.map(o=>[o.id,o]));
  const shots=items.filter(o=>o.kind==="flow"&&o.draft.mode==="ref2video");
  for(const f of shots){
    const names=new Set(f.inputs.map(id=>map.get(id)).filter(a=>a?.kind==="image").map(role));
    for(const n of names)if(n)counts.set(n,(counts.get(n)||0)+1);
  }
  for(const a of items){
    const n=a.kind==="image"?role(a):a.kind==="voice"?a.castRole:null;
    if(n&&!counts.has(n))counts.set(n,0);
  }
  const binding=n=>voices.find(o=>o.castRole===n);
  const names=[...counts.keys()].sort((a,b)=>Number(!!binding(b))-Number(!!binding(a))||counts.get(b)-counts.get(a));
  const label=o=>o.name||o.path.split("/").pop();
  let name=initial?.kind==="image"&&role(initial)||initial?.castRole||"",selected,decoded,blob,objectURL,seq=0,locked=false;
  const alive=()=>dialog.contains(panel);
  function release(){
    player.pause();player.removeAttribute("src");player.hidden=true;
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL=null;blob=null;
  }
  function render(){
    list.replaceChildren();
    for(const n of names.filter(n=>n.toLowerCase().includes(search.value.trim().toLowerCase()))){
      const row=document.createElement("button"),txt=document.createElement("span"),tag=document.createElement("small");
      txt.textContent=n;tag.textContent=binding(n)?"已绑定":counts.get(n)+" 镜";
      row.type="button";row.title=n;row.classList.toggle("active",n===name);row.append(txt,tag);
      row.onclick=()=>{if(!locked)choose(n)};list.append(row);
    }
    if(!list.childElementCount)list.textContent=names.length?"未找到同名角色":"先添加角色图，给图片命名。";
  }
  function status(text,ready=false){
    info.textContent=text;apply.disabled=!ready||!name||locked;
  }
  function previewTrim(){
    release();
    const t=start.valueAsNumber,len=duration.valueAsNumber;
    if(!decoded||!(t>=0&&len>=1&&len<=12&&t+len<=decoded.duration+.001))return status("请在音轨范围内选择 1–12 秒。");
    const a=Math.round(t*32000),b=Math.round((t+len)*32000);
    const x=decoded.getChannelData(0).slice(a,b);
    if(decoded.numberOfChannels>1){
      const right=decoded.getChannelData(1);
      for(let i=0;i<x.length;i++)x[i]=(x[i]+right[a+i])*.5;
    }
    try{
      blob=pcmWav(x,null,false);
      player.src=objectURL=URL.createObjectURL(blob);player.hidden=false;
      status("原音轨 "+decoded.duration.toFixed(2)+" 秒 · 保存后新建录音卡",true);
    }catch(err){status(err.message)}
  }
  async function load(o,localFile){
    const id=++seq;release();selected=o;decoded=null;trim.hidden=true;
    if(!localFile&&!o)return status("选择已有录音卡、画布视频，或导入本地文件。");
    if(o?.kind==="voice"){
      player.src=url(o);player.hidden=false;
      return status("将复用这张录音卡。单镜头可另外指定音色。",true);
    }
    status("正在本机读取音轨…");
    try{
      let data=localFile;
      if(!data){
        const res=await fetch(url(o));
        if(!res.ok)throw Error("视频读取失败，请确认文件存在");
        data=await res.blob();
      }
      const sound=await new OfflineAudioContext(1,1,32000).decodeAudioData(await data.arrayBuffer());
      if(!alive()||seq!==id)return;
      if(sound.duration<1)throw Error("请选用至少 1 秒的音频");
      decoded=sound;start.value="0";start.max=String(sound.duration-1);
      duration.value=String(Math.min(6,Math.floor(sound.duration*100)/100));
      trim.hidden=false;previewTrim();
    }catch(err){if(id===seq)status(err.name==="EncodingError"?"无法解码音轨，请选择含声音的 MP4、WAV 或 MP3。":err.message)}
  }
  function choose(n,preferred=null){
    name=n;render();
    const existing=binding(name);
    source.disabled=!name;
    $(".cast-pick button").disabled=!name;
    $(".cast-name").textContent=name||"请选择角色图";
    $(".cast-stats").textContent=name?(counts.get(name)+" 个关联镜头 · "+(existing?"已绑定 "+label(existing):"未绑定")):"只会匹配你选定的名称。";
    clear.disabled=!existing;
    source.replaceChildren(new Option("选择录音卡或视频",""));
    for(const a of voices){
      if(a.castRole&&a.castRole!==name)continue;
      source.add(new Option("录音 · "+label(a),a.id));
    }
    for(const a of items.filter(o=>o.kind==="video"&&o.path))source.add(new Option("视频 · "+label(a),a.id));
    const pick=name&&(preferred||(initial?.kind==="video"?initial:initial?.kind==="voice"&&!initial.castRole?initial:existing));
    source.value=pick?.id||"";load(pick);
    if(!name)status("请先从左侧选择角色。");
  }
  search.oninput=render;
  source.onchange=()=>load(map.get(source.value));
  $(".cast-pick button").onclick=()=>file.click();
  file.onchange=()=>{
    const f=file.files[0];if(!f)return;
    source.querySelector("[data-import]")?.remove();
    const item=new Option("导入 · "+f.name,"local");item.dataset.import="1";item.disabled=true;source.add(item);
    source.value="local";file.value="";load(null,f);
  };
  start.oninput=duration.oninput=previewTrim;
  async function commit(remove){
    if(locked||!name)return;
    const draftName=name,clipBlob=blob;
    let card=remove?null:selected;
    locked=true;
    for(const x of panel.querySelectorAll("button,input,select"))x.disabled=true;
    try{
      if(!remove&&clipBlob){
        status("正在本地保存…");
        const meta=await upload(new File([clipBlob],"voice-"+crypto.randomUUID()+".wav",{type:"audio/wav"}));
        card=voiceItem({...meta,name:draftName+" · 样音",seconds:duration.valueAsNumber});
      }
      if(!alive()||items!==board.items)return;
      if(!remove&&(!card||card.kind!=="voice"||(!clipBlob&&!items.includes(card))))throw Error("录音已变化，请重新选择");
      remember();
      if(card&&clipBlob){
        const anchor=items.find(a=>a.kind==="image"&&role(a)===draftName)||{x:0,y:0,h:0};
        place(card,{x:anchor.x-240,y:anchor.y+anchor.h/2});
      }
      setRole(items,draftName,card);
      const count=shots.filter(f=>castPairs(f,items).some(p=>p.clip===card)).length;
      const over=shots.filter(f=>castPairs(f,items).length+f.inputs.filter(id=>f.voiceTargets?.[id]).length>3);
      dismiss();sync();save();
      if(!remove&&over.length)return notify(draftName+" 已绑定。"+over.length+" 镜超过 3 个音色，请在角色图旁点「本镜关闭」。首个为 "+(over[0].name||"未命名镜头"),9500);
      notify(remove?draftName+" 已解除全局绑定，单镜指定保留":draftName+" · "+count+" 镜自动关联，新增同名角色图也会使用",5000);
    }catch(err){
      locked=false;for(const x of panel.querySelectorAll("button,input,select"))x.disabled=false;
      clear.disabled=!binding(name);status(err.message,true);
    }
  }
  apply.onclick=()=>commit(false);clear.onclick=()=>commit(true);
  choose(name,initial?.kind==="voice"?initial:null);
  return ()=>{seq++;release();decoded=null};
}
