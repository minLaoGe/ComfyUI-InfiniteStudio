import {partLimit,buildPrompt,buildJoin,usesH3References,imageModelFor,videoModelFor,originalSteps,videoTuning} from "./recipes.mjs?v=tela1";
import {sceneViewsGraph} from "./scene-views.mjs?v=tela1";
import {mixBgm} from "./bgm.mjs?v=studio9";
import {sheetLayout,sheetGraph} from "./sheet.mjs?v=tela1";

export const isSceneViews=d=>d?.mode==="img2img"&&d.sheetMode==="scene";

export const rates=[24,30,48,60];
export const maxSeconds=30;
export {partLimit};
export const defaultRate=size=>/^(1280×720|720×1280)$/.test(size)?60:24;
export const durationLabel=(frames,fps)=>+((frames/fps).toFixed(3))+" 秒";

export function timing(d={}){
  const fallback=videoModelFor(d.videoModel).engine==="tela"?24:defaultRate(d.size);
  const fps=rates.includes(Number(d.fps))?Number(d.fps):fallback;
  const frames=d.seconds!=null?Math.round(Number(d.seconds)*fps):Number(d.frames)||5*fps;
  if(!Number.isInteger(frames)||frames<fps||frames>fps*maxSeconds)
    throw new Error("视频时长应为 1 至 "+maxSeconds+" 秒");
  const capacity=fps*partLimit;
  const count=Math.ceil(frames/capacity);
  const parts=Array.from({length:count},(_,i)=>Math.min(capacity,frames-i*capacity));
  return {fps,frames,seconds:frames/fps,parts};
}

export function jobTitle(o){
  const {plan,params:d}=o;
  if(d?.mode==="join")return " · "+d.paths.length+" 段";
  const model=d?.mode?.endsWith("video")?" · "+videoModelFor(d.videoModel).short:"";
  if(!plan){
    return d?.mode?.endsWith("img")?(isSceneViews(d)?" · 场景四视图":d.sheetActive?" · 四视角设定图":"")+" · "+imageModelFor(d.imageModel).short:model;
  }
  if(plan.taskId)return model+" · 共 "+plan.parts.length+" 段";
  if(plan.videos.length===plan.parts.length)return model+" · 合并视频";
  return model+" · 第 "+(plan.videos.length+1)+"/"+plan.parts.length+" 段";
}

// Freeze each prompt and its inputs at submission. Editing a flow while a
// long video runs must never change references halfway through the shot.
export function prepareJob(d,source){
  const sheet=sheetLayout(d);
  const [width,height]=isSceneViews(d)?[1536,864]:sheet?[sheet.width,sheet.height]:d.size.split("×").map(Number);
  const params={...d,quality:d.quality==="fast"?"fast":"max"};
  if(d.mode.endsWith("img")){
    params.imageModel=imageModelFor(d.imageModel).id;
    delete params.videoModel;
    delete params.bf16Steps;
    delete params.detail;
  }else{
    params.videoModel=videoModelFor(d.videoModel).id;
    if(videoModelFor(params.videoModel).engine==="tela")delete params.tuneReference;
    if(videoModelFor(params.videoModel).ref2va){
      params.quality="max";
      params.bf16Steps=String(originalSteps(d.bf16Steps));
    }else delete params.bf16Steps;
    params.detail=["light","off"].includes(d.detail)?d.detail:"clear";
    params.frameTiming="native";
    delete params.imageModel;
  }
  if(source?.kind==="image"&&!d.mode.startsWith("txt")){
    params.images=[source.path+(source.type==="output"?" [output]":"")];
  }
  if(sheet)params.sheetActive=true;
  else delete params.sheetActive;
  const job={params,width,height};
  if(d.mode.endsWith("video")){
    const {fps,frames,seconds,parts}=timing(d);
    Object.assign(params,{fps:String(fps),frames:String(frames),seconds:String(seconds)});
    if(parts.length>1)job.plan={parts,videos:[],tail:null,taskId:crypto.randomUUID(),completed:0};
  }
  return job;
}

const savedPath=x=>[x.subfolder,x.filename].filter(Boolean).join("/")+" [output]";
// Image shots always replace their first picture with the previous tail.
// Other reference shots keep every picture slot and use a separate loader.
const separateGuide=d=>d.mode!=="img2video"&&usesH3References(d);
// Silent comparisons keep the conditioning and skip sound decoding and mixing.
function finishShot(options,d,offset=0,seconds){
  const graph=buildPrompt(options);
  if(d.videoTrack!=="silent"||!graph[42])return mixBgm(graph,d.bgm,offset,seconds);
  delete graph[42].inputs.audio;
  for(const id of [34,40,41,43])delete graph[id];
  return graph;
}
export function graphFor({params:d,width,height,plan}){
  const options={...d,quality:d.quality||(plan?"fast":"max"),width,height,denoise:Number(d.strength??65)/100};
  if(!plan&&isSceneViews(d))return sceneViewsGraph(options);
  // Previously submitted BF16 jobs always used 20 steps. Keep that on resume.
  if(videoModelFor(d.videoModel).ref2va&&d.bf16Steps==null)options.bf16Steps=20;
  if(!plan&&d.sheetActive&&d.mode.endsWith("img"))return sheetGraph(options,{width,height,upscale:width===7680});
  if(!plan)return finishShot(options,d);
  const index=plan.videos.length;
  if(index===plan.parts.length)return buildJoin(plan.videos.map(savedPath),d.mode);
  options.frames=plan.parts[index];
  options.seconds=options.frames/Number(d.fps);
  options.seed=Number(d.seed)+index;
  if(videoModelFor(d.videoModel).engine==="tela"){
    // Only the increment can wrap. An invalid user-supplied base still fails.
    if(Number(d.seed)<=0xFFFFFFFF&&options.seed>0xFFFFFFFF)options.seed-=2**32;
  }else if(!Number.isSafeInteger(options.seed))options.seed=index-1;
  const final=index===plan.parts.length-1;
  const previous=index?savedPath(plan.tail):null;
  if(separateGuide(d)){
    if(previous)options.guide=previous;
  }else if(previous||d.mode==="img2video"){
    options.mode="img2video";
    options.images=[previous||d.images[0]];
    options.imageNames=[previous?"上一段尾帧":d.imageNames?.[0]||""];
    if(final&&d.mode==="img2video"&&d.images[1]){
      options.images.push(d.images[1]);
      options.imageNames.push(d.imageNames?.[1]||"");
    }
  }
  const offset=plan.parts.slice(0,index).reduce((sum,n)=>sum+n,0)/Number(d.fps);
  return finishShot(options,d,offset,options.seconds);
}


// One Comfy prompt owns every segment and its final mux. A downstream
// sampler depends on the preceding on-disk checkpoint, even for text shots.
export function taskGraph(job){
  const {plan,params:d}=job;
  if(!plan?.taskId)return graphFor(job);
  const total=plan.parts.length,done=plan.completed||0;
  if(!Number.isInteger(done)||done<0||done>total||total>10)throw new Error("分段进度无效");
  const root="InfiniteStudio/Segments/"+plan.taskId+"/";
  const file=(n,ext)=>root+String(n).padStart(2,"0")+"."+ext+" [output]";
  const id=(i,n)=>String(100*(i+1)+Number(n));
  const shared=new Set(["20","21","22","23","24","25","26","27","28","37","80"]);
  const mux={codec:"auto"},graph={};
  let tail;
  for(let i=0;i<total;i++){
    const checkpoint=id(i,90);
    mux["videos.video"+i]=[checkpoint,0];
    if(i<done){
      graph[checkpoint]={class_type:"LoadVideo",inputs:{file:file(i+1,"mp4")}};
      if(i===done-1){
        graph[91]={class_type:"LoadImage",inputs:{image:file(done,"png")}};
        tail=["91",0];
      }
      continue;
    }
    const part=graphFor({...job,plan:{...plan,videos:Array(i),tail:{filename:"previous.png"}}});
    const previousLoader=separateGuide(d)?"44":"4";
    const remap=key=>shared.has(key)?key:id(i,key);
    for(const [key,n] of Object.entries(part)){
      if(key==="8"||key==="9"||(i&&key===previousLoader))continue;
      const inputs={};
      for(const [k,v] of Object.entries(n.inputs)){
        inputs[k]=!Array.isArray(v)?v:i&&v[0]===previousLoader?tail:[remap(v[0]),v[1]];
      }
      graph[remap(key)]={class_type:n.class_type,inputs};
    }
    graph[checkpoint]={class_type:"InfiniteStudioSegment",inputs:{
      video:[id(i,42),0],tail:[id(i,36),0],task_id:plan.taskId,index:i+1,quality:videoTuning(d,true).crf===null?"fast":"max"
    }};
    tail=[checkpoint,1];
  }
  graph[7]={class_type:"ConcatenateVideo",inputs:mux};
  graph[8]={class_type:"SaveVideo",inputs:{video:["7",0],filename_prefix:"InfiniteStudio/Video/"+d.mode+"_joined",
    format:"mp4","format.codec":"h264","format.codec.encoding":"auto",codec:"auto"}};
  graph[9]={class_type:"SaveImage",inputs:{images:tail,filename_prefix:"InfiniteStudio/Frames/"+d.mode+"_last"}};
  return graph;
}
