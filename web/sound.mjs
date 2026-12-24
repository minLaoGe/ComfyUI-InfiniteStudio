// Browser-side audio preparation. Only the selected clip is sent to local
// ComfyUI; raw recordings are discarded as soon as the dialog is closed.
const RATE=32000;
export function pcmWav(left,right,music){
  const frames=music?30*RATE:left.length,channels=music?2:1;
  if(!left.length)throw new Error("没有检测到音频");
  const bytes=frames*channels*2;
  const data=new ArrayBuffer(44+bytes),view=new DataView(data);
  function str(pos,s){for(let i=0;i<s.length;i++)view.setUint8(pos+i,s.charCodeAt(i))}
  const u32=(p,n)=>view.setUint32(p,n,true),u16=(p,n)=>view.setUint16(p,n,true);
  str(0,"RIFF");u32(4,36+bytes);str(8,"WAVEfmt ");u32(16,16);u16(20,1);
  u16(22,channels);u32(24,RATE);u32(28,RATE*channels*2);u16(32,channels*2);u16(34,16);
  str(36,"data");u32(40,bytes);
  let peak=0;
  for(let i=0,p=44;i<frames;i++){
    const j=i%left.length;
    for(let c=0;c<channels;c++,p+=2){
      const v=Math.max(-1,Math.min(1,(c?right:left)[j]));
      peak=Math.max(peak,Math.abs(v));
      view.setInt16(p,Math.round(v*32767),true);
    }
  }
  if(peak<.0005)throw new Error("没有检测到声音，请检查麦克风或文件");
  return new Blob([data],{type:"audio/wav"});
}
export async function prepareSound(file,music){
  if(!file?.size)throw new Error("音频文件为空");
  if(file.size>100*1024*1024)throw new Error("请选择 100 MB 以内的音频文件");
  const decoder=new window.OfflineAudioContext(1,1,RATE);
  let audio;
  try{audio=await decoder.decodeAudioData(await file.arrayBuffer())}
  catch{throw new Error("无法读取音频，请试用 WAV、MP3 或 M4A 文件")}
  if(audio.duration<(music?.1:1))throw new Error(music?"音乐过短":"样音至少 1 秒，建议录制 3 至 6 秒的清晰人声");
  const len=Math.min(audio.length,(music?30:12)*RATE);
  const left=audio.getChannelData(0).subarray(0,len);
  const right=audio.numberOfChannels>1?audio.getChannelData(1).subarray(0,len):left;
  const mono=!music&&left!==right?left.map((v,i)=>(v+right[i])*.5):left;
  return {blob:pcmWav(mono,right,music),seconds:len/RATE,name:file.name||"麦克风录音",shortened:audio.length>len};
}

export function openSound({inherited,
  dialog,popup,dismiss,refs=[],initial,bgm,showMusic=true,canVoice,thumbnail,refName,url,
  commit,notify,clips=[],assigned=()=>undefined,standalone=false
}){
  // This editor manages per-shot overrides.
  const actors=!standalone&&canVoice?refs:[];
  const state=actors.map(actor=>({actor,clip:assigned(actor)}));
  const choices=clips.filter(clip=>clip?.id&&clip.path);
  const title=standalone?"新建录音卡":state.length?"角色音色与背景音乐":"背景音乐";
  popup(title,'<div id="soundPanel"><div id="soundTabs"></div><div id="soundBody"></div></div>');
  const tabs=dialog.querySelector("#soundTabs"),body=dialog.querySelector("#soundBody");
  tabs.hidden=standalone;
  let selected=state.find(it=>it.actor.id===initial?.id)??state[0]??null;
  let closed=false,stream,recorder,timer,objectURL,editing=false,volume=bgm?.volume??25;
  const create=(tag,s,cls)=>{const e=document.createElement(tag);if(s)e.textContent=s;if(cls)e.className=cls;return e};
  const button=(s,fn,cls)=>{const el=create("button",s,cls);el.type="button";el.onclick=fn;return el};
  function stop(active=recorder){
    clearInterval(timer);
    if(active?.state==="recording")active.stop();
    stream?.getTracks().forEach(t=>t.stop());stream=null;
  }
  function clear(){
    body.querySelector("audio")?.pause();
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL=null;
  }
  function cleanup(){
    closed=true;stop();clear();
    document.removeEventListener("visibilitychange",cleanupOnHide);
    window.removeEventListener("pagehide",cleanup);
  }
  const cleanupOnHide=()=>{if(document.hidden&&recorder?.state==="recording")stop()};
  document.addEventListener("visibilitychange",cleanupOnHide);
  window.addEventListener("pagehide",cleanup);
  function choose(it){
    if(editing)return notify("请先结束录音或等待音频处理完成");
    if(it===selected)return;
    selected=it;render();
  }
  function render(){
    clear();tabs.replaceChildren();body.replaceChildren();
    const actor=selected?.actor??null,music=!standalone&&!actor;
    const previousOwner=clip=>clip?.id&&state.find(it=>it!==selected&&it.clip?.id===clip.id)?.actor;
    let prepared=null;
    for(const it of state){
      const btn=button("",()=>choose(it),"speakerTab");
      btn.append(thumbnail(it.actor),create("span",refName(it.actor)));
      btn.title=refName(it.actor);btn.classList.toggle("active",selected===it);
      if(it.clip)btn.classList.add("hasVoice");
      tabs.append(btn);
    }
    if(!standalone&&(showMusic||!state.length))tabs.append(button("背景音乐",()=>choose(null),music?"active":""));
    const choice=create("select","","voiceChoice"),pending=create("option");
    const name=create("input","","voiceName");
    if(music){
      body.append(create("b","本镜头 BGM"),
        create("p","原声保留。配乐从头开始，超过 30 秒取前 30 秒，短音乐自动循环，跨段连续播放。"));
      if(!canVoice)body.append(create("small","为图片中的角色配音，请用「参考图生视频」并通过 @ 选择人物。文生视频可以指定一名说话人。"));
      else if(!actors.length)body.append(create("small","先在「参考图生视频」里用 @ 选择人物图片，再为角色选择录音卡。"));
    }else{
      body.append(create("b",standalone?"录制或导入人声":"本镜头音色 · "+refName(actor)),
        create("p","建议用 3 至 6 秒清晰的单人说话声。最多保留前 12 秒，保存前可以试听。"));
      if(standalone){
        name.type="text";name.maxLength=70;name.placeholder="录音卡名称，留空使用录音或文件名";
        name.setAttribute("aria-label","录音卡名称");
        if(initial)name.value=refName(initial)+" · 录音";
        body.append(name,create("small","保存后会生成独立录音卡，不自动绑定角色。从录音卡右侧的 + 拖线到「参考图生视频」镜头选择人物，或连到「文生视频」「图生视频」指定说话人。"));
      }else{
        choice.setAttribute("aria-label",refName(actor)+" 的录音卡");
        const shared=inherited?.(actor);
        const original=create("option",shared?"跟随音色库 · "+refName(shared):"MiniMax H3 默认音色");
        original.value="";choice.append(original);
        for(const clip of choices){
          const option=create("option",(clip.name||clip.path.split("/").pop())+(clip.seconds?" · "+Number(clip.seconds).toFixed(1)+" 秒":""));
          const owner=previousOwner(clip);
          if(owner)option.textContent+=" · 已指定给 "+refName(owner);
          option.value=clip.id;option.selected=clip.id===selected.clip?.id;choice.append(option);
        }
        choice.onchange=preview;
        body.append(choice,
          create("small",shared?"本镜默认跟随音色库，可在此设置单镜音色。若需使用 H3 默认音色，请在角色图旁点「本镜关闭」。":"选择录音卡，或导入、录制新样音后保存。选「MiniMax H3 默认音色」并保存，可断开本镜头的音色连线，录音卡仍会保留。"),
          create("small",actor.kind==="speaker"?"可为本镜头指定一名说话人。对白示例　<d>我们到了。</d>":
            "每个镜头最多用 3 个参考音色。对白示例　@"+refName(actor)+" 说 <d>我们到了。</d>"));
      }
    }
    const row=create("div","","row");
    const input=create("input");input.type="file";input.accept="audio/*,.mp3,.wav,.m4a,.flac,.ogg,.aac,.webm";input.hidden=true;
    const pick=button(music?"选择音乐":"导入样音",()=>{input.value="";input.click()},"pickSound");
    const rec=button("开始录音",record,"recordVoice");
    const status=create("small","","soundStatus");
    status.setAttribute("role","status");
    const player=create("audio");player.controls=true;player.preload="metadata";
    row.append(input,pick);if(!music)row.append(rec);
    body.append(row,status,player);
    if(music){
      const slider=create("input");slider.type="range";slider.min=0;slider.max=100;slider.value=volume;
      const label=create("label","","musicVolume"),percent=create("span");
      function change(){volume=Number(slider.value);percent.textContent=volume+"%";player.volume=volume/100}
      slider.oninput=change;change();label.append("音乐音量",slider,percent);body.append(label);
    }
    const bar=create("div","","row");
    const remove=button(music?"移除音乐":"恢复默认",()=>{
      if(music)return apply(null);
      choice.value="";preview();
    },"clearSound");
    const save=button(music?"保存音乐":standalone?"保存录音卡":"保存音色",()=>{
      const sample=chosen();
      if(!sample&&!actor)return notify("请先选择或录制音频");
      return apply(sample);
    },"saveSound");
    bar.append(remove,create("span","","fill"),button("取消",dismiss),save);body.append(bar);
    preview();
    function chosen(){
      if(actor)return choice.selectedOptions[0]===pending?prepared:choices.find(c=>c.id===choice.value)??null;
      return prepared||(music?bgm:null);
    }
    function preview(){
      clear();
      const sample=chosen();
      player.hidden=!sample;
      remove.hidden=standalone||(music?!bgm:!sample);
      if(!sample){
        player.removeAttribute("src");
        status.textContent=music?"尚未添加背景音乐":standalone?"请选择样音或开始录音":
          inherited?.(selected.actor)?"跟随角色音色库":selected.clip?"保存后恢复 MiniMax H3 默认音色":"使用 MiniMax H3 默认音色";
      }else if(sample===prepared){
        objectURL=URL.createObjectURL(sample.blob);player.src=objectURL;
        status.textContent=sample.name+" · "+sample.seconds.toFixed(1)+" 秒"+(sample.shortened?" · 已截取开头":music&&sample.seconds<30?" · 将循环播放":"")+" · 试听后点保存";
      }else{
        player.src=url({path:sample.path,type:sample.type||"input"});
        status.textContent=sample.name||sample.path.split("/").pop();
        const owner=actor&&previousOwner(sample);
        if(owner)status.textContent+=" · 保存后将这条录音改给 "+refName(actor)+"，"+refName(owner)+" 恢复默认音色";
      }
    }
    function lock(flag){
      editing=flag;
      for(const el of [pick,save,remove,rec,choice,name,...tabs.querySelectorAll("button")])el.disabled=flag;
    }
    async function apply(sample){
      if(editing||closed)return;
      lock(true);
      try{
        if(actor&&sample&&!previousOwner(sample)&&state.filter(it=>it!==selected&&it.clip).length>=3)
          throw new Error("本镜头最多使用 3 个参考音色，请先将其他角色恢复为默认音色");
        let clip=sample;
        if(sample&&sample===prepared){
          status.textContent="正在保存到本机…";
          const file=new File([sample.blob],(music?"bgm-":"voice-")+crypto.randomUUID()+".wav",{type:"audio/wav"});
          clip={file,name:name.value.trim()||sample.name,seconds:sample.seconds};
        }
        await commit({actor,clip,mute:false,volume,alive:()=>!closed,standalone});
        if(closed)return;
        dismiss();
        notify(standalone?"已创建录音卡，可从右侧的 + 连线到视频镜头":
          music?(clip?"背景音乐已保存":"已移除背景音乐"):
          clip?"已为 "+refName(actor)+" 选择录音卡":inherited?.(actor)?"已恢复跟随角色音色库":"已恢复 MiniMax H3 默认音色");
      }catch(e){if(!closed){status.textContent=e.message;lock(false)}}
    }
    async function load(file){
      if(!file||closed)return;
      lock(true);status.textContent="正在处理音频…";
      try{
        const next=await prepareSound(file,music);
        if(closed)return;
        prepared=next;
        if(actor){
          pending.textContent="新样音 · "+next.name;
          choice.append(pending);pending.selected=true;
        }
        preview();
      }catch(e){if(!closed)status.textContent=e.message}
      finally{if(!closed)lock(false)}
    }
    input.onchange=()=>load(input.files[0]);
    async function record(){
      if(recorder?.state==="recording"){stop();return}
      if(editing||closed)return;
      const devices=window.navigator.mediaDevices;
      if(!devices?.getUserMedia||!window.MediaRecorder)return notify("浏览器不能录音，请导入样音文件");
      lock(true);player.pause();
      try{
        status.textContent="等待麦克风权限…";
        stream=await devices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
        if(closed){stop();return}
        const chunks=[];
        const current=recorder=new window.MediaRecorder(stream);
        function finish(){
          if(recorder!==current)return false;
          recorder=null;stop(current);
          if(closed)return false;
          rec.textContent="开始录音";rec.classList.remove("recording");
          return true;
        }
        current.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
        current.onerror=()=>{
          if(!finish())return;
          lock(false);status.textContent="录音失败，请重新录制或导入音频";
        };
        current.onstop=()=>{if(finish())load(new Blob(chunks,{type:current.mimeType}))};
        current.start();const started=Date.now();
        rec.disabled=false;rec.textContent="停止录音";rec.classList.add("recording");
        status.textContent="正在录音 · 0 / 12 秒";
        timer=setInterval(()=>{
          const n=(Date.now()-started)/1000;
          status.textContent="正在录音 · "+n.toFixed(1)+" / 12 秒";
          if(n>=12)stop();
        },150);
      }catch{stop();lock(false);status.textContent="无法使用麦克风，请检查授权或导入样音"}
    }
  }
  render();
  return cleanup;
}
