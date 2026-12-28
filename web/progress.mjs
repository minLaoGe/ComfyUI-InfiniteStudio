// ComfyUI publishes both single-node ticks and full progress_state snapshots.
// Never tie a tick to the position in the queue or to the checkpoint directory.
const stages={
  InfiniteStudioPrepareTela:"Tela · 释放原生模型显存",VRAM_Debug:"释放原生模型显存",StringSubstring:"准备文本",
  TelaRefs:"Tela · 准备参考素材",TelaAdvancedOptions:"Tela · 设置采样参数",
  TelaImageRender:"Tela · 生成图片",TelaVideoRender:"Tela · 生成视频",
  UNETLoader:"加载模型",CLIPLoader:"加载文本模型",VAELoader:"加载编解码器",
  LoadImage:"读取参考图",LoadVideo:"读取片段",LoadAudio:"读取音频",
  CLIPTextEncode:"解析提示词",MiniMaxH3ReferenceToVideo:"处理角色参考",
  MiniMaxH3ImageToVideo:"准备视频",KSampler:"采样",SamplerCustomAdvanced:"采样",
  VAEDecode:"解码画面",VAEDecodeAudio:"解码音频",FrameInterpolate:"补帧",
  AudioMerge:"混合音频",CreateVideo:"生成视频",InfiniteStudioSegment:"保存片段",
  ConcatenateVideo:"合成视频",SaveVideo:"保存视频",SaveImage:"保存图片"
};
const number=n=>Number.isFinite(n)&&n>=0;
const fraction=n=>n?.state==="finished"?1:
  number(n?.value)&&number(n.max)&&n.max>0?Math.min(1,n.value/n.max):0;
const percent=ratio=>Math.min(99,Math.floor(100*ratio));
const count=n=>Math.round(n*10)/10;
function steps(type,n){
  if(!n||!number(n.value)||!number(n.max)||n.max<=1)return "";
  return " "+count(Math.min(n.value,n.max))+"/"+count(n.max)+(stages[type]==="采样"?" 步":"");
}

const sheetViews={17:"正面全身",117:"侧面",217:"背面",317:"面部细化"};
const sceneViews={35:"右侧",45:"背面",55:"左侧"};
const imageSampler=n=>["KSampler","TelaImageRender"].includes(n?.class_type);
function viewSamplers(graph,meta){
  const sampled=views=>Object.keys(views).every(id=>imageSampler(graph[id]));
  // A scene reuses the original front tile. Only the three redraws are sampled.
  if(graph[19]?.class_type==="SaveImage"&&graph[19].inputs?.images?.[0]==="62"&&
      [60,61,62].every(id=>graph[id]?.class_type==="ImageStitch")&&sampled(sceneViews))return sceneViews;
  if(meta?.sheet===true||sampled(sheetViews))return sheetViews;
  return null;
}

function sheetProgress(graph,nodes,views){
  const scene=views===sceneViews,ids=Object.keys(views);
  const name=scene?"场景四视图":"设定图";
  const save=graph[19]&&graph[19].class_type!=="SaveImage"?null:nodes[19];
  if(save?.state==="finished")return {label:"输出已保存",value:100};
  if(save?.state==="running")return {label:"保存"+name,value:99};
  // Independent branches may run out of order. Reserve 4% for assembly/save.
  let work=0,active;
  for(const id of ids){
    const node=nodes[id];
    if(node?.state==="finished"||(scene&&nodes[Number(id)+1]))work++;
    else if(node?.state==="running"){
      work+=fraction(node);
      if(!active||fraction(nodes[active])===1)active=id;
    }
  }
  if(work===ids.length||(scene&&nodes[62]))return {label:name+"拼版",value:96};
  const label=active?views[active]+(graph[active]?.class_type==="TelaImageRender"?" · Tela 生图":" · 采样"+steps("KSampler",nodes[active])):
    work?name+" · 已完成 "+work+"/"+ids.length+(scene?" 个补充视角":" 个视角"):"准备"+name;
  return {label,value:Math.floor((96/ids.length)*work)};
}

export function describeProgress(graph,meta,nodes,checkpoint=0){
  const active=Object.keys(nodes).find(id=>nodes[id].state==="running");
  const current=nodes[active],type=graph[active]?.class_type;
  const stage=(stages[type]||"执行中")+steps(type,current);
  const parts=Number.isInteger(meta?.parts)&&meta.parts>1&&meta.parts<=10?meta.parts:1;
  const segmented=parts>1;
  const image=imageSampler(graph[17]);
  const video=["SamplerCustomAdvanced","TelaVideoRender"].includes(graph[32]?.class_type)||segmented;
  const hasData=Object.keys(nodes).length>0;
  if(!hasData&&!checkpoint&&!(segmented&&graph[190]?.class_type==="LoadVideo"))
    return {label:segmented?"第 1/"+parts+" 段 · 等待进度数据":"等待进度数据",value:null};
  const views=viewSamplers(graph,meta);
  if(views)return sheetProgress(graph,nodes,views);
  if(!meta||(!image&&!video)){
    // For unrelated workflows the graph can have lazy branches. Only state
    // what the running node itself reports, with no guess about total work.
    return {label:current?"当前节点 · "+stage:"正在切换节点",
      value:current?.max>1&&number(current.value)?Math.floor(100*fraction(current)):null,nodeOnly:true};
  }
  // One unit per sampling step, plus one each for interpolation (if present),
  // writing each output and joining the final movie. This is not a time estimate.
  const output=image?19:8;
  if(nodes[output]?.state==="finished"&&(!graph[9]||nodes[9]?.state==="finished"))
    return {label:"输出已保存",value:100};
  const base=i=>segmented?i*100:0;
  const sample=i=>base(i)+(image?17:32);
  const configured=graph[17]?.class_type==="TelaImageRender"?6:
    graph[image?17:28]?.inputs?.steps??Object.values(graph).find(node=>node.class_type==="TelaVideoRender")?.inputs?.steps;
  const totalSteps=Number.isInteger(configured)&&configured>0?configured:8;
  const interpolate=video&&Object.values(graph).some(n=>n?.class_type==="FrameInterpolate");
  const units=totalSteps+Number(interpolate)+1;
  const total=units*parts+Number(segmented);
  let done=Math.min(parts,checkpoint);
  if(segmented){
    for(let i=1;i<=parts;i++){
      const saved=base(i)+90;
      if(graph[saved]?.class_type==="LoadVideo"||nodes[saved]?.state==="finished")done=Math.max(done,i);
      // Each later sampler depends on the preceding saved tail frame.
      if(nodes[sample(i)])done=Math.max(done,i-1);
    }
    if(type==="ConcatenateVideo"||type==="SaveVideo")done=parts;
    if(done===parts){
      const saving=type==="SaveVideo"||nodes[7]?.state==="finished";
      return {label:saving?"保存成片":"合成视频",value:percent(units*parts/total)};
    }
  }
  const part=done+1,offset=base(part),sampler=nodes[sample(part)];
  const filled=nodes[offset+38],saving=nodes[segmented?offset+90:output];
  const afterSampling=!!(filled||saving||nodes[offset+(image?18:33)]||video&&nodes[offset+34]);
  const work=done*units+(afterSampling?1:fraction(sampler))*totalSteps+
    (interpolate?(saving?1:fraction(filled)):0)+fraction(saving);
  const prefix=segmented?"第 "+part+"/"+parts+" 段 · ":"";
  const previous=segmented&&Number(active)>=100&&Math.floor(Number(active)/100)<part;
  const caption=current&&!previous?stage:sampler?.state==="finished"?"处理输出":done?"准备生成":"准备中";
  return {label:prefix+caption,value:percent(work/total)};
}

export function queueProgress({api,create,header}){
  const running=new Map(),tip=header.title;
  const storageKey="InfiniteStudio.queue.progress";
  const storage=()=>header.ownerDocument.defaultView.sessionStorage;
  function restore(id){
    try{
      const cached=JSON.parse(storage().getItem(storageKey));
      if(cached?.id===id&&number(cached.value)&&cached.value<100&&typeof cached.label==="string")
        return {label:cached.label,value:cached.value};
    }catch{}
  }
  function render(job){
    const info=job.info;
    const amount=info.value===null?"":(info.nodeOnly||info.value===100?"":"约 ")+info.value+"%";
    const summary=info.label+(amount?" · "+amount:"");
    if(running.size===1){
      header.title=tip+" · "+summary;
      if(info.value===null)header.style.removeProperty("--progress");
      else header.style.setProperty("--progress",info.value+"%");
    }
    if(!job.view?.box.isConnected)return;
    const {bar,label,amountEl}=job.view;
    if(label.textContent!==info.label)label.textContent=info.label;
    if(amountEl.textContent!==amount)amountEl.textContent=amount;
    job.view.box.title=job.views===sceneViews?"正面沿用母图，按三个补充视角的采样进度估算，最后 4% 用于拼版和保存。":
      job.views?"按四个视角的采样步数估算，最后 4% 用于拼版和保存。":
      info.nodeOnly?"显示当前节点上报的进度。":"按采样步数和输出阶段估算，补帧、保存和合成各计一步。";
    bar.setAttribute("aria-valuetext",summary);
    bar.setAttribute("aria-label",info.nodeOnly?"当前节点进度":"任务进度");
    if(info.value===null)bar.removeAttribute("aria-valuenow");
    else{
      bar.setAttribute("aria-valuenow",String(info.value));
      bar.style.setProperty("--progress",info.value+"%");
    }
  }
  function update(job){
    const next=describeProgress(job.graph,job.meta,job.nodes,job.completed);
    // A delayed checkpoint or snapshot must not roll an atomic job backwards.
    if(!next.nodeOnly&&job.info.value!==null&&(next.value===null||next.value<job.info.value))return;
    if(next.value===job.info.value&&next.label===job.info.label)return;
    job.info=next;render(job);
    if(!next.nodeOnly&&next.value!==null){
      try{storage().setItem(storageKey,JSON.stringify({id:job.id,value:next.value,label:next.label}))}catch{}
    }
  }
  function sync(rows){
    for(const id of running.keys())if(!rows.some(row=>row[1]===id))running.delete(id);
    for(const [,id,graph,extra] of rows){
      if(!id||running.has(id))continue;
      const meta=extra?.infinite_studio,nodes=Object.create(null);
      const job={id,meta,graph:graph||{},nodes,completed:0};
      job.views=viewSamplers(job.graph,meta);
      job.info=restore(id)||describeProgress(job.graph,meta,nodes);
      running.set(id,job);
    }
    if(running.size===1)render(running.values().next().value);
    else {header.title=tip;header.style.removeProperty("--progress")}
  }
  function attach(el,id){
    const job=running.get(id);
    if(!job)return;
    const box=create("div",null,"queueProgress"),caption=create("div",null,"progressCaption");
    const label=create("span"),amountEl=create("span");
    const bar=create("div",null,"progressTrack");
    bar.setAttribute("role","progressbar");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax","100");
    bar.setAttribute("aria-valuetext","等待进度数据");
    caption.append(label,amountEl);box.append(caption,bar);el.append(box);
    job.view={box,label,amountEl,bar};
  }
  function checkpoint(id,completed){
    const job=running.get(id);
    if(!job||!Number.isInteger(completed)||completed<=job.completed||completed>job.meta?.parts)return;
    job.completed=completed;update(job);
  }
  api.addEventListener?.("progress_state",({detail:d})=>{
    const job=running.get(d?.prompt_id);
    if(!job||!d.nodes)return;
    const nodes=Object.create(null);
    for(const [key,n] of Object.entries(d.nodes)){
      if(!n||n.prompt_id&&n.prompt_id!==job.id||!["running","finished"].includes(n.state))continue;
      nodes[n.node_id??key]={state:n.state,value:n.value,max:n.max};
    }
    // A delayed snapshot must not erase another branch's already reported steps.
    if(job.views)for(const id of Object.keys(job.views)){
      // ComfyUI may skip a cached sampler and first report its decoder.
      if(job.views===sceneViews&&nodes[Number(id)+1])nodes[id]={state:"finished"};
      if(fraction(job.nodes[id])>fraction(nodes[id]))nodes[id]=job.nodes[id];
    }
    job.nodes=nodes;update(job);
  });
  api.addEventListener?.("progress",({detail:d})=>{
    const job=running.get(d?.prompt_id);
    if(!job||d.node==null||!number(d.value)||!number(d.max)||!d.max)return;
    const key=String(d.node);
    if(job.nodes[key]?.state==="finished")return;
    if(job.views?.[key]&&fraction(d)<fraction(job.nodes[key]))return;
    for(const [id,node] of Object.entries(job.nodes)){
      if(job.views?.[id])continue;
      if(node.state==="running"&&id!==key)delete job.nodes[id];
    }
    job.nodes[key]={state:"running",value:d.value,max:d.max};update(job);
  });
  return {sync,attach,checkpoint,paint:()=>running.forEach(render)};
}
