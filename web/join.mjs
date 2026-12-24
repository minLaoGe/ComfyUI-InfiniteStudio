import {buildJoin} from "./recipes.mjs?v=studio16-edit1";

export const isJoin=o=>o?.kind==="join";
export const videoSource=o=>o?.kind==="video" || (o?.kind==="flow" && o.draft.mode.endsWith("video"));
export const newJoin=()=>({id:crypto.randomUUID(),kind:"join",name:"视频合一",w:510,h:452,x:0,y:0,inputs:[]});
const label=o=>o?.name||o?.path?.split(/[\\/]/).pop()||"视频镜头";
const order=new Intl.Collator("zh-CN",{numeric:true});
export function sortedClips(list){
  const numbered=list.every(o=>/^(?:E?\d+|第\s*\d+|镜头\s*\d+)/i.test(label(o)));
  return list.slice().sort((a,b)=>numbered?order.compare(label(a),label(b)):a.y-b.y||a.x-b.x);
}
export function selectedClips(list){
  const flows=new Set(list.filter(o=>o.kind==="flow").map(o=>o.id));
  return sortedClips(list.filter(o=>videoSource(o)&&!flows.has(o.parent)));
}
export function shotSources(items){
  const flows=items.filter(o=>o.kind==="flow"&&videoSource(o));
  return sortedClips(flows.length?flows:items.filter(o=>o.kind==="video"&&!o.continuousReel&&o.params?.mode!=="join"));
}
export function joinError(node,from,items){
  if(!videoSource(from))return "视频合一只接收视频或视频生成节点";
  if(node.inputs.includes(from.id))return "这个输入已连接";
  if(node.inputs.length>=100)return "单次最多接 100 段，可把合成结果接入下一个节点";
  const seen=new Set(),map=new Map(items.map(o=>[o.id,o])),pending=[from.id];
  while(pending.length){
    const id=pending.pop();
    if(id===node.id)return "不能把合成结果接回它自己的输入";
    if(seen.has(id))continue;
    seen.add(id);
    const item=map.get(id);
    if(item?.parent)pending.push(item.parent);
    if(isJoin(item))pending.push(...item.inputs);
  }
  return "";
}
export function sequence(node,items){
  const map=new Map(items.map(o=>[o.id,o])),latest=new Map(),running=new Set();
  for(const item of items){
    if(item.kind==="job"&&!item.error)running.add(item.parent);
    if(item.kind!=="video"||!item.path||!item.parent)continue;
    const old=latest.get(item.parent);
    if(!old||(item.completedAt||0)>=(old.completedAt||0))latest.set(item.parent,item);
  }
  return node.inputs.map(id=>{
    const source=map.get(id);
    const video=source?.kind==="video"?source:latest.get(id);
    const error=!videoSource(source)?"输入失效":running.has(id)?"生成中":!video?.path?"待生成":"";
    const seconds=Number(video?.duration||video?.params?.seconds||source?.draft?.seconds)||0;
    return {id,source,video,error,name:source?label(source):"失效的输入",seconds};
  });
}
export function describeJoin(rows){
  const bad=rows.find(r=>r.error);
  const different=rows.find(r=>r.video?.width&&r.video?.height&&rows[0].video?.width&&rows[0].video?.height&&
    (r.video.width!==rows[0].video.width||r.video.height!==rows[0].video.height));
  const seconds=rows.every(r=>r.seconds)?rows.reduce((sum,r)=>sum+r.seconds,0):0;
  const t=Math.round(seconds),clock=Math.floor(t/60)+":"+String(t%60).padStart(2,"0");
  const problem=rows.length<2?"至少连接两段视频":bad?bad.name+" · "+bad.error:
    different?"尺寸不一致 · "+different.name+"，请使用相同分辨率":"";
  return {problem,seconds,summary:rows.length+" 段"+(seconds?" · "+clock:"")+" · 保留原声"};
}
export function joinJob(node,items){
  const rows=sequence(node,items);
  const {problem,seconds}=describeJoin(rows);
  if(problem)throw Error(problem);
  const paths=rows.map(({video})=>video.path+(video.type==="output"?" [output]":""));
  const first=rows[0].video;
  const params={mode:"join",prompt:rows.map((r,i)=>(i+1)+". "+r.name).join("\n"),seconds,paths};
  return {graph:buildJoin(paths,"join"),params,width:first.width||720,height:first.height||1280};
}

// The node stores source IDs. Resolve generated files again at submission time.
export function renderJoin(node,el,items,{preview,change,combine,notify,busy}){
  const rows=sequence(node,items),info=describeJoin(rows);
  const panel=el.querySelector(".join-body");
  const top=panel.querySelector(".join-list")?.scrollTop||0;
  panel.replaceChildren();
  el.querySelector(".caption span").textContent=node.name||"视频合一";
  function child(parent,tag,cls,text){
    const x=document.createElement(tag);x.className=cls;x.textContent=text||"";parent.append(x);return x;
  }
  function button(parent,cls,text,hint,fn,disabled=false){
    const x=child(parent,"button",cls,text);
    x.type="button";x.title=hint;x.setAttribute("aria-label",hint);x.disabled=disabled;
    x.onclick=e=>{e.stopPropagation();fn()};return x;
  }
  function edit(ids){change(node,ids)}
  function move(i,delta){
    const ids=node.inputs.slice();
    ids.splice(i+delta,0,ids.splice(i,1)[0]);edit(ids);
    panel.querySelectorAll(".join-row")[i+delta]?.scrollIntoView({block:"nearest"});
  }
  function allShots(){
    const ids=node.inputs.slice();
    for(const s of shotSources(items)){
      if(ids.includes(s.id)||rows.some(r=>r.video?.id===s.id||r.video?.parent===s.id))continue;
      const error=joinError({...node,inputs:ids},s,items);
      if(error)return notify(error);
      ids.push(s.id);
    }
    if(ids.length===rows.length)return notify("没有可追加的镜头");
    edit(ids);
  }
  const head=child(panel,"div","join-head");
  child(head,"b","","视频合一");
  button(head,"","接入全部镜头","追加画布上的视频生成节点，没有生成节点时追加独立视频",allShots,busy);
  button(head,"","自动排序","按镜号排序，未编号时按画布从上到下、从左到右",()=>{
    edit(sortedClips(rows.map(r=>r.source)).map(o=>o.id));
  },busy||rows.length<2||rows.some(r=>!r.source));
  const list=child(panel,"div","join-list");
  if(!rows.length)child(list,"div","join-empty","从视频或视频生成节点右侧的 ＋ 拉线到这里\n连接生成节点会跟随最新成片，连接视频可锁定版本");
  rows.forEach(({name,source,video,error,seconds},i)=>{
    const line=child(list,"div","join-row"+(error?" missing":""));
    child(line,"span","join-index",String(i+1).padStart(2,"0"));
    const live=source?.kind==="flow";
    const title=button(line,"join-title","▶  "+name,(live?"跟随最新结果":"固定视频")+" · 预览 "+name,()=>preview(video),!video?.path);
    title.setAttribute("aria-label","预览 "+name);
    child(line,"small","",error||((live?"最新  ":"")+(seconds?Number(seconds.toFixed(2))+"s":"就绪")));
    button(line,"","↑","上移第 "+(i+1)+" 段",()=>move(i,-1),busy||i===0);
    button(line,"","↓","下移第 "+(i+1)+" 段",()=>move(i,1),busy||i===rows.length-1);
    button(line,"join-cut","×","断开第 "+(i+1)+" 段",()=>edit(node.inputs.filter((_,k)=>i!==k)),busy);
  });
  const foot=child(panel,"div","join-foot");
  const status=child(foot,"span",info.problem?"join-warning":"",info.problem||info.summary);
  status.title=status.textContent;
  button(foot,"join-run",busy?"合成中…":"合成视频",info.problem||"按上方顺序合成新 MP4，保留源文件",()=>combine(node),busy||!!info.problem);
  list.scrollTop=top;
}
