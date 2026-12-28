import {castPairs} from "./cast.mjs?v=studio18-cast1";
import {bindPrompt,pictureName} from "./mentions.mjs?v=tela1";
import {referenceLimit} from "./recipes.mjs?v=tela1";
// Connections are ordered inputs. Keep historical result.parent relationships separate.
export const limits={txt2img:0,img2img:1,txt2video:0,img2video:2,ref2video:9};
const isPicture=o=>o.kind==="image"||o.kind==="slot";
const isVoice=o=>o.kind==="voice";
const voiceModeError="录音只能连接到视频节点，请切换模式或断开录音线";
const narratorLimitError="文生视频和图生视频仅支持一条录音，请先断开已有录音线";
const voiceLimitError="每个镜头最多连接 3 条录音，请先断开一条录音线";
const voiceConflict="这个角色已有录音，请先取消原有指定或选择其他角色";
export const sourceOK=o=>["image","slot","prefix","voice"].includes(o?.kind);
export const inputGroup=o=>isPicture(o)?"picture":o.kind;
// Only the submitted job gets the merged text. Never append to the editor draft.
export function composePrompt(list,local){
  const join=parts=>parts.filter(s=>s?.trim()).join("\n");
  const promptPrefix=join(list.filter(o=>o.kind==="prefix").map(o=>o.text));
  return {promptPrefix,prompt:join([promptPrefix,local])};
}
export const refName=o=>o.kind==="prefix"?(o.text?.trim().split(/\r?\n/,1)[0].slice(0,26)||"空前缀"):
  o.name || (o.kind==="note"?"备注":o.path?.split("/").pop()?.replace(/\.[^./]+$/,"")||"待选图片");
export const inputs=(node,items)=>{
  const map=new Map(items.map(o=>[o.id,o]));
  return node.inputs.map(id=>map.get(id)).filter(Boolean);
};
export const pictures=(node,items)=>inputs(node,items).filter(isPicture);

// Bind to card IDs on this shot only. A link with no target stays silent,
// even if other inputs are later removed or rearranged.
function voiceTargetError(node,list,voiceId,actorId){
  if(node.draft.mode!=="ref2video")return "只有参考图生视频可以为录音指定角色图片";
  if(!actorId)return "";
  if(!list.some(o=>o.kind==="image"&&o.id===actorId))return "请选择已连接到这个镜头的角色图片";
  if(list.some(o=>isVoice(o)&&o.id!==voiceId&&node.voiceTargets?.[o.id]===actorId))return voiceConflict;
  return "";
}
function saveVoiceTarget(node,voiceId,actorId){
  node.voiceTargets={...node.voiceTargets};
  if(actorId)node.voiceTargets[voiceId]=actorId;
  else delete node.voiceTargets[voiceId];
}
export function setVoiceTarget(node,items,voiceId,actorId){
  const list=inputs(node,items);
  if(!list.some(o=>isVoice(o)&&o.id===voiceId))throw new Error("请先将这条录音连接到镜头");
  const why=voiceTargetError(node,list,voiceId,actorId);
  if(why)throw new Error(why);
  saveVoiceTarget(node,voiceId,actorId);
}
export function voiceFor(node,items,actorId){
  if(!actorId||node?.draft?.mode!=="ref2video"||!node.voiceTargets)return;
  const list=inputs(node,items);
  if(!list.some(o=>o.kind==="image"&&o.id===actorId))return;
  return list.find(o=>isVoice(o)&&node.voiceTargets[o.id]===actorId);
}
export function pruneVoices(node,items){
  if(!node.voiceTargets)return;
  const list=inputs(node,items),actors=new Set(list.filter(o=>o.kind==="image").map(o=>o.id));
  const targets={};
  for(const o of list){
    const actor=node.voiceTargets[o.id];
    if(isVoice(o)&&actors.has(actor))targets[o.id]=actor;
  }
  node.voiceTargets=targets;
}
function singleActor(list){
  const refs=list.filter(isPicture);
  return refs.length===1&&refs[0].kind==="image"?refs[0].id:"";
}
export function canConnect(node,from,items,actorId){
  if(node?.kind!=="flow"||!sourceOK(from))return "将图片、前缀或录音连接到生成节点";
  if(node.inputs.includes(from.id))return "这张卡片已连接";
  if(from.kind==="prefix")return "";
  if(isVoice(from)){
    const list=inputs(node,items);
    if(["txt2video","img2video"].includes(node.draft.mode))return list.some(isVoice)?narratorLimitError:"";
    if(node.draft.mode!=="ref2video")return voiceModeError;
    if(list.filter(isVoice).length>=3)return voiceLimitError;
    return voiceTargetError(node,list,from.id,actorId??singleActor(list));
  }
  const count=pictures(node,items).length;
  if(node.draft.mode.endsWith("img")){
    const max=referenceLimit(node.draft);
    if(count>=max)return max===1?"当前图生图只接收一张图，请先移除原图":"当前模型最多支持 "+max+" 张参考图";
  }else if(count>=9)return "H3 最多支持 9 张参考图";
  return "";
}
export function connect(node,from,items,actorId){
  const why=canConnect(node,from,items,actorId);
  if(why)throw new Error(why);
  if(isVoice(from)){
    if(node.draft.mode==="ref2video")saveVoiceTarget(node,from.id,actorId??singleActor(inputs(node,items)));
    node.inputs.push(from.id);
    return;
  }
  node.inputs.push(from.id);
  if(from.kind==="prefix")return;
  if(node.draft.mode==="txt2img")node.draft.mode="img2img";
  if(["txt2video","img2video"].includes(node.draft.mode))node.voiceTargets={};
  if(node.draft.mode==="txt2video"||(node.draft.mode==="img2video"&&pictures(node,items).length>2))node.draft.mode="ref2video";
  if(node.draft.mode==="ref2video"&&node.draft.videoModel==="tela-fl2va")node.draft.videoModel="tela-ref2va";
}
export function newFlow(mode,label=""){
  return {id:crypto.randomUUID(),kind:"flow",name:label,inputs:[],voiceTargets:{},w:424,h:238,x:0,y:0,
    draft:{mode,seconds:"3",size:mode.endsWith("video")?"1152×640":"832×480",strength:"65",seed:"",prompt:"",sound:"",quality:"max"}};
}
export function sharedExample(initial=[]){
  const sources=["场景 A","场景 B","角色 A","角色 B"].map((name,i)=>{
    const item=initial[i];
    const base=item
      ?{kind:"image",path:item.path,type:item.type,width:item.width,height:item.height}
      :{kind:"slot"};
    return {...base,id:crypto.randomUUID(),name:item?.name||name,x:0,y:i*222,w:296,h:166.5};
  });
  const nodes=["镜头 A","镜头 B"].map((label,i)=>{
    const f=newFlow("ref2video",label);
    f.x=694;f.y=85+i*339;f.tone=i?"amber":"mint";
    f.inputs=sources.slice(i).map(o=>o.id);
    return f;
  });
  return [...sources,...nodes];
}
const voicePath=o=>o.path+(o.type==="output"?" [output]":"");
export function resolveInputs(node,items){
  const params={...node.draft};
  delete params.voices;
  delete params.mutedVoices;
  delete params.h3Prompt;
  delete params.promptPrefix;
  // Legacy boards use input IDs to associate notes with a shot. Validate the
  // original links first, then omit notes without rewriting the saved graph.
  const linked=inputs(node,items);
  if(linked.length!==node.inputs.length)throw new Error("有输入已移除，请重新连接");
  const list=linked.filter(o=>o.kind!=="note");
  const refs=list.filter(isPicture),audio=list.filter(isVoice),limit=params.mode==="img2img"?referenceLimit(params):limits[params.mode];
  if(audio.length&&["txt2video","img2video"].includes(params.mode)){
    if(audio.length>1)throw new Error(narratorLimitError);
    if(!audio[0].path)throw new Error("找不到录音文件，请重新导入录音");
    params.voices=[{index:0,name:"说话人",path:voicePath(audio[0])}];
  }else if(audio.length&&params.mode!=="ref2video")throw new Error(voiceModeError);
  if(audio.length>3)throw new Error(voiceLimitError);
  if(refs.length>limit)throw new Error(limit?"当前模式最多支持 "+limit+" 张图片，请移除多余连线":"文生模式不接收图片，请选择图生模式或移除图片连线");
  if(limit&&!refs.length)throw new Error("请先从图片右侧的 + 拉线到该节点");
  const missing=refs.filter(o=>!o.path);
  if(missing.length)throw new Error("请先填入图片 · "+missing.map(refName).join("、"));
  const {prompt,promptPrefix}=composePrompt(list,params.prompt);
  if(!prompt)throw new Error("请填写提示词，或连接写有内容的前缀");
  params.prompt=prompt;
  if(promptPrefix)params.promptPrefix=promptPrefix;
  const bound=params.mode==="ref2video"?bindPrompt(params.prompt,refs,params.mentions):null;
  if(bound){
    params.h3Prompt=bound.text;
    params.voices=[];
    for(const voice of audio){
      const actorId=node.voiceTargets?.[voice.id];
      const i=refs.findIndex(o=>o.id===actorId);
      if(i<0)continue;
      if(!voice.path)throw new Error("找不到录音文件，请重新导入录音");
      if(params.voices.some(v=>v.index===i+1))throw new Error(voiceConflict);
      params.voices.push({index:i+1,name:pictureName(refs[i]),path:voicePath(voice)});
      bound.used.add(actorId);
    }
    for(const {actor,clip} of castPairs(node,items)){
      if(!clip.path)throw Error("缺少角色样音 · "+clip.castRole);
      params.voices.push({index:refs.indexOf(actor)+1,name:pictureName(actor),path:voicePath(clip)});
      bound.used.add(actor.id);
    }
    if(params.voices.length>3)throw Error((node.name||"当前镜头")+" 超过 3 个参考音色，请在下方关闭不说话角色的全局音色");
  }
  return {...params,images:refs.map(o=>o.path+(o.type==="output"?" [output]":"")),imageNames:refs.map(o=>bound?.used.has(o.id)?pictureName(o):o.name||"")};
}
export function arrangeGraph(list) {
  const nodes=list.filter(o=>o.kind==="flow");
  if(!nodes.length)return false;
  const map=new Map(list.map(o=>[o.id,o])),depths=new Map();
  const visiting=new Set();
  function depth(o){
    if(depths.has(o.id))return depths.get(o.id);
    if(visiting.has(o.id))return 0;
    visiting.add(o.id);
    const parents=(o.inputs||[o.parent]).map(id=>map.get(id)).filter(Boolean);
    const n=parents.length?Math.max(...parents.map(depth))+1:0;
    visiting.delete(o.id);depths.set(o.id,n);return n;
  }
  const columns=[];
  for(const o of list)(columns[depth(o)]??=[]).push(o);
  const heights=columns.map(col=>col.reduce((s,o)=>s+o.h+64,0));
  const h=Math.max(...heights);
  let x=0;
  for(const [i,col] of columns.entries()){
    let y=(h-heights[i])/2;
    for(const o of col){o.x=x;o.y=y;y+=o.h+64}
    x+=Math.max(...col.map(o=>o.w))+252;
  }
  return true;
}
