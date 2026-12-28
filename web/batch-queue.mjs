import {resolveInputs,pictures} from "./flow.mjs?v=refErrors1";
import {redrawPrompt} from "./mentions.mjs?v=refErrors1";
import {prepareJob,taskGraph} from "./timing.mjs?v=imageModels2";

const imageModes=new Set(["txt2img","img2img"]);
const videoModes=new Set(["txt2video","img2video","ref2video"]);
function numberOf(o){
  const name=o.name?.trim()||"";
  // A shot can have both a production step and a shot number, e.g. “06 · 01”.
  const shot=o.draft.mode.endsWith("video")&&/^\d+\s*·\s*(\d+)(?=\s|$)/.exec(name);
  return Number((shot||/^(?:图|第|E)?\s*(\d+)/i.exec(name))?.[1]??Number.MAX_SAFE_INTEGER);
}
const byPosition=(a,b)=>numberOf(a)-numberOf(b)||a.y-b.y||a.x-b.x;

export function candidates(items,mode){
  const modes=mode==="images"?imageModes:videoModes;
  const busy=new Set(),done=new Set();
  for(const o of items){
    if(o.kind==="job"&&!o.error)busy.add(o.parent);
    if(o.kind==="video"&&o.path)done.add(o.parent);
  }
  const targets=[],skipped={busy:0,done:0};
  for(const f of items){
    if(f.kind!=="flow"||!modes.has(f.draft?.mode))continue;
    if(busy.has(f.id))skipped.busy++;
    else if(mode==="missing"&&done.has(f.id))skipped.done++;
    else targets.push(f);
  }
  return {targets:targets.sort(byPosition),skipped};
}

// Match the normal editor submission while keeping each node's own aliases,
// seed, sound, and selected references independent of the current selection.
export function prepareFlow(f,items){
  const d=resolveInputs(f,items);
  if(!d.prompt?.trim())throw Error("缺少提示词");
  if(videoModes.has(d.mode)&&d.mode!=="ref2video"&&/[@＠]/.test(d.prompt))
    throw Error("请在参考图生视频模式中使用 @");
  if(!d.seed)d.seed=String(crypto.getRandomValues(new Uint32Array(1))[0]);
  const prepared=prepareJob(d,f);
  let submission=prepared;
  if(d.mode==="img2img"){
    const refs=pictures(f,items);
    const params={...prepared.params,prompt:redrawPrompt(d.prompt,refs,d.mentions,d.imageModel)};
    if(d.promptPrefix)params.promptPrefix=redrawPrompt(d.promptPrefix,refs,d.mentions,d.imageModel);
    submission={...prepared,params};
  }
  return {prepared,graph:taskGraph(submission)};
}

export async function submitBatch(items,mode,{active,enqueue,register,progress}){
  const {targets,skipped}=candidates(items,mode);
  const issues=[],jobs=[];
  // Freeze the whole selection before the first asynchronous submission.
  for(const [i,f] of targets.entries()){
    const name=f.name?.trim()||((mode==="images"?"图片":"视频")+" "+(i+1));
    try{jobs.push({f,name,...prepareFlow(f,items)})}
    catch(err){issues.push(name+" · "+err.message)}
  }
  let added=0,stopped=0;
  for(const [i,job] of jobs.entries()){
    const {f,name}=job;
    if(!active()){
      stopped=jobs.length-i;
      break;
    }
    if(!items.includes(f)){
      issues.push(name+" · 节点已移除");
      continue;
    }
    if(items.some(o=>o.kind==="job"&&!o.error&&o.parent===f.id)){
      skipped.busy++;
      continue;
    }
    progress(i+1,jobs.length);
    let id;
    try{id=await enqueue(job)}
    catch(err){
      issues.push(name+" · "+err.message);
      if(!err.status||err.status>=500){
        stopped=jobs.length-i-1;
        break;
      }
      continue;
    }
    register(job,id);
    added++;
  }
  return {added,skipped,issues,stopped};
}
