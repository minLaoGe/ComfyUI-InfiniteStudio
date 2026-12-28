import {upgradeNotes} from "./note-upgrade.mjs?v=memo2";
import {installMemos,cardOnly} from "./node-memos.mjs?v=memoCopy1";
import {setupMode,drawSource} from "./fast-mode.mjs";
import {createHistory} from "./fast-history.mjs";
import {installResourceNav} from "./resource-nav.mjs?v=tela1";
import {enginePicker,defaultTelaVideo} from "./engine-picker.mjs?v=tela1";
import {telaPreflight,telaErrorMessage} from "./tela-common.mjs?v=tela3";
import {installTagEditor} from "./image-tags.mjs?v=tags2";
import {candidates,submitBatch} from "./batch-queue.mjs?v=tela1";
import { adaptModels } from "./models.mjs";
import {teahouseExample} from "./examples.mjs?v=0.2.0";
import {imageMarkup,setupImagePanel} from "./image-settings.mjs?v=tela1";
import {openCast,castPairs,role} from "./cast.mjs?v=studio18-cast1";
import {boardCleaner} from "./clear-board.mjs?v=2";
import {isJoin,sequence,videoSource,newJoin,selectedClips,joinError,joinJob,renderJoin} from "./join.mjs?v=studio16-edit1";
import {renderSpeech,editSpeech} from "./speech-ui.mjs?v=1";
import {rates,maxSeconds,durationLabel,timing,jobTitle,prepareJob,taskGraph,isSceneViews} from "./timing.mjs?v=tela1";
import {imageModels,imageModelFor,imageDefaultsFor,referenceLimit,videoModels,videoModelFor,originalSteps,videoTuning} from "./recipes.mjs?v=tela1";
import {sheetLayout} from "./sheet.mjs?v=tela1";
import { limits,sourceOK,refName,inputs,pictures,inputGroup,composePrompt,canConnect,connect,newFlow,sharedExample,resolveInputs,arrangeGraph,voiceFor,pruneVoices,setVoiceTarget } from "./flow.mjs?v=tela1";
import {aliasFor,pictureName,oldTags,conflictFor,installMentions,mentionRanges,referenceIssues,redrawMention,redrawPrompt} from "./mentions.mjs?v=tela1";
import {paintText,installEditor} from "./inline.mjs?v=tela1";
import {openSound,prepareSound} from "./sound.mjs?v=studio18-cast1";
import {organizeCanvas} from "./layout.mjs?v=studio5";
import {queuePanel,sortQueue} from "./queue.mjs?v=tela3";

const paths = {
  tag:"M3 4a1 1 0 0 1 1-1h8l9 9-9 9-9-9zM9.2 8a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 1 1 2.4 0",
  bolt:"M14 2L4 14h7l-1 8 10-12h-7l1-8Z",
  logo:"M12 12C9 8 7.5 6.5 5.5 6.5a5.5 5.5 0 0 0 0 11C10 17.5 14 6.5 18.5 6.5a5.5 5.5 0 0 1 0 11c-2 0-3.5-1.5-6.5-5.5Z",
  back:"M20 12H4m7-7-7 7 7 7", folders:"M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
  plus:"M12 5v14M5 12h14",minus:"M5 12h14", close:"m6 6 12 12M18 6 6 18",check:"m4 12 5 5L20 6",
  undo:"M4 4v7h7M4 11c3-7 16-7 16 3 0 4-4 6-7 6",redo:"M20 4v7h-7m7 0C17 4 4 4 4 14c0 4 4 6 7 6",
  pointer:"M4 3 21 11 13 13 10 21Z",hand:"M7 11V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6c0 9-10 10-13 4l-3-5c-1-2 1-3 2-2l2 2Z",
  upload:"M12 16V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4",download:"M12 3v13m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4",
  prefix:"M9 5h12v3M15 5v14m-3 0h6M2 12h8m-3-3 3 3-3 3",
  note:"M4 4h16v11l-5 5H4Zm0 0m11 16v-5h5M8 9h8M8 13h3",
  tidy:"M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z",
  gallery:"M4 3h16q1 0 1 1v13q0 1-1 1H4q-1 0-1-1V4q0-1 1-1ZM4 15l5-5 4 4 3-3 5 5M6 21h12M15 7h.3",
  fit:"M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5", down:"m6 9 6 6 6-6",go:"M12 20V4m-7 7 7-7 7 7",
  refresh:"M4 10a8 8 0 0 1 14-3l2 3m0-6v6h-6M20 14a8 8 0 0 1-14 3l-2-3m0 6v-6h6",
  play:"M6 4v16l14-8Z",movie:"M3 5h13v14H3Zm13 5 5-3v10l-5-3",pic:"M3 4h18v16H3Zm0 13 6-6 4 4 3-3 5 5M15 8h.2",
  trash:"M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7",copy:"M8 8h12v13H8ZM4 15V3h11",
  node:"M3 3h6v6H3Zm12 12h6v6h-6ZM9 6h4q5 0 5 5v4",help:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.05",
  pen:"M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1Zm10-10 4 4",crop:"M3 6h15v15M6 3v15h15",
  expand:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",sliders:"M3 7h3m4 0h11M3 17h11m4 0h3M6 5h4v4H6Zm8 10h4v4h-4Z",
  link:"m9 15 6-6m-4-2 2-2a4.3 4.3 0 0 1 6 6l-2 2m-4 4-2 2a4.3 4.3 0 0 1-6-6l2-2",
  mic:"M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8",
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
const btn = (id,sym,tip,label="") => '<button type="button" class="'+(label?"labeled":"icon")+'" data-do="'+id+'" title="'+tip+'" aria-label="'+tip+'">'+(sym?icon(sym):'')+label+'</button>';
const uid = () => crypto.randomUUID();
const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
const videoExt = /\.(mp4|mov|webm|m4v|mkv|avi)$/i;
const mediaExt = /\.(jpe?g|png|webp|bmp|gif|avif|mp4|mov|webm|m4v|mkv|avi)$/i;
const audioFile=f=>f.type?.startsWith("audio/")||/\.(wav|mp3|m4a|ogg|flac|aac|opus)$/i.test(f.name);
const isVoice=a=>a?.kind==="voice";
const isReel=a=>a?.continuousReel===true&&a.kind==="video"&&typeof a.path==="string"&&videoExt.test(a.path);
const fresh = title => ({id:uid(),title,items:[],view:{x:0,y:0,z:1},draft:{}});
const modes = {txt2img:"文生图",img2img:"图生图",txt2video:"文生视频",img2video:"图生视频",ref2video:"参考图生视频",join:"视频合一"};
const url = a => {
  const i = a.path.lastIndexOf("/");
  const query=new URLSearchParams({type:a.type,subfolder:a.path.slice(0,i < 0 ? 0 : i),filename:a.path.slice(i+1)});
  // A reel is replaced in place. A fresh URL belongs to a single playback session.
  if(isReel(a))query.set("v",uid());
  return "/api/view?"+query;
};
async function reelStatus(o,signal){
  const status=url({...o,path:o.path.replace(videoExt,".json")});
  const options={cache:"no-store",signal};
  try{
    const r=await fetch(status,options);
    if(r.ok){
      const data=await r.json();
      const seconds=Number(data.seconds??data.frames/60);
      if(data.signature&&seconds>0&&Number.isFinite(seconds))
        return {version:String(data.signature),seconds,last:String(data.last||"")};
    }
  }catch(e){if(signal.aborted)throw e}
  const r=await fetch(url(o),{...options,method:"HEAD"});
  const version=r.headers.get("ETag")||r.headers.get("Last-Modified");
  if(!r.ok||!version)throw Error("暂时无法读取合并进度");
  return {version:version+"/"+r.headers.get("Content-Length")};
}
const nameOf = a => a.path.split("/").pop();
const bounds = list => {
  const x=Math.min(...list.map(o=>o.x)),y=Math.min(...list.map(o=>o.y));
  return {x,y,w:Math.max(...list.map(o=>o.x+o.w))-x,h:Math.max(...list.map(o=>o.y+o.h))-y};
};
const overlaps = (a,b,gap=0) => a.x < b.x+b.w+gap && a.x+a.w+gap > b.x && a.y < b.y+b.h+gap && a.y+a.h+gap > b.y;
const filePath = "/userdata/InfiniteStudio%2Fboards.json";

export async function createStudio(app,api) {
  const host=document.createElement("div");
  host.id="infinite-studio";
  document.body.append(host);
  const root=host.attachShadow({mode:"open"});
  const $=selector=>root.querySelector(selector);
  const all=selector=>[...root.querySelectorAll(selector)];
  const action=id=>$('[data-do="'+id+'"]');
  const css=document.createElement("link");
  css.rel="stylesheet";
  css.href=new URL("./studio.css?v=tela1",import.meta.url).href;
  const loaded=new Promise((ok,fail)=>{css.onload=ok;css.onerror=()=>fail(new Error("无法加载画布样式"))});
  root.append(css);
  const panel=document.createElement("dialog");
  panel.setAttribute("aria-label","无限画布");
  panel.innerHTML=
  '<header><div class="logo">'+icon('logo')+'</div><strong>无限画布</strong><i></i>'+
  btn("boards","","切换或新建画布",'<span id="title"></span>'+icon("down"))+
  btn("rename","pen","重命名画布")+'<small id="saved"></small><span class="fill"></span>'+
  btn("reel","play","连续播放已合并的完整视频","连续播放")+
  btn("undo","undo","撤销 Ctrl Z")+btn("redo","redo","重做 Ctrl Y")+'<i></i>'+
  btn("cast","mic","按同名角色图在当前画布复用声音","角色音色库")+btn("newTts","mic","新建语音生成节点","声音生成")+btn("organize","tidy","一键整理整个画布 Shift + F","整理画布")+'<div class="batchActions" role="group" aria-label="当前画布批量入队">'+
  btn("batchImages","pic","一键图片生成",'<span>一键</span>图片生成<b></b>')+
  btn("batchVideos","movie","一键视频生成",'<span>一键</span>视频生成<b></b>')+
  btn("batchMissing","bolt","仅生成未出片",'<span>仅生成</span>未出片<b></b>')+'</div>'+
  btn("queue","movie","查看生成队列，调整优先级",'队列 <span id="queueCount">0</span>')+
  btn("shared","node","用四个图位和七条线新建画布","四图双镜头")+btn("assets","gallery","素材库","素材库")+btn("exit","node","返回工作流","返回工作流")+'</header>'+
  '<div class="pop" id="queuePanel" hidden><div class="row"><strong>生成队列</strong><span class="fill"></span>'+btn("reloadQueue","refresh","刷新队列")+btn("queueClose","close","关闭队列")+'</div><small id="queueNote"></small><div id="queueRows"></div></div>'+
  '<div id="mentionMenu" role="listbox" aria-label="人物与参考图" class="pop" hidden></div>'+
  '<div id="assetMenu" class="pop" hidden>'+btn("assetRename","pen","重命名素材 F2","重命名")+btn("assetTags","tag","编辑图片标签","编辑标签")+btn("assetPreview","expand","放大预览","预览")+'</div>'+
  '<div id="boards" class="pop" hidden></div>'+
  '<main tabindex="-1"><div id="world"><svg id="wires"></svg><svg id="rubberWire"></svg></div><div id="rubber" hidden></div>'+
  '<div id="blank"><div class="drop">'+icon("upload")+'</div><h2>拖入图片、视频或录音</h2><p>也可以粘贴图片，或在下方输入提示词生成</p>'+
  btn("browse","upload","从电脑导入","导入文件")+btn("library","gallery","打开素材库","最近作品")+'</div></main>'+
  '<div id="tools" class="float">'+btn("addNode","plus","添加节点")+btn("pointer","pointer","选择 / 框选  V")+btn("hand","hand","平移  H 或按住空格")+'<hr>'+
  btn("upload","upload","导入图片、视频或录音")+btn("addVoice","mic","录音素材 · 录制或导入人声")+btn("prefix","prefix","前缀提示词 · 连到指定生成节点")+btn("note","note","画布备注 · 查看未绑定的便签")+btn("pen","pen","画笔  B")+btn("crop","crop","框选画面生成新图片  C")+'<hr>'+
  btn("tidy","tidy","自动排列所选或全部")+btn("link","link","切换生成关系线")+'</div>'+
  '<div id="addMenu" class="pop" hidden><strong>添加节点</strong>'+
  Object.entries(modes).map(([k,v])=>'<button data-kind="'+k+'">'+icon(k==="join"||k.endsWith("video")?"movie":"pic")+v+'</button>').join("")+
  '<hr>'+btn("newTts","mic","本机 Qwen3-TTS","声音生成")+btn("addVoice","mic","新建录音素材","录音素材")+btn("cast","mic","角色音色库","角色音色库")+btn("prefix","prefix","新建前缀提示词","前缀提示词")+btn("nodeMemo","note","查看或编辑选中节点的备注  N","节点备注")+btn("upload","upload","选择本地文件","本地素材")+'</div>'+
  '<div id="brush" class="float" hidden><input id="color" type="color" value="#ffd25d" title="笔触颜色"><input id="line" type="range" min="1" max="45" value="5" title="笔触大小"></div>'+
  '<div id="zoom" class="float">'+btn("minus","minus","缩小")+btn("actual","","原始比例","100%")+btn("plus","plus","放大")+'<i></i>'+btn("fit","fit","适应画布  F")+btn("map","tidy","迷你地图")+btn("fastMode","bolt","高性能模式","<span>高性能</span>")+'</div>'+
  '<canvas id="map" class="float" width="400" height="250" aria-label="迷你地图，点击定位" hidden></canvas>'+
  '<div id="dock"><div id="context" class="float" hidden></div>'+
  '<div id="composer" class="float"><div id="resizePrompt" title="上下拖动，调整提示词框高度"></div><div id="refList" hidden></div><div class="composeTop"><span id="model">生图模型</span>'+
  '<select id="engine" aria-label="推理引擎" title="推理引擎"><option value="native">ComfyUI 原生</option><option value="tela">Tela · NVFP4</option></select>'+
  '<select id="imageModel" aria-label="选择生图模型">'+
  imageModels.map(m=>'<option value="'+m.id+'">'+m.label+'</option>').join("")+'</select>'+
  '<select id="videoModel" aria-label="选择 MiniMax H3 视频模型" hidden>'+
  videoModels.map(m=>'<option value="'+m.id+'">'+m.label+'</option>').join("")+'</select><small id="jobs"></small><span class="fill"></span>'+
  btn("mention","","插入人物或场景参考","@ 参考图")+btn("audioPanel","","录入角色音色或添加背景音乐","音色 / BGM")+btn("expandPrompt","expand","展开提示词框","展开")+btn("options","sliders","生成设置")+'</div>'+
  '<div id="prompt" role="textbox" contenteditable="true" tabindex="0" spellcheck="false" aria-multiline="true" aria-label="提示词" aria-autocomplete="list" aria-controls="mentionMenu"></div>'+
  '<small id="refHint" role="status" aria-live="polite" hidden></small>'+
  '<div class="row"><select id="mode" aria-label="生成方式">'+Object.entries(modes).filter(([k])=>k!=="join").map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("")+'</select>'+
  '<select id="size" aria-label="画面尺寸">'+["832×480","480×832","768×768","1024×576","576×1024","1152×640","640×1152","1280×720","720×1280","1344×768","768×1344","1024×1024","2048×1152","1152×2048"].map(x=>'<option>'+x+'</option>').join("")+'</select>'+
  '<select id="sheetMode" aria-label="画面布局" title="自动识别特写与正侧背三视图，也可手动指定"><option value="auto">自动布局</option><option value="on">角色四视角</option><option value="scene">场景四视图</option><option value="off">普通单图</option></select>'+
  '<select id="sheetSize" aria-label="设定图尺寸" title="提示词写了 8K 时，自动尺寸会放大两倍" hidden><option value="auto">自动尺寸</option><option value="native">3840×1600</option><option value="8k">8K 放大</option></select>'+
  '<select id="sheetSource" aria-label="底图构图" title="请选择底图里的人物构图，推荐单人居中、面向镜头" hidden><option value="face">底图为正面头像</option><option value="body">底图为正面全身</option></select>'+
  '<div id="timing" hidden><label id="secondsBox" title="输入总秒数，支持小数。超过 15 秒自动分段"><input type="number" id="seconds" min="1" max="'+maxSeconds+'" step="any" required aria-label="视频总时长（秒）">秒</label>'+
  '<select id="fps" aria-label="帧率" title="每秒帧数">'+rates.map(f=>'<option value="'+f+'">'+f+' fps</option>').join("")+'</select></div>'+
  '<label id="mix" hidden>重绘 <input id="strength" type="range" value="65" min="1" max="100"><span>65%</span></label><span class="fill"></span>'+
  btn("generate","go","生成  Ctrl Enter","生成")+'</div><small id="sheetNote" role="status" hidden></small><small id="timingNote" role="status" hidden></small></div>'+
  '<div id="settings" class="pop" hidden>'+imageMarkup(icon('close'))+
  '<div id="tuningHead" class="row" hidden><strong>视频画质</strong><span class="fill"></span><button type="button" id="applyHD" title="恢复高画质、清晰锐化和 CRF 10，保留时长、帧率与音轨">套用高清</button><button id="closeTuning" type="button" title="收起画质设置" aria-label="收起画质设置">'+icon("close")+'</button></div>'+
  '<label id="qualityBox">基础预设<select id="quality"><option value="max">最高画质 · 8 步全稠密</option><option value="fast">快速 · 4 步稀疏</option></select></label>'+
  '<label id="bf16Box" hidden>BF16 采样<select id="bf16Steps"><option value="10">预览 · 10 步</option><option value="14" selected>均衡 · 14 步</option><option value="20">完整 · 20 步</option></select></label>'+
  '<label id="stepsBox" hidden>采样步数<select id="tuneSteps"><option value="">跟随预设</option>'+[4,6,8,25,28,32].map(n=>'<option value="'+n+'">'+n+' 步</option>').join("")+'</select></label>'+
  '<label id="attentionBox" hidden>注意力<select id="tuneAttention"><option value="">跟随预设</option><option value="dense">全稠密</option><option value="sparse">稀疏 SLA</option></select></label>'+
  '<label id="protectBox" hidden>参考图保护<select id="tuneReference"><option value="">跟随预设</option><option value="Off">关闭</option><option value="Light">轻度</option><option value="Heavy Enforcement">强化</option></select><small id="denseHint" hidden>全稠密已保留全部参考信息</small></label>'+
  '<label id="crfBox" hidden title="数值越低，压缩越少，文件越大">H.264 编码<select id="tuneCrf"><option value="">跟随预设</option><option value="auto">自动编码</option>'+
  Array.from({length:52},(_,n)=>'<option value="'+n+'">CRF '+n+'</option>').join("")+'</select><small id="segmentHint" hidden>分段仅支持自动或 CRF 10</small></label>'+
  '<label id="trackBox" hidden>成片音轨<select id="videoTrack"><option value="normal">保留原声及混音</option><option value="silent">静音 · 仅输出画面</option></select></label>'+
  '<label id="detailBox" hidden>视频细节<select id="detail"><option value="clear">清晰 · 自适应锐化</option><option value="light">轻柔 · 适合人像</option><option value="off">关闭 · 保留原画</option></select></label>'+
  '<label id="sharpenBox" hidden><span>锐化强度 <output for="tuneSharpen"></output></span><input type="range" id="tuneSharpen" min="0" max="3" step="0.01" aria-label="锐化强度"></label>'+
  '<label>种子<input id="seed" type="number" min="0" step="1" placeholder="随机生成"></label><label id="audio">声音描述<input type="text" id="sound" placeholder="风声、脚步声、远处的海浪…"></label><small id="details"></small></div></div>'+
  '<aside class="float" hidden><div class="row"><strong>素材库</strong><span class="fill"></span>'+btn("refresh","refresh","刷新素材")+btn("hide","close","收起素材库")+'</div>'+
  '<div id="tabs">'+btn("output","","生成记录","生成记录")+btn("input","","输入文件","输入文件")+'</div>'+
  '<input type="search" id="search" placeholder="搜索素材名、文件名或目录" aria-label="搜索素材"><div id="grid"></div><small>点击添加 · 拖到画布指定位置</small></aside>'+
  '<div id="help" class="float">'+btn("help","help","操作说明")+'</div>'+
  '<input type="file" id="files" multiple accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp,video/mp4,video/webm,video/quicktime,audio/*,.m4a,.flac" hidden>'+
  '<div id="notice" role="status" hidden></div><div id="shade" hidden><section class="pop"></section></div>';
  root.append(panel);
  action("reel").hidden=true;
  action("reel").classList.add("active");
  await loaded;

  let state,board,tool="pointer",space=false,drag=null,tab="output",library=[],lastLoad=0;
  let selected=new Set(),undo=[],redo=[],saveTimer,noticeTimer,writing=false,dirty=false,polling=false;
  const main=$("main"),world=$("#world"),aside=$("aside"),prompt=$("#prompt"),mode=$("#mode");
  const chosen=()=>board.items.filter(o=>cardOnly(o)&&selected.has(o.id));
  const current=()=>selected.size===1 ? chosen()[0] : null;
  const isImage=o=>o?.kind==="image";
  const notice=$("#notice");
  const hideNotice=()=>{notice.hidden=true};
  notice.onmouseenter=notice.onpointerdown=()=>clearTimeout(noticeTimer);
  notice.onmouseleave=()=>{clearTimeout(noticeTimer);noticeTimer=setTimeout(hideNotice,3000)};
  const notify=(text,ms=3600)=>{
    const content=document.createElement("span");content.textContent=text;
    notice.replaceChildren(content,copyButton(()=>text,"复制消息"));notice.hidden=false;
    clearTimeout(noticeTimer);noticeTimer=setTimeout(hideNotice,ms);
  };
  function copyButton(readText,title="复制文字",label=""){
    const button=document.createElement("button");
    button.type="button";button.dataset.copyText="";button.className="copyText";
    button.title=title;button.setAttribute("aria-label",title);
    const render=done=>{
      button.innerHTML=icon(done?"check":"copy");
      if(label)button.append(done?"已复制":label);
    };
    render(false);
    button.onpointerdown=e=>e.preventDefault();
    button.onclick=async e=>{
      e.stopPropagation();
      const text=String(readText()??"");
      if(!text)return notify("没有可复制的文字");
      try{await window.navigator.clipboard.writeText(text)}
      catch{
        const previous=root.activeElement,field=document.createElement("textarea");
        field.readOnly=true;field.value=text;field.setAttribute("aria-label","待复制的内容");
        field.className="copyFallback";panel.append(field);field.focus();field.select();
        let copied=false;
        try{copied=document.execCommand("copy")}catch{}
        if(!copied){
          field.classList.add("manualCopy");field.onblur=()=>field.remove();
          notify("浏览器未允许自动复制。请按 Ctrl + C，点击其他位置关闭",5500);
          return;
        }
        field.remove();previous?.focus({preventScroll:true});
      }
      render(true);setTimeout(()=>render(false),1400);
    };
    return button;
  }
  function dialogText(container){
    // Read live values. Hidden fields, file paths and inactive options stay out of the clipboard.
    const lines=[];
    for(const el of container.querySelectorAll("strong,b,p,small,dt,dd,label,input,textarea,select")){
      if(el.closest("[hidden],button")||el.matches('input[type="file"],input[type="range"],input[type="hidden"]'))continue;
      let s;
      if(el.matches("textarea,input"))s=el.type==="checkbox"?(el.checked?"已启用":"已停用"):el.value;
      else if(el.matches("select"))s=el.selectedOptions[0]?.textContent;
      else if(el.matches("label"))s=[...el.childNodes].filter(n=>n.nodeType===3||n.nodeName==="SPAN").map(n=>n.textContent).join(" ");
      else s=el.textContent;
      if(s?.trim())lines.push(s);
    }
    return lines.join("\n");
  }
  action("expandPrompt").before(copyButton(()=>editorPrompt(),"复制完整提示词"));
  $("#settings").append(copyButton(()=>dialogText($("#settings")),"复制设置","复制设置"));
  const fail=e=>{console.error(e);notify(e.message || String(e),7000)};
  const run=fn=>(...args)=>Promise.resolve().then(()=>fn(...args)).catch(fail);
  for(const button of all('[data-do="newTts"]'))button.hidden=true;
  api.fetchApi("/object_info/InfiniteStudioQwenSpeech").then(r=>r.ok?r.json():{}).then(nodes=>{
    if(nodes.InfiniteStudioQwenSpeech)for(const button of all('[data-do="newTts"]'))button.hidden=false;
  }).catch(()=>{});
  const request=async(route,opts={})=>{
    const r=await api.fetchApi(route,{cache:"no-store",...opts});
    if(!r.ok) {
      const text=await r.text();
      let reason=text;
      try {
        const data=JSON.parse(text);
        reason=Object.values(data.node_errors||{}).flatMap(n=>n.errors.map(e=>e.details || e.message)).join(" ")||data.error?.message||data.error||text;
      } catch {}
      throw Object.assign(new Error(String(reason||r.statusText)),{status:r.status});
    }
    if(route==="/interrupt")return; // ComfyUI returns an empty HTTP 200.
    return r.json();
  };
  const read=async()=>{
    const r=await api.fetchApi(filePath,{cache:"no-store"});
    if(r.status===404)return null;
    if(!r.ok)throw new Error("无法读取本地画布，已暂停保存");
    const saved=await r.json();
    if(saved.version!==1 || !saved.boards?.length)throw new Error("画布文件格式不兼容");
    return saved;
  };
  const speed=setupMode(root,notify),changes=createHistory();
  const saved=$("#saved");
  const backupKey="InfiniteStudio.draft."+location.port;
  let conflict=false,backupTimer=0,backupDeadline=0;
  function storeDraft(){
    clearTimeout(backupTimer);backupTimer=0;backupDeadline=0;
    try{localStorage.setItem(backupKey,JSON.stringify(state))}
    catch{saved.textContent="草稿空间不足"}
  }
  async function flush(){
    if(backupTimer)storeDraft();
    if(!dirty || writing || conflict || cleaner.clearing)return;
    writing=true;
    dirty=false;
    const prev=state.revision;
    const revision=uid(),payload=JSON.stringify({...state,revision});
    try{
      const disk=await read();
      if((disk?.revision||null)!==prev){
        conflict=true;
        saved.textContent="有其他页面改动";
        notify("磁盘画布已在其他标签页更新。当前草稿保存在本浏览器，请先备份。",10000);
        return;
      }
      await request(filePath+(prev?"":"?overwrite=false"),{method:"POST",body:payload,keepalive:payload.length<25000});
      state.revision=revision;
      if(!dirty){localStorage.removeItem(backupKey);saved.textContent="已保存"}
      else storeDraft();
    } catch(e){
      saved.textContent="保存失败";
      notify("未能写入 ComfyUI，已保留浏览器草稿。"+e.message,7500);
      dirty=true;
      return;
    } finally {writing=false}
    if(dirty){clearTimeout(saveTimer);saveTimer=setTimeout(flush,450)}
  }
  function save(burst=false){
    dirty=true;
    if(!conflict)saved.textContent="保存中…";
    clearTimeout(saveTimer);
    saveTimer=setTimeout(flush,450);
    // Combine high-rate viewport and typing changes. Other edits, including
    // job IDs, keep their immediate local recovery point. flush() also drains it.
    if(speed.active&&burst===true){
      const now=performance.now();
      if(!backupDeadline)backupDeadline=now+1200;
      clearTimeout(backupTimer);backupTimer=setTimeout(storeDraft,Math.min(180,Math.max(0,backupDeadline-now)));
    }else storeDraft();
  }
  const remember=()=>{
    undo.push(speed.active?changes.snapshot(board.items,undo.at(-1)):JSON.stringify(board.items));
    if(undo.length>70)undo.shift();
    redo=[];
  };
  function history(from,to){
    if(!from.length)return;
    to.push(speed.active?changes.snapshot(board.items,to.at(-1)??from.at(-1)):JSON.stringify(board.items));
    board.items=changes.restore(from.pop());selected.clear();sync();save();if(pending().length)poll();
  }
  const memos=installMemos({root,world,main,board:()=>board,save,remember,icon,action,notify,copyButton});
  const center=()=>({x:(main.clientWidth+60)/2,y:(main.clientHeight-160)/2});
  const local=e=>({x:e.clientX-main.getBoundingClientRect().left,y:e.clientY-main.getBoundingClientRect().top});
  function point(p){
    const v=board.view,c=center();
    return {x:v.x+(p.x-c.x)/v.z,y:v.y+(p.y-c.y)/v.z};
  }
  let viewFrame=0;
  function moveView(){
    if(!speed.active)return view();
    if(!viewFrame)viewFrame=requestAnimationFrame(view);
  }
  function view(){
    if(viewFrame){cancelAnimationFrame(viewFrame);viewFrame=0}
    speed.refresh();
    if(!board)return;
    const v=board.view,c=center(),x=c.x-v.x*v.z,y=c.y-v.y*v.z;
    memos.schedule();
    world.style.transform="translate("+x+"px,"+y+"px) scale("+v.z+")";
    let step=22*v.z;
    while(step<14)step*=2;
    while(step>32)step/=2;
    main.style.backgroundSize=step+"px "+step+"px";
    main.style.backgroundPosition=x+"px "+y+"px";
    main.style.setProperty("--inv",1/v.z);
    action("actual").textContent=+(v.z*100).toFixed(v.z<0.1?1:0)+"%";
    drawMap();
  }
  let mapFrame;
  function drawMap(){
    const mini=$("#map");
    if(mini.hidden||!board||!panel.open)return;
    const ctx=mini.getContext("2d");
    ctx.clearRect(0,0,400,250);
    const v=board.view;
    const viewport={...point({x:0,y:0}),w:main.clientWidth/v.z,h:main.clientHeight/v.z};
    const shown=board.items.filter(cardOnly),area=bounds([...shown,viewport]);
    const z=Math.min(380/area.w,230/area.h);
    const x=200-(area.x+area.w/2)*z,y=125-(area.y+area.h/2)*z;
    mapFrame={x,y,z};
    ctx.fillStyle="#88ebce11";ctx.strokeStyle="#a2e9d9";ctx.lineWidth=2;
    ctx.fillRect(x+viewport.x*z,y+viewport.y*z,viewport.w*z,viewport.h*z);
    ctx.strokeRect(x+viewport.x*z,y+viewport.y*z,viewport.w*z,viewport.h*z);
    for(const o of shown){
      ctx.fillStyle=selected.has(o.id)?"#ffffff":isVoice(o)?"#be9cf9":o.kind==="prefix"?"#8ebfff":o.tone==="amber"?"#eac06c":o.kind==="flow"?"#76d7bc":"#76878f";
      ctx.fillRect(x+o.x*z,y+o.y*z,Math.max(3,o.w*z),Math.max(3,o.h*z));
    }
  }
  $("#map").onclick=e=>{
    if(!mapFrame)return;
    const {x,y,z}=mapFrame,r=$("#map").getBoundingClientRect();
    Object.assign(board.view,{x:((e.clientX-r.left)*400/r.width-x)/z,y:((e.clientY-r.top)*250/r.height-y)/z,autoFit:false});
    view();save();
  };
  function zoom(z,p=center()){
    const a=point(p),v=board.view;
    v.autoFit=false;
    v.z=clamp(z,.0125,12);
    const b=point(p);
    v.x+=a.x-b.x;v.y+=a.y-b.y;moveView();save(true);
  }
  function fit(list=board.items){
    const autoFit=list===board.items;list=list.filter(cardOnly);
    if(!main.clientWidth||!main.clientHeight)return;
    if(!list.length)board.view={x:0,y:0,z:1,autoFit:true};
    else{
      const a=bounds(list);
      const padding=(main.clientHeight<680?265:310)+(focusFlow()?62:0);
      board.view={x:a.x+a.w/2,y:a.y+a.h/2,z:clamp(Math.min(Math.max(100,main.clientWidth-156)/a.w,Math.max(90,main.clientHeight-padding)/a.h),.0125,1.45),autoFit};
    }
    view();
  }
  function arrange(list){
    if(arrangeGraph(list))return;
    let columns=Math.ceil(Math.sqrt(list.length*0.9)),rowH=0,x=0,y=0;
    for(const [i,o] of list.entries()){
      if(i && i%columns===0){x=0;y+=rowH+62;rowH=0}
      o.x=x;o.y=y;x+=o.w+36;rowH=Math.max(rowH,o.h);
    }
  }
  function mediaItem(a){
    if(isVoice(a))return voiceItem(a);
    const ratio=(a.width||16)/(a.height||9),w=Math.min(416,408*ratio);
    return {...a,id:uid(),kind:videoExt.test(a.path)?"video":"image",w,h:w/ratio,x:0,y:0};
  }
  function place(o,at,avoid=true){
    o.x=at.x-o.w/2;o.y=at.y-o.h/2;
    if(avoid){
      const startX=o.x,startY=o.y;
      for(let n=0;board.items.some(b=>cardOnly(b)&&overlaps(o,b,28));n++){
        if(n>300){o.x=bounds(board.items.filter(cardOnly)).x-o.w-52;break}
        const angle=n*Math.PI*.76,r=Math.sqrt(n+1)*110;
        o.x=startX+Math.cos(angle)*r;o.y=startY+Math.sin(angle)*r;
      }
    }
    board.items.push(o);
  }
  function add(o,at){
    remember();board.view.autoFit=false;place(o,at||point(center()),!at);selectTool("pointer");selected=new Set([o.id]);
    if(!at){
      const v=board.view;
      v.x=o.x+o.w/2;v.y=o.y+o.h/2;
      if(v.z>1.5)v.z=1;
    }
    sync();save();
  }

  function selectTool(t){
    tool=t;
    for(const k of ["pointer","hand","pen","crop"])action(k).classList.toggle("active",k===t);
    $("#brush").hidden=t!=="pen";
    main.dataset.tool=t;
    if(t==="crop")notify("框选一块区域，生成可继续编辑的合成图");
  }
  const dock=$("#dock"),expandButton=action("expandPrompt"),grip=$("#resizePrompt");
  expandButton.setAttribute("aria-expanded","false");
  expandButton.setAttribute("aria-controls","prompt");
  function expandPrompt(on,focus=true){
    dock.classList.toggle("wide",on);
    dock.style.removeProperty("--editorHeight");
    expandButton.setAttribute("aria-expanded",String(on));
    expandButton.title=on?"收起提示词框  Esc":"展开提示词框";
    expandButton.setAttribute("aria-label",expandButton.title);
    expandButton.innerHTML=(on?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/></svg>收起':icon("expand")+"展开");
    if(focus)prompt.focus({preventScroll:true});
  }
  let sizing;
  grip.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();
    sizing={id:e.pointerId,y:e.clientY,h:prompt.getBoundingClientRect().height};
    grip.setPointerCapture(e.pointerId);
  };
  grip.onpointermove=e=>{
    if(sizing?.id!==e.pointerId)return;
    const height=clamp(sizing.h+sizing.y-e.clientY,52,Math.max(52,innerHeight-260));
    if(!dock.classList.contains("wide")&&height>100)expandPrompt(true,false);
    dock.style.setProperty("--editorHeight",height+"px");
  };
  grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=()=>{sizing=null};
  const fpsInput=$("#fps"),secondInput=$("#seconds");
  let currentTiming=timing(),bindings=[],music=null,reusedPrefix="";
  const supportsRefs=m=>m==="ref2video"||m==="img2img";
  function editorRefs(){
    if(!supportsRefs(mode.value))return [];
    const f=focusFlow();
    if(f)return pictures(f,board.items);
    return mode.value==="img2img"&&isImage(current())?[current()]:[];
  }
  installEditor(prompt,()=>({refs:voiceRefs(focusFlow(),editorRefs()),bindings}),o=>makeMedia(o));
  const timeValid=()=>secondInput.validity.valid;
  function setTiming(t,keepSeconds=false){
    currentTiming=t;
    const {fps,frames,seconds}=t;
    fpsInput.value=String(fps);
    if(!keepSeconds)secondInput.value=String(seconds);
    secondInput.title="实际时长 "+durationLabel(frames,fps)+"，按完整帧取整";
  }
  function editorPrompt(){
    const f=focusFlow();
    return f?composePrompt(inputs(f,board.items),prompt.value).prompt:prompt.value;
  }
  function timingNote(video){
    const note=$("#timingNote"),{parts,fps}=currentTiming;
    const valid=timeValid();
    const [w,h]=$("#size").value.split("×").map(Number);
    const ratio=editorPrompt().match(/(?:^|\D)(16\s*[:：]\s*9|9\s*[:：]\s*16|1\s*[:：]\s*1)(?!\d)/);
    const requested=ratio?.[1].replace(/\s/g,"").replace("：",":");
    const shape=w===h?"1:1":w>h?"16:9":"9:16";
    const mismatch=requested&&shape!==requested;
    note.hidden=!video||(valid&&parts.length===1&&!mismatch);
    note.classList.toggle("invalid",!valid||!!mismatch);
    note.textContent=!secondInput.validity.valid?"请输入 1 至 30 秒，支持小数":
      [mismatch?"提示词写了 "+requested+"，当前尺寸为 "+$("#size").value+"。请在尺寸栏确认画幅。":"",
        parts.length>1?"连续生成 "+parts.length+" 段 · "+parts.map(n=>+(n/fps).toFixed(3)).join(" + ")+" 秒 · 自动合并为一条视频":""].filter(Boolean).join("  ");
  }
  function referenceHint(){
    const hint=$("#refHint"),refs=editorRefs();
    const issues=prompt.refresh();
    if(!issues)return; // An IME composition is still in progress.
    const f=focusFlow();
    const prefix=f?composePrompt(inputs(f,board.items),"").promptPrefix:"";
    const prefixIssues=prefix?referenceIssues(prefix,refs,bindings):[];
    const count=issues.length+prefixIssues.length;
    const issue=issues[0]||prefixIssues[0];
    const problem=mode.value==="ref2video"&&conflictFor(prompt.value,refs);
    const tags=mode.value==="ref2video"?oldTags(prompt.value):[];
    hint.hidden=!issue&&!problem&&!tags.length;
    hint.classList.toggle("invalid",!!issue||!!problem);
    prompt.setAttribute("aria-invalid",String(!!issues.length||!!problem));
    if(issue){
      const message=(count>1?count+" 处引用异常 · ":"")+(issues.length?"":"前缀 · ")+issue.message;
      hint.textContent=message;
      if(issues.length){
        const locate=document.createElement("button");
        locate.type="button";locate.textContent="定位";
        locate.onclick=()=>{
          prompt.focus({preventScroll:true});
          prompt.setSelectionRange(issue.start,issue.end,true);
          const tag=prompt.querySelector('[data-start="'+issue.start+'"]');
          tag?.scrollIntoView({block:"nearest",inline:"nearest"});
        };
        hint.append(locate);
      }
    }else{
      hint.textContent=hint.hidden?"":(problem||("含 "+tags.length+" 个旧参考编号"))+" · 点击提示词中的 {{Ref 数字}} 可重新选图";
    }
  }
  const chosenImageModel=()=>imageModelFor($("#imageModel").value);
  const multiImage=()=>referenceLimit({imageModel:$("#imageModel").value,sheetMode:$("#sheetMode").value})>1;
  function updateSheet(){
    const img=mode.value==="img2img";
    const layout=sheetLayout({mode:mode.value,sheetMode:$("#sheetMode").value,sheetSize:$("#sheetSize").value,
      prompt:editorPrompt()});
    $("#sheetMode").hidden=mode.value.endsWith("video");
    const scene=img&&$("#sheetMode").value==="scene";
    $("#size").hidden=!!layout||scene;
    const qwen=["qwen","tela"].includes(chosenImageModel().family);
    $("#mix").hidden=!img||scene||qwen;
    imagePanel.update(focusFlow()?.name,!!layout,editorRefs().length);
    $("#sheetSize").hidden=!layout;
    $("#sheetNote").hidden=!layout&&!scene;
    $("#sheetSource").hidden=!layout||!img||qwen;
    $("#sheetNote").textContent=scene?"场景四视图 · 1536×864 · 左上原图，右上右侧，右下背面，左下左侧":layout?"四视角 · 特写 / 正面 / 侧面 / 背面 · "+layout.width+"×"+layout.height+
      (layout.upscale?"（2 倍放大）":"")+(qwen?" · 侧背和特写参考正面图生成":img?" · 侧背按描述生成，请写清发型和服装":""):"";
  }
  const tuningFields=["tuneSteps","tuneAttention","tuneReference","tuneSharpen","tuneCrf"];
  const tuningValues=()=>Object.fromEntries(["videoModel","bf16Steps","quality","detail",...tuningFields].map(k=>[k,$("#"+k).value]));
  function videoLabel(d=tuningValues()){
    const t=videoTuning(d);
    if(videoModelFor(d.videoModel).engine==="tela")return t.steps+" 步"+(t.dense?"全稠密":" Spark");
    return t.steps+" 步"+(videoModelFor(d.videoModel).ref2va?" BF16":t.dense?"全稠密":"稀疏");
  }
  function tuningInfo(d,segmented){
    const t=videoTuning(d,segmented);
    const model=videoModelFor(d.videoModel);
    if(model.engine==="tela")return model.short+" · "+videoLabel(d)+" · Euler · CFG 4.5"+(t.amount?" · 锐化 "+t.amount.toFixed(2):" · 不锐化")+(t.crf==null?" · 自动编码":" · CRF "+t.crf);
    const ref=d.mode==="ref2video"&&!t.dense?" · 参考保护 "+({Off:"关闭",Light:"轻度","Heavy Enforcement":"强化"}[t.protection]):"";
    return videoLabel(d)+ref+(t.amount?" · 锐化 "+t.amount.toFixed(2):" · 不锐化")+(t.crf==null?" · 自动编码":" · CRF "+t.crf);
  }
  function updateTuning(video,original){
    const box=$("#settings");
    const tela=videoModelFor($("#videoModel").value).engine==="tela";
    box.classList.toggle("videoSettings",video);
    $("#tuningHead").hidden=$("#crfBox").hidden=!video;
    $("#stepsBox").hidden=$("#attentionBox").hidden=!video||original;
    $("#protectBox").hidden=!video||original||tela||mode.value!=="ref2video";
    $("#sharpenBox").hidden=!video||$("#detail").value==="off";
    if(!video)return;
    $("#tuningHead strong").textContent=focusFlow()?.name||"视频画质";
    $("#applyHD").textContent=tela?"恢复 Tela 预设":"套用高清";
    $("#applyHD").title=(tela?"28 步 Spark":original?"20 步":"8 步全稠密")+" · 锐化 0.58 · CRF 10，保留时长、帧率与音轨";
    const d=tuningValues(),segmented=currentTiming.parts.length>1;
    const t=videoTuning(d,segmented),preset=videoTuning({quality:d.quality,videoModel:d.videoModel});
    $("#tuneSteps").options[0].textContent="预设 · "+preset.steps+" 步";
    $("#tuneAttention").options[0].textContent=tela?"预设 · Spark":preset.dense?"预设 · 全稠密":"预设 · 稀疏 SLA";
    $("#tuneReference").options[0].textContent=preset.protection==="Off"?"预设 · 关闭":"预设 · 强化";
    $("#denseHint").hidden=!t.dense;
    $("#tuneReference").hidden=t.dense;
    $("#sharpenBox output").textContent=t.amount.toFixed(2);
    const custom=t.steps!==preset.steps||t.dense!==preset.dense||t.crf!==preset.crf||
      (!t.dense&&d.tuneReference&&t.protection!==preset.protection)||t.amount!==(d.quality==="fast"?0.32:0.58);
    $("#quality").options[0].textContent=custom&&d.quality==="max"?"高画质 · 已微调":"最高画质 · 8 步全稠密";
    $("#quality").options[1].textContent=custom&&d.quality==="fast"?"快速 · 已微调":"快速 · 4 步稀疏";
    const crf=$("#tuneCrf");
    crf.options[0].textContent=preset.crf==null?"预设 · 自动":"预设 · CRF 10";
    if(crf.dataset.segmented!==String(segmented)){
      crf.dataset.segmented=String(segmented);
      for(const opt of crf.options)opt.disabled=segmented&&!!opt.value&&!["auto","10"].includes(opt.value);
    }
    $("#segmentHint").hidden=!segmented;
    $("#segmentHint").textContent=crf.selectedOptions[0]?.disabled?"本次分段使用 CRF 10，保留单镜选项":"分段仅支持自动或 CRF 10";
  }
  function settings(){
    engines.update();
    const video=mode.value.endsWith("video");
    const videoSelect=$("#videoModel"),h3=videoModelFor(videoSelect.value),original=!!h3.ref2va;
    videoSelect.hidden=!video;
    videoSelect.title=h3.checkpoint?h3.label+"\n"+h3.checkpoint:"MiniMax H3 · "+h3.label+(original?" · "+$("#bf16Steps").value+" 步":"")+"\n"+h3.unet+"\n"+h3.encoder;
    $("#model").textContent=video?"MiniMax H3 · "+videoLabel():"生图模型";
    const imageSelect=$("#imageModel"),model=imageModelFor(imageSelect.value);
    imageSelect.hidden=video;
    imageSelect.title=model.label+"\n"+(model.checkpoint||[model.unet,model.encoder,model.vae].join("\n"));
    updateTuning(video,original);
    $("#qualityBox").hidden=!video||original||h3.engine==="tela";
    $("#bf16Box").hidden=!video||!original;
    $("#trackBox").hidden=$("#detailBox").hidden=!video;
    $("#audio").hidden=$("#timing").hidden=action("audioPanel").hidden=!video;
    const pick=action("mention");
    pick.textContent=video||multiImage()?"@ 参考图":"@ 底图";
    pick.title=video?"插入人物或场景参考":multiImage()?"选择参考图，最多 10 张":"为图生图选择一张底图";
    pick.setAttribute("aria-label",pick.title);
    showSoundStatus();
    $("#mix span").textContent=$("#strength").value+"%";
    const {fps,frames}=currentTiming;
    $("#details").textContent=video?durationLabel(frames,fps)+" · "+fps+" fps"+(fps>24?" · 按需补帧":"")+" · "+frames+" 帧 · "+
      tuningInfo({...tuningValues(),mode:mode.value},currentTiming.parts.length>1):model.engine==="tela"?"H3 Image NVFP4 · PDD 6 步 · Euler · CFG 1":model.short+" · "+$("#imageSteps").value+" 步 · "+$("#imageSampler").value+" / "+$("#imageScheduler").value+" · CFG "+$("#imageCfg").value;
    timingNote(video);updateSheet();referenceHint();
    prompt.placeholder=mode.value==="txt2img"?"描述想生成的画面…":video?"输入 @ 选择人物或场景，再描述动作和镜头…":multiImage()?"输入 @ 选择参考图，描述要保留和修改的内容…":"输入 @ 选择底图，描述重绘后的画面…";
  }
  const fields=["mode","imageModel","videoModel","bf16Steps","detail","videoTrack","size","sheetMode","sheetSize","sheetSource","seconds","fps","quality","seed","strength","prompt","sound",...tuningFields];
  const imagePanel=setupImagePanel({$,api,saveDraft,remember,editing:()=>!!focusFlow()});
  const engines=enginePicker($,imagePanel,()=>editorRefs().length);
  function draft(){
    const d=Object.fromEntries(fields.map(k=>[k,$("#"+k).value]));
    for(const k of tuningFields)if(!d.mode.endsWith("video")||!d[k])delete d[k];
    imagePanel.collect(d);
    engines.collect(d);
    if(music)d.bgm={...music};
    // Reused results already contain the prefix in plain text. Keep its boundary
    // for four-view parsing only while the original leading lines are intact.
    if(reusedPrefix&&(d.prompt===reusedPrefix||d.prompt.startsWith(reusedPrefix+"\n")))d.promptPrefix=reusedPrefix;
    else reusedPrefix="";
    const used=mentionRanges(d.prompt,editorRefs(),bindings);
    d.mentions=bindings.filter(b=>used.some(t=>t.name===b.label&&t.id===b.id));
    if(!timeValid())Object.assign(d,{seconds:String(currentTiming.seconds),fps:String(currentTiming.fps)});
    return d;
  }
  function fillDraft(d={}){
    mention.hide();
    bindings=Array.isArray(d.mentions)?d.mentions.map(b=>({...b})):[];
    music=d.bgm?{...d.bgm}:null;
    reusedPrefix=d.promptPrefix||"";
    const defaults={mode:"txt2img",size:d.mode?.endsWith("video")?"1152×640":"832×480",sheetMode:"auto",sheetSize:"auto",sheetSource:"face",seconds:"5",strength:"65",quality:"max"};
    // Imported drafts may have a valid custom size outside the built-in presets.
    const sizes=$("#size");
    sizes.querySelector("[data-custom]")?.remove();
    if(/^\d{2,5}×\d{2,5}$/.test(d.size)&&!Array.from(sizes.options).some(opt=>opt.value===d.size)){
      const option=new Option(d.size,d.size);
      option.dataset.custom="";
      sizes.add(option);
    }
    for(const key of fields)$("#"+key).value=d[key]??defaults[key]??"";
    $("#imageModel").value=imageModelFor(d.imageModel).id;
    imagePanel.fill(d);
    $("#videoModel").value=videoModelFor(d.videoModel).id;
    engines.fill(d);
    $("#bf16Steps").value=String(originalSteps(d.bf16Steps));
    $("#videoTrack").value=d.videoTrack==="silent"?"silent":"normal";
    $("#detail").value=["light","off"].includes(d.detail)?d.detail:"clear";
    $("#tuneSharpen").value=d.tuneSharpen||($("#detail").value==="light"?"0.32":"0.58");
    try{
      const t=timing(d);
      setTiming(t,secondInput.validity.valid&&Math.round(Number(secondInput.value)*t.fps)===t.frames);
    }catch{setTiming(timing({size:d.size}))}
    settings();
  }
  function saveDraft(e){
    const editor=focusFlow();
    const target=e?.target;
    if((target===$("#videoModel")||target===$("#engine"))&&editor){remember();action("undo").disabled=false}
    if(target===$("#engine")||target===mode)engines.select();
    if(target===$("#imageModel")){
      if(editor){remember();action("undo").disabled=false}
      imagePanel.changeModel();
    }
    if(target===$("#strength"))$("#redrawPct").value=target.value;
    if(mode.value!=="img2img"&&$("#sheetMode").value==="scene")$("#sheetMode").value="off";
    if(target===$("#quality")){
      for(const k of ["tuneSteps","tuneAttention","tuneReference","tuneCrf"])$("#"+k).value="";
      $("#detail").value=$("#quality").value==="max"?"clear":"light";
    }
    if(target===$("#quality")||target===$("#detail"))$("#tuneSharpen").value=$("#detail").value==="light"?"0.32":"0.58";
    if(target===mode&&!editor&&!board.draft?.size&&mode.value.endsWith("video"))$("#size").value="1152×640";
    if(target===secondInput||target===fpsInput){
      if(!secondInput.validity.valid){timingNote(true);return}
      setTiming(timing({fps:fpsInput.value,seconds:secondInput.value}),true);
    }
    settings();
    if(editor){
      const prevMode=editor.draft.mode;
      editor.draft=draft();renderFlow(editor,element(editor.id));switchEditor();
      if(prevMode!==editor.draft.mode){inputList(editor,$("#refList"));links()}
    }else board.draft=draft();
    save(e?.type==="input");
  }
  for(const key of fields)$("#"+key).oninput=saveDraft;
  $("#engine").oninput=saveDraft;
  $("#closeTuning").onclick=()=>{$("#settings").hidden=true};
  $("#applyHD").onclick=()=>{
    if(focusFlow())remember();
    $("#quality").value="max";
    if(videoModelFor($("#videoModel").value).ref2va)$("#bf16Steps").value="20";
    saveDraft({target:$("#quality")});
    if(focusFlow())action("undo").disabled=false;
  };
  secondInput.onfocus=()=>secondInput.select();
  function choices(){
    const f=focusFlow(),refs=f?pictures(f,board.items):editorRefs();
    const sources=[...refs,...board.items.filter(o=>isImage(o)&&!refs.includes(o))];
    return sources.filter(o=>isImage(o)&&o.path).map(o=>({o,n:refs.indexOf(o)+1}));
  }
  function pickReference({o},range){
    let f=focusFlow();
    const redraw=mode.value.endsWith("img");
    const target=redraw?"img2img":"ref2video";
    const refs=f?pictures(f,board.items):editorRefs();
    const single=redraw&&!multiImage();
    if(redraw&&!single&&f&&!f.inputs.includes(o.id)&&refs.length>=chosenImageModel().references)
      return notify("当前模型最多支持 10 张参考图，请先断开一张图片");
    if(!redraw&&f&&!f.inputs.includes(o.id)&&refs.length>=limits.ref2video)
      return notify("H3 最多支持 9 张参考图，请先断开一张图片");
    const {start,end}=range,previous=prompt.value,scroll=prompt.scrollTop;
    const changedMode=mode.value!==target;
    let caret,name;
    if(single){
      const edit=redrawMention(previous,refs,bindings,o,range);
      name=edit.label;caret=edit.caret;
      bindings=[{id:o.id,label:name}];
      prompt.setRangeText(edit.text,0,previous.length,"end");
    }else{
      name=aliasFor(o,bindings);
      const token="@"+name+(/\s/.test(previous[end]||"")?"":" ");
      if(!bindings.some(b=>b.id===o.id&&b.label===name))bindings.push({id:o.id,label:name});
      prompt.setRangeText(token,start,end,"end");
      caret=start+token.length;
    }
    if(!redraw&&$("#videoModel").value==="tela-fl2va")$("#videoModel").value="tela-ref2va";
    const d={...draft(),mode:target};
    if(!f){
      const source=current();
      const images=!single&&!changedMode&&isImage(source)&&source.id!==o.id?[source,o]:[o];
      f=newFlow(target);f.draft=d;f.inputs=images.map(item=>item.id);
      const r=bounds(images);f.x=r.x+r.w+230;f.y=r.y+r.h/2-f.h/2;
      while(board.items.some(a=>cardOnly(a)&&overlaps(f,a,34)))f.y+=f.h+74;
      state.links=true;add(f,{x:f.x+f.w/2,y:f.y+f.h/2});fit([...images,f]);
      // The prompt was promoted to a connected node. Keep a usable board draft.
      board.draft={...board.draft,prompt:previous.slice(0,start)+previous.slice(end)};
    }else{
      remember();f.draft=d;
      // Replace the single base in place, preserving other inputs and their order.
      if(single&&refs.length)f.inputs=f.inputs.map(id=>id===refs[0].id?o.id:id);
      else if(!f.inputs.includes(o.id))f.inputs.push(o.id);
      state.links=true;mode.value=target;settings();sync();
    }
    save();prompt.focus({preventScroll:true});
    prompt.setSelectionRange(caret,caret);
    prompt.scrollTop=scroll;
    if(single&&refs.length&&refs[0].id!==o.id)notify("图生图底图已替换为 @"+name);
    else if(changedMode)notify("已切换到"+modes[target]+" · @"+name);
  }
  const mention=installMentions({root,prompt,choices,multiImage,mode:()=>mode.value,select:pickReference,thumbnail:o=>makeMedia(o)});
  const speaker={id:"speaker",kind:"speaker",name:"本镜头说话人"};
  function voiceRefs(f,refs){
    const auto=castPairs(f,board.items);
    return refs.map(a=>({...a,voice:f?voiceFor(f,board.items,a.id)||auto.find(p=>p.actor.id===a.id)?.clip:undefined}));
  }
  function toggleCast(f,name){
    remember();
    const off=new Set(f.castOff);
    if(off.has(name))off.delete(name);else off.add(name);
    f.castOff=[...off];sync();save();
  }
  function voiceClips(f){
    return f?inputs(f,board.items).filter(isVoice):[];
  }
  function assignedClip(f,actor){
    if(!f)return;
    return actor===speaker?voiceClips(f)[0]:voiceFor(f,board.items,actor.id);
  }
  function voiceCount(f){
    if(["txt2video","img2video"].includes(f?.draft.mode))return voiceClips(f).length;
    if(f?.draft.mode!=="ref2video")return 0;
    return pictures(f,board.items).filter(o=>voiceFor(f,board.items,o.id)).length;
  }
  function showSoundStatus(){
    const f=focusFlow(),count=voiceCount(f),button=action("audioPanel");
    const pending=voiceClips(f).length-count,auto=castPairs(f,board.items).length;
    action("cast").classList.toggle("active",board.items.some(o=>o.castRole));
    button.classList.toggle("active",!!count||!!auto||!!music);
    button.textContent=(auto?"音色 "+(count+auto)+" · 全局 "+auto:count?"音色 "+count:"H3 默认音色")+" / "+(music?"BGM ✓":"BGM");
    button.title=auto?"当前镜头自动关联 "+auto+" 个音色，手动指定 "+count+" 个":(pending?"有 "+pending+" 条录音待选角色 · ":"")+(count?"已指定 "+count+" 个音色，其他角色用 H3 默认音色":"未指定录音，使用 MiniMax H3 默认音色")+" · "+(music?.name||"添加背景音乐");
    button.setAttribute("aria-label",button.title);
  }
  function editTts(o){
    const dest=board;
    editSpeech(o,{dialog,popup,btn,dismiss,notify,commit:async(t,n,wav,seconds)=>{
      if(dest!==board||!findItem(o.id))throw Error("画布或声音节点已变化");
      if(!wav){remember();Object.assign(findItem(o.id),{name:n,tts:t});sync();save();return}
      let file=new File([wav],"qwen-"+uid()+".wav",{type:"audio/wav"});
      if(seconds<=12) {
        const prepared=await prepareSound(file,false);
        file=new File([prepared.blob],file.name,{type:"audio/wav"});
      }
      const meta=await upload(file);
      if(dest!==board||!findItem(o.id))throw Error("录音已保存到本机输入目录，当前画布已切换");
      const card=voiceItem({...meta,name:n,seconds});
      card.parent=o.id;card.speechConfig={...t};
      remember();place(card,{x:o.x+o.w+238,y:o.y+o.h/2},true);
      selected=new Set([card.id]);sync();save();
    }});
  }
  function voiceItem(clip){
    return {kind:"voice",type:"input",id:uid(),name:clip.name||nameOf(clip),path:clip.path,
      seconds:Number(clip.seconds||clip.duration)||0,x:0,y:0,w:312,h:102};
  }
  function recoverSamples(b){
    if(b.voiceCardsVersion)return;
    const seen=new Set(b.items.filter(isVoice).map(a=>a.path));
    for(const a of [...b.items]){
      if(!isImage(a)||!a.voice?.path||seen.has(a.voice.path))continue;
      const card=voiceItem(a.voice);
      place(card,{x:a.x+a.w/2,y:a.y+a.h+112});
      seen.add(a.voice.path);
    }
    b.voiceCardsVersion=1;
  }
  function sounds(initial=null,standalone=false){
    const f=focusFlow(),owner=board,modeAtOpen=mode.value;
    const individual=["txt2video","img2video"].includes(modeAtOpen),canVoice=!standalone&&modeAtOpen.endsWith("video");
    const source=modeAtOpen==="img2video"&&isImage(current())?current():null;
    const available=!canVoice?[]:individual?[speaker]:f?pictures(f,board.items).filter(o=>isImage(o)&&o.path):isImage(current())?[current()]:[];
    const clips=board.items.filter(isVoice);
    cleanup=openSound({dialog,popup,dismiss,refs:available,initial,bgm:music,clips,standalone,
      inherited:a=>castPairs(f,board.items).find(p=>p.actor===a)?.clip,assigned:a=>assignedClip(f,a),showMusic:!standalone,canVoice,
      thumbnail:o=>{if(o!==speaker)return makeMedia(o);const tag=document.createElement("b");tag.textContent="♪";return tag},
      refName,url,notify,
      commit:async({actor,clip,volume,alive})=>{
        let value=clip;
        if(clip?.file){
          const {path}=await upload(clip.file);
          value={name:clip.name,seconds:clip.seconds,path,type:"input"};
        }
        if(!alive())return;
        if(owner!==board||focusFlow()!==f||mode.value!==modeAtOpen||
           (actor&&actor!==speaker&&!owner.items.includes(actor))||
           (clip?.id&&!owner.items.includes(clip)))throw new Error("素材或镜头已改变，请重新选择");
        if(standalone){
          if(value)add(voiceItem(value));
          return;
        }
        if(!actor){
          if(f)remember();
          music=value?{...value,volume}:null;
          saveDraft();sync();return;
        }
        if(!f&&!value)return;
        const shot=f||newFlow(modeAtOpen);
        if(!f){
          shot.draft=draft();
          if(!individual)shot.inputs=[actor.id];
          else if(source)shot.inputs=[source.id];
        }
        const card=value&&(value.id?value:voiceItem(value));
        const old=assignedClip(f,actor);
        const next={...shot,inputs:shot.inputs.slice(),voiceTargets:{...shot.voiceTargets}};
        const items=card&&!value.id?[...board.items,card]:board.items;
        if(old&&old.id!==card?.id){
          next.inputs=next.inputs.filter(id=>id!==old.id);
          pruneVoices(next,items);
        }
        if(card){
          const target=individual?undefined:actor.id;
          if(!next.inputs.includes(card.id))connect(next,card,items,target);
          else if(!individual)setVoiceTarget(next,items,card.id,target);
        }
        remember();
        if(!f){
          const anchor=source||(!individual&&actor);
          const pos=anchor?{x:anchor.x+anchor.w+420,y:anchor.y+anchor.h/2}:point(center());
          place(shot,pos);
        }
        if(card&&!value.id)place(card,{x:shot.x-card.w/2-180,y:shot.y+shot.h/2});
        shot.inputs=next.inputs;shot.voiceTargets=next.voiceTargets;
        selected=new Set([shot.id]);state.links=true;
        sync();if(!f||card&&!value.id)fit([...inputs(shot,board.items),shot]);
        save();
      }
    });
  }
  function context(){
    const one=current(),count=selected.size,bar=$("#context");
    switchEditor();showSoundStatus();$("#composer").hidden=isJoin(one);
    if(focusFlow())inputList(one,$("#refList"));else $("#refList").hidden=true;
    bar.hidden=!count;bar.replaceChildren();
    if(!count)return;
    let html=isImage(one)?btn("imageTags","tag","编辑图片标签","标签"):"";
    if(isJoin(one))html+=btn("label","pen","重命名视频合一","命名");
    else if(one?.kind==="flow"){
      html+=btn("label","pen","重命名生成节点","命名")+btn("branch","copy","保留所有输入，复制为另一个镜头","复制分支");
    }else if(one?.kind==="slot"){
      html+=btn("pick","upload","选择图片","选择图片")+btn("pickAsset","gallery","从素材库选择图片","素材库")+btn("label","pen","给素材命名");
    }else if(isVoice(one)){
      html+=btn("label","pen","重命名录音  F2","重命名")+btn("preview","play","试听录音","试听")+btn("send","node","添加 LoadAudio 节点","发到工作流")+btn("download","download","下载原始录音");
    }else if(one?.path){
      html+=btn("label","pen","重命名素材  F2","重命名")+btn("preview","expand","放大预览");
      if(isImage(one))html+=btn("remix","","使用选中图片重绘","图生图")+btn("animate","","作为视频首帧","图生视频")+btn("reference","","作为角色参考图","参考生视频");
      else html+=btn("grab","pic","提取当前帧","截帧");
      if(isImage(one))html+=btn("voiceCard","","录音或导入样音，保存为独立的录音素材","录制音色")+btn("pick","refresh","更换这张图片");
      html+=btn("send","node","添加到当前 ComfyUI 工作流","发到工作流")+btn("download","download","下载原文件");
    }else if(one?.kind==="prefix")html+=btn("editPrefix","expand","放大编辑前缀提示词","放大编辑");
    else if(one?.kind==="tts")html+=btn("editTts","mic","编辑本机中文台词","编辑与生成");

    else html+='<small>已选 '+count+' 项</small>';
    if(one?.kind==="video")html+=btn("cast","mic","截取单人对白用作角色样音","提取音色");
    if(isVoice(one)||isImage(one))html+=btn("cast","mic","为同名角色设置全局音色","角色音色库");
    if(one?.error&&one.plan)html+=btn("retryPart","refresh","从失败的段落继续","继续生成");
    if(one?.params&&one.params.mode!=="join")html+=btn("reuse","refresh","复用生成参数");
    if(count>1&&chosen().every(sourceOK)&&chosen().some(isImage))html+=btn("multi","movie","将所选图片作为参考输入","多图生视频");
    if(chosen().some(videoSource))html+=btn("joinClips","movie","把选中的视频接入一个合成节点","视频合一");
    if((count>1&&!chosen().every(videoSource)&&chosen().every(a=>(a.path&&!isVoice(a))||a.kind==="stroke"))||one?.kind==="stroke")html+=btn("merge","pic","合成一张新图片","合成");
    bar.innerHTML=html+"<i></i>"+btn("duplicate","copy","复制 Ctrl D")+btn("delete","trash","从画布移除 Delete");
    if(one?.kind==="prefix")bar.prepend(copyButton(()=>one.text,"复制前缀提示词","复制前缀"));

    if(one?.kind==="flow")bar.prepend(copyButton(()=>editorPrompt(),"复制镜头提示词","复制文字"));
    if(one?.params?.prompt)bar.append(copyButton(()=>one.params.prompt,"复制原始提示词","复制提示词"));
  }
  function mark(rebuild=false){
    resources.select(selected.size===1?selected.values().next().value:null);
    for(const el of all(".item"))el.classList.toggle("chosen",selected.has(el.dataset.id));
    context();
    if(rebuild||!speed.active)links();
    else for(const {a,b,line} of wirePaths)line.classList.toggle("bright",selected.has(a.id)||selected.has(b.id));
    drawMap();
  }
  function makeMedia(a,player=false,primary=false,original=false){
    if(isVoice(a)){
      const audio=document.createElement("audio");audio.controls=true;audio.preload="none";
      audio.src=url(a);audio.setAttribute("aria-label","试听 "+refName(a));return audio;
    }
    const video=videoExt.test(a.path);
    if(!player&&!original)return speed.make(url(a),video,primary,nameOf(a));
    const el=document.createElement(video?"video":"img");
    if(video){el.playsInline=true;el.muted=!player;el.controls=player;el.preload=player?"auto":"metadata"}
    else {el.decoding="async";el.alt=nameOf(a)}
    el.draggable=false;
    el.src=url(a)+(video&&!player?"#t=0.05":"");
    return el;
  }
  const element=id=>world.querySelector('[data-id="'+CSS.escape(id)+'"]');
  const position=(el,o)=>Object.assign(el.style,{left:o.x+"px",top:o.y+"px",width:o.w+"px",height:o.h+"px"});
  function strokeShape(o){
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 "+o.w+" "+o.h);
    const path=document.createElementNS(svg.namespaceURI,"path");
    path.setAttribute("stroke",o.color);path.setAttribute("stroke-width",o.line);
    path.setAttribute("d","M"+o.pts.map(p=>p.join(" ")).join(" L"));
    svg.append(path);return svg;
  }
  function itemElement(o){
    const el=document.createElement("div");
    el.dataset.id=o.id;el.className="item "+o.kind;
    if(o.path){
      const media=makeMedia(o,false,true);
      if(isVoice(o))media.onerror=()=>el.classList.add("missing");
      const cap=document.createElement("div");cap.className="caption";
      cap.innerHTML=icon(isVoice(o)?"mic":o.kind==="video"?"movie":"pic")+"<span></span><small></small>";
      cap.querySelector("span").title="双击重命名 · F2";
      cap.querySelector("small").textContent=o.width?o.width+" × "+o.height:"";
      if(isVoice(o)){
        cap.querySelector("small").textContent=o.seconds?o.seconds.toFixed(1)+" 秒":"";
        el.insertAdjacentHTML("beforeend",'<div class="clipHead">'+icon("mic")+'录音素材<small></small></div>');
      }
      el.append(media,cap);
      if(o.kind==="video")el.insertAdjacentHTML("beforeend",'<div class="play">'+icon("play")+'</div>');
    }else if(o.kind==="prefix"){
      el.innerHTML='<div class="prefixHead">'+icon("prefix")+'前缀提示词<small></small></div>'+
        '<textarea aria-label="前缀提示词" spellcheck="false" placeholder="写下共用的风格、光线或画面要求…"></textarea>';
      const field=el.querySelector("textarea");
      let editing=false;
      field.onblur=()=>{editing=false};
      field.oninput=()=>{
        const card=findItem(el.dataset.id);
        if(!card||card.text===field.value)return;
        if(!editing){remember();editing=true}
        card.text=field.value;
        for(const f of board.items){
          if(f.kind!=="flow"||!f.inputs.includes(card.id))continue;
          renderFlow(f,element(f.id));
          if(f===focusFlow()){
            inputList(f,$("#refList"));updateSheet();timingNote(mode.value.endsWith("video"));
          }
        }
        action("undo").disabled=false;action("redo").disabled=true;
        save(true);
      };
    }
    else if(isJoin(o))el.innerHTML='<div class="caption">'+icon("movie")+'<span></span></div><div class="join-body"></div>';
    else if(o.kind==="stroke")el.append(strokeShape(o));
    else if(o.kind==="job")el.innerHTML='<div><span class="spinner"></span><p></p></div>';
    else if(o.kind==="slot")el.innerHTML='<div class="caption">'+icon("pic")+'<span></span></div><button class="slotPick">'+icon("plus")+'选择图片</button><small>也可拖入素材</small>';
    else if(o.kind==="flow"){
      el.innerHTML='<div class="caption">'+icon("node")+'<span></span><small></small></div><div class="rail"></div><div class="flow-copy"></div><div class="row"><span class="flow-status"></span><span class="fill"></span><button type="button" class="flow-quality" hidden></button><button class="flow-run">'+icon("go")+'生成</button></div>';
    }
    addPorts(o,el);
    if(!["stroke","flow","slot","voice","tts","join"].includes(o.kind))el.insertAdjacentHTML("beforeend",'<b class="handle"></b>');
    return el;
  }
  let editingFlow=null,menuSource=[],menuAt=null,fileTarget=null,assetTarget=null;
  const findItem=id=>board.items.find(o=>o.id===id);
  const focusFlow=()=>current()?.kind==="flow"?current():null;
  function switchEditor(){
    const f=focusFlow();
    if(editingFlow!==f){
      editingFlow=f;fillDraft(f?.draft||board.draft);
      $("#settings").hidden=true;
    }
    updateSheet();
    $("#composer").classList.toggle("nodeEditor",!!f);
    if(f){
      const v=f.draft.mode.endsWith("video");
      $("#model").textContent=(f.name||modes[f.draft.mode])+(v?" · H3 · "+videoLabel():"");
      prompt.placeholder=v?"输入 @ 选择人物或场景，再描述动作和镜头…":f.draft.mode==="img2img"?multiImage()?"输入 @ 选择参考图，描述要保留和修改的内容…":"输入 @ 选择底图，描述重绘后的画面…":"写下本节点的描述，或连接前缀提示词…";
      referenceHint();
    }else if(mode.value==="img2img")referenceHint();
    const sounds=voiceClips(f).length,refs=f?pictures(f,board.items).length:0;
    for(const opt of $("#imageModel").options){
      opt.disabled=!$("#imageModel").hidden&&refs>referenceLimit({imageModel:opt.value});
      opt.title=opt.disabled?"请先断开多余的参考图":"";
    }
    for(const opt of mode.options){
      const invalid=sounds>0&&opt.value!=="ref2video"&&(!opt.value.endsWith("video")||sounds>1);
      opt.disabled=invalid||refs>(opt.value==="img2img"?referenceLimit(f?.draft||{}):limits[opt.value]);opt.title=invalid?"请先断开录音线":"";
    }
  }
  function changeInputs(f,ids){
    remember();f.inputs=ids;pruneVoices(f,board.items);selected=new Set([f.id]);sync();save();
  }
  function inputList(f,el){
    const list=inputs(f,board.items),auto=castPairs(f,board.items);el.replaceChildren();
    let index=0;
    for(const [pos,a] of list.entries()){
      if(!cardOnly(a))continue;
      const row=document.createElement("div");row.className="ref-chip";
      const label=document.createElement("span");
      const prefix=a.kind==="prefix";
      if(prefix)row.classList.add("prefix-chip");
      label.textContent=(prefix?"前缀":isVoice(a)?"♪":f.draft.mode==="img2video"?(index++===0?"首":"尾"):String(++index))+" · "+refName(a);
      label.title=prefix?(a.text||"前缀为空，生成时跳过"):refName(a);
      if(isImage(a)&&a.path)row.append(makeMedia(a));
      row.append(label);
      if(isImage(a)&&f.draft.mode==="ref2video"){
        const voice=document.createElement("button");voice.className="chipVoice";voice.type="button";
        const assigned=voiceFor(f,board.items,a.id);
        const inherited=auto.find(p=>p.actor===a)?.clip;
        voice.textContent=assigned?"音色 ✓":inherited?"全局 ✓":"H3 默认";
        voice.title=(assigned?"当前录音 · "+refName(assigned):"MiniMax H3 默认音色")+" · 点击指定或试听";voice.onclick=()=>sounds(a);row.append(voice);
        if(inherited)voice.title="来自角色音色库 · "+refName(inherited)+"，点击可单独指定";
        if(!assigned&&(inherited||f.castOff?.includes(role(a)))){
          const toggle=document.createElement("button");toggle.type="button";toggle.className="cast-toggle";
          toggle.textContent=inherited?"本镜关闭":"恢复跟随";
          toggle.title=inherited?"此镜头改用 H3 默认音色":"重新使用角色音色库";
          toggle.onclick=()=>toggleCast(f,role(a));row.append(toggle);
        }
      }
      if(isVoice(a)){
        row.classList.add("voice-chip");
        if(f.draft.mode==="ref2video"){
          const target=document.createElement("select");target.className="voiceTarget";
          target.setAttribute("aria-label",refName(a)+" 用于哪个角色");
          const option=(value,text)=>{const opt=document.createElement("option");opt.value=value;opt.textContent=text;target.append(opt)};
          option("","未指定 · H3 默认");
          for(const [i,actor] of pictures(f,board.items).entries())if(isImage(actor))option(actor.id,(i+1)+" · "+refName(actor));
          target.value=f.voiceTargets?.[a.id]||"";
          target.onchange=()=>{
            const next={...f};
            try{setVoiceTarget(next,board.items,a.id,target.value)}
            catch(e){target.value=f.voiceTargets?.[a.id]||"";return fail(e)}
            remember();f.voiceTargets=next.voiceTargets;sync();save();
          };
          row.append(target);
        }else label.title="本镜头说话人 · "+refName(a);
      }
      const move=(offset,symbol,tip)=>{
        const btn=document.createElement("button");btn.title=tip;btn.textContent=symbol;
        btn.onclick=()=>{
          const ids=f.inputs.slice();
          if(!offset)ids.splice(pos,1);
          else [ids[pos],ids[pos+offset]]=[ids[pos+offset],ids[pos]];
          changeInputs(f,ids);
        };
        row.append(btn);
      };
      const before=list.findLastIndex((o,i)=>i<pos&&inputGroup(o)===inputGroup(a));
      const after=list.findIndex((o,i)=>i>pos&&inputGroup(o)===inputGroup(a));
      if(before>=0)move(before-pos,"‹","向前移动");
      if(after>=0)move(after-pos,"›","向后移动");
      move(0,"×","断开这条输入线");el.append(row);
    }
    el.hidden=!el.childElementCount;
  }
  function renderFlow(o,el){
    el.querySelector(".outputPort").hidden=!videoSource(o);
    const refs=pictures(o,board.items),list=inputs(o,board.items);
    const {prompt:desc}=composePrompt(list,o.draft.prompt);
    const prefixCount=list.filter(a=>a.kind==="prefix").length;
    const busy=board.items.some(a=>a.kind==="job"&&a.parent===o.id&&!a.error);
    const title=o.name?o.name+" · "+modes[o.draft.mode]:modes[o.draft.mode];
    el.classList.toggle("amber",o.tone==="amber");
    el.classList.toggle("hasPrefix",!!prefixCount);
    el.querySelector(".caption span").textContent=title;
    const t=o.draft.mode.endsWith("video")?timing(o.draft):null;
    const layout=sheetLayout({...o.draft,prompt:desc});
    el.querySelector(".caption small").textContent=isSceneViews(o.draft)?"场景四视图 · 1536×864":layout?"四视角 · "+layout.width+"×"+layout.height:o.draft.size+(t?" · "+durationLabel(t.frames,t.fps)+" · "+t.fps+" fps":"");
    el.querySelector(".caption small").textContent+=" · "+(t?videoModelFor(o.draft.videoModel):imageModelFor(o.draft.imageModel)).short;
    const rail=el.querySelector(".rail"),stamp=JSON.stringify(refs.map(a=>[a.id,a.path,a.name]));
    if(rail.dataset.stamp!==stamp){
      rail.dataset.stamp=stamp;rail.replaceChildren();
      for(const [i,a] of refs.entries()){
        const t=document.createElement("div");t.title=(i+1)+" · "+refName(a);
        if(isImage(a))t.dataset.voiceActor=a.id;
        if(a.path)t.append(makeMedia(a));
        else t.textContent=refName(a);
        rail.append(t);
      }
    }
    rail.hidden=!refs.length;
    const {issues}=paintText(el.querySelector(".flow-copy"),desc||"选中节点，在下方输入提示词",
      supportsRefs(o.draft.mode)?voiceRefs(o,refs):[],o.draft.mentions,o=>makeMedia(o));
    const empty=refs.filter(x=>!x.path).length;
    el.querySelector(".flow-status").textContent=busy?"已加入队列":empty?("待添加 "+empty+" 张图片"):refs.length?refs.length+" 张图":limits[o.draft.mode]?"从图片右侧 + 拖线到这里":"可连接前缀提示词";
    if(!busy&&t){
      const count=voiceCount(o),waiting=voiceClips(o).length-count;
      const auto=castPairs(o,board.items).length;
      const subtitle=count+auto>3?"音色超限 · 请关闭部分角色":auto?"全局音色 "+auto+(count?" · 手动 "+count:""):waiting?"录音待选角色":count?"指定音色 "+count:"H3 默认音色";
      const status=el.querySelector(".flow-status");
      status.textContent=(refs.length?status.textContent+" · ":"")+subtitle;
      status.title=waiting?"请在下方录音旁选择角色，未指定时使用 H3 默认音色":status.textContent;
    }
    if(prefixCount){
      const status=el.querySelector(".flow-status");
      const base=!busy&&!t&&!refs.length&&!limits[o.draft.mode]?"":status.textContent;
      status.textContent=prefixCount+" 条前缀"+(base?" · "+base:"");
      status.title=status.textContent;
    }
    const problem=o.draft.mode==="ref2video"&&conflictFor(desc,refs);
    const warning=issues[0]?.message||problem;
    el.classList.toggle("ref-error",!!warning);
    const status=el.querySelector(".flow-status");
    if(warning){
      status.textContent=(busy?"已入队 · ":"")+(issues.length||1)+" 处引用异常";
      status.title=issues.map(i=>i.message).join("\n")||warning;
    }else if(!t&&!prefixCount)status.title="";
    const tune=el.querySelector(".flow-quality");
    tune.hidden=false;
    if(t){
      tune.textContent="画质 · "+videoLabel(o.draft);
      tune.title=tuningInfo(o.draft,t.parts.length>1);
      tune.setAttribute("aria-label","调整视频画质 · "+tune.title);
    }else{
      const d=o.draft;
      tune.textContent=isSceneViews(d)?"四视图参数":"详细参数";
      const preset=imageDefaultsFor(d.imageModel);
      tune.title=(d.imageSteps??preset.imageSteps)+" 步 · CFG "+(d.imageCfg??preset.imageCfg)+" · "+(d.imageSampler||preset.imageSampler);
      tune.setAttribute("aria-label",tune.textContent+" · "+tune.title);
    }
    el.querySelector(".flow-run").disabled=busy;
  }
  function addPorts(o,el){
    function addPort(out,title){
      const port=document.createElement("button");
      port.className="port "+(out?"outputPort":"inputPort");
      port.textContent=out?"+":"";
      port.title=title;port.setAttribute("aria-label",title);el.append(port);
    }
    if(isJoin(o))return addPort(false,"拖到视频或视频生成节点，按连接顺序追加");
    if(o.kind==="flow")addPort(false,"从这里拖回图片、前缀或录音");
    if(o.kind==="flow"||o.kind==="video")addPort(true,"拖到视频合一，或拖向空白处新建视频合一");
    else if(sourceOK(o))addPort(true,o.kind==="prefix"?"拖到生成节点，前缀将放在该节点提示词之前":isVoice(o)?"拖到视频节点，或拖到参考镜头内的人物缩略图":"拖到生成节点，或拖向空白处新建分支");
  }
  function addJoin(sources,at){
    const clips=selectedClips(sources),o=newJoin();
    if(clips.length>100)return notify("单个节点最多接 100 段，请分组合成");
    o.inputs=clips.map(a=>a.id);
    if(clips.length&&!at){
      const r=bounds(clips);
      at={x:r.x+r.w+150+o.w/2,y:r.y+r.h/2};
    }
    if(at){
      at={...at};
      while(board.items.some(a=>cardOnly(a)&&overlaps({x:at.x-o.w/2,y:at.y-o.h/2,w:o.w,h:o.h},a,36)))at.y+=o.h+70;
    }
    state.links=true;add(o,at);fit(clips.length&&clips.length<=3?[...clips,o]:[o]);save();
  }
  function showAdd(p,from=[],at=null){
    const menu=$("#addMenu");
    menuSource=from.map(o=>o.id);menuAt=at;
    const refs=from.filter(o=>isImage(o)||o.kind==="slot").length,voices=from.filter(isVoice).length;
    for(const button of menu.querySelectorAll("[data-kind]")){
      if(button.dataset.kind==="join"){button.hidden=!!from.length&&!from.some(videoSource);continue}
      if(from.length&&from.every(videoSource)){button.hidden=true;continue}
      const max=button.dataset.kind==="img2img"?(newImageModel().references??1):limits[button.dataset.kind];
      button.hidden=refs>max||voices>(button.dataset.kind==="ref2video"?3:button.dataset.kind.endsWith("video")?1:0);
    }
    menu.querySelector("strong").textContent=from.length?"已选 "+from.length+" 个输入":"添加节点";
    menu.hidden=false;
    const x=p?.x??78,y=p?.y??Math.max(68,panel.clientHeight/2-190);
    menu.style.left=clamp(x,8,Math.max(8,panel.clientWidth-menu.offsetWidth-10))+"px";
    menu.style.top=clamp(y,8,Math.max(8,panel.clientHeight-menu.offsetHeight-10))+"px";
  }
  function newImageModel(){
    if($("#engine").value==="tela")return imageModelFor("tela-image");
    return chosenImageModel().engine?imageModelFor("int8"):chosenImageModel();
  }
  function newNode(kind,sources,at){
    const f=newFlow(kind);
    if(kind.endsWith("img"))f.draft.imageModel=newImageModel().id;
    else if($("#engine").value==="tela")f.draft.videoModel=defaultTelaVideo(kind);
    for(const a of sources.filter(a=>!isVoice(a)))connect(f,a,board.items);
    for(const a of sources.filter(isVoice))connect(f,a,board.items);
    if(sources.length&&!at){
      const r=bounds(sources);at={x:r.x+r.w+258+f.w/2,y:r.y+r.h/2};
    }
    if(at){
      at={...at};
      while(board.items.some(o=>cardOnly(o)&&overlaps({x:at.x-f.w/2,y:at.y-f.h/2,w:f.w,h:f.h},o,36)))at.y+=f.h+70;
    }
    state.links=true;add(f,at);
    fit([...sources,f]);save();prompt.focus({preventScroll:true});
  }
  function openExample(language){
    const {title,items}=teahouseExample(language);
    const next=fresh(title);
    for(let i=2;state.boards.some(b=>b.title===next.title);i++)next.title=title+" "+i;
    next.items=items;
    if(dock.classList.contains("wide"))expandPrompt(false,false);
    state.boards.push(next);state.links=true;
    activate(next);save();
    notify(language==="en"?"Edit the blue card to update both prompts. Nothing has been submitted.":"修改左侧蓝色前缀，观察两个镜头的提示词。示例没有提交生成任务。",5200);
  }
  function openTemplate(){
    const sources=chosen().filter(isImage);
    if(sources.length>4)return notify("这个模板有 4 个图位，请选 0 至 4 张图片");
    const next=fresh("四图双镜头 "+(state.boards.filter(b=>b.title.startsWith("四图双镜头")).length+1));
    next.items=sharedExample(sources);
    state.boards.push(next);state.links=true;activate(next);fit();save();
    notify("已建好 7 条连线。左侧放图，右侧两个镜头分别写提示词。",5200);
  }
  function renameCard(o){
    const media=!!o.path;
    popup(media?"重命名素材":"节点名称",
      '<input id="edit" maxlength="80" aria-label="名称" placeholder="角色名、场景名或镜头名">'+
      (media?'<small>只修改画布上的显示名称。原文件和已生成的作品不变。'+(isImage(o)?"关联镜头里的 @ 名称会同步更新。":"")+'</small>':"")+
      '<div class="row">'+(media?btn("originalName","","恢复原文件名","恢复原名"):"")+'<span class="fill"></span>'+btn("dismiss","","取消","取消")+btn("ok","check","保存名称","保存")+'</div>');
    const field=$("#edit");
    field.value=o.name||(media?pictureName(o):"");field.focus();field.select();
    function commit(name){
      if(!board.items.includes(o)||name===(o.name||""))return dismiss();
      remember();
      if(isImage(o)||o.kind==="slot"){
        for(const f of board.items){
          if(f.kind!=="flow"||!f.draft?.prompt)continue;
          const d=f.draft,refs=pictures(f,board.items),before=d.mentions||[];
          const ranges=mentionRanges(d.prompt,refs,before);
          const matches=ranges.filter(t=>t.id===o.id);
          if(!matches.length&&!refs.includes(o))continue;
          // Freeze implicit aliases too, so reusing an existing name cannot steal another role.
          const others=before.filter(b=>b.id!==o.id);
          for(const t of ranges)if(t.id&&t.id!==o.id&&!others.some(b=>b.label===t.name)){
            others.push({id:t.id,label:t.name});
          }
          if(matches.length){
            const label=aliasFor({...o,name},others);
            for(const {start,end} of matches.reverse()){
              d.prompt=d.prompt.slice(0,start+1)+label+d.prompt.slice(end);
            }
            others.push({id:o.id,label});
          }
          if(before.length||others.length)d.mentions=others;
        }
      }
      o.name=name;dismiss();sync();save();
      if(!aside.hidden)grid();
    }
    if(media)action("originalName").onclick=()=>commit("");
    action("ok").onclick=()=>{
      const name=field.value.trim();
      if(media&&!name){field.focus();return notify("请输入名称，或点「恢复原名」")}
      commit(name);
    };
  }
  function fillSource(target,item){
    const old=findItem(target);
    if(!old||!["slot","image"].includes(old.kind))throw new Error("请重新选择图片位置");
    if(!isImage(item))throw new Error("参考图位置只能放图片");
    remember();
    board.items[board.items.indexOf(old)]={...item,id:old.id,x:old.x,y:old.y,w:old.w,h:old.h,name:old.name,voice:old.voice};
    selected=new Set([old.id]);sync();save();
  }
  function chooseFile(id){
    fileTarget=id;
    const input=$("#files");input.multiple=!id;input.click();
  }
  function attach(from,to,actorId){
    const why=isJoin(to)?joinError(to,from,board.items):canConnect(to,from,board.items,actorId);
    if(why)return notify(why);
    if(isJoin(to)){state.links=true;changeInputs(to,[...to.inputs,from.id]);return}
    const before=to.draft.mode;
    remember();connect(to,from,board.items,actorId);state.links=true;
    selected=new Set([to.id]);editingFlow=null;sync();save();
    const changed=before!==to.draft.mode?"，已切换为"+modes[to.draft.mode]:"";
    if(isVoice(from)&&to.draft.mode==="ref2video"&&!to.voiceTargets?.[from.id]){
      $("#refList").scrollLeft=0;
      return notify("录音已连接，请在下方选择角色。未指定时仍使用 H3 默认音色",5200);
    }
    notify("已连接 · "+refName(from)+" → "+(to.name||modes[to.draft.mode])+changed,2600);
  }
  const pointOf=(o,out)=>({x:o.x+(out?o.w:0),y:o.y+o.h/2});
  const svgEl=name=>document.createElementNS("http://www.w3.org/2000/svg",name);
  function curve(a,b,forward=true){
    const spread=Math.abs(b.x-a.x);
    const k=(forward?1:-1)*((b.x-a.x)*(forward?1:-1)<0?Math.max(92,spread*.55):Math.max(12,spread*.47));
    return "M"+a.x+" "+a.y+" C"+(a.x+k)+" "+a.y+" "+(b.x-k)+" "+b.y+" "+b.x+" "+b.y;
  }
  // Keep the existing interactive hit paths and their listeners during a drag.
  let wirePaths=[],wireFrame=0;
  function moveWires(){
    if(!speed.active)return links();
    if(wireFrame)return;
    wireFrame=requestAnimationFrame(paintMovedWires);
  }
  function paintMovedWires(){
      wireFrame=0;
      for(const {a,b,editable,line,hit} of wirePaths){
        if(!selected.has(a.id)&&!selected.has(b.id))continue;
        const forward=editable||a.x+a.w/2<b.x+b.w/2;
        const d=curve(pointOf(a,forward),pointOf(b,!forward),forward);
        line.setAttribute("d",d);hit?.setAttribute("d",d);
      }
      drawMap();
  }
  function links(){
    cancelAnimationFrame(wireFrame);wireFrame=0;wirePaths=[];
    const svg=$("#wires");svg.replaceChildren();
    action("link").classList.toggle("active",state.links);
    action("link").title=state.links?"隐藏连线":"显示连线";
    if(!state.links)return;
    const shown=board.items.filter(cardOnly),map=new Map(shown.map(o=>[o.id,o]));
    for(const b of shown){
      const editable=b.kind==="flow"||isJoin(b);
      const auto=b.kind==="flow"?castPairs(b,board.items):[];
      for(const id of editable?[...b.inputs,...auto.map(p=>p.clip.id)]:[b.parent]){
        const inherited=auto.find(p=>p.clip.id===id);
        const a=map.get(id);
        if(!a)continue;
        const forward=editable||a.x+a.w/2<b.x+b.w/2;
        const line=svgEl("path");
        const d=curve(pointOf(a,forward),pointOf(b,!forward),forward);
        line.setAttribute("d",d);
        line.setAttribute("class",editable?"feed":"origin");
        line.dataset.from=a.id;line.dataset.to=b.id;
        if(b.tone==="amber")line.classList.add("amber");
        if(a.kind==="prefix")line.classList.add("prefixFeed");
        if(isVoice(a)){line.classList.add("voiceFeed");if(inherited)line.classList.add("cast-wire");else if(b.draft?.mode==="ref2video"&&!b.voiceTargets?.[a.id])line.classList.add("unassigned")}
        if(selected.has(a.id)||selected.has(b.id))line.classList.add("bright");
        svg.append(line);
        const entry={a,b,editable,line};
        wirePaths.push(entry);
        if(editable){
          const hit=svgEl("path");hit.setAttribute("class","hit");hit.setAttribute("d",d);
          const hint=svgEl("title");
          const wireLabel=()=>inherited?"全局音色 · "+a.castRole+" · 双击仅本镜关闭":refName(a)+(isVoice(a)&&b.voiceTargets?.[a.id]?" · "+refName(map.get(b.voiceTargets[a.id])||{}):"")+" → "+(b.name||modes[b.draft?.mode]||"视频合一")+" · 双击断开";
          hint.textContent=wireLabel();
          hit.append(hint);hit.onpointerdown=e=>e.stopPropagation();
          hit.ondblclick=e=>{e.stopPropagation();if(inherited)return toggleCast(b,a.castRole);changeInputs(b,b.inputs.filter(k=>k!==a.id))};
          hit.onpointerenter=()=>{hint.textContent=wireLabel();line.classList.add("cut")};hit.onpointerleave=()=>line.classList.remove("cut");
          entry.hit=hit;svg.append(hit);
        }
      }
    }
  }
  function wireStart(e,port){
    e.preventDefault();main.focus({preventScroll:true});
    const item=findItem(port.closest(".item").dataset.id);
    const temp=svgEl("path");$("#rubberWire").append(temp);
    drag={op:"wire",item,out:port.classList.contains("outputPort"),temp,pointer:e.pointerId,p:local(e)};
    main.classList.add("connecting");main.setPointerCapture(e.pointerId);
  }
  function underPointer(e){
    const target=root.elementFromPoint(e.clientX,e.clientY);
    if(!target||!main.contains(target))return null;
    const id=target.closest(".item")?.dataset.id;
    return id?findItem(id):main;
  }
  function wireMove(e){
    const d=drag,p=local(e),target=underPointer(e);
    const to=d.out?target:d.item,from=d.out?d.item:target;
    const good=target&&target!==main&&!(isJoin(to)?joinError(to,from,board.items):canConnect(to,from,board.items));
    const end=good?pointOf(target,!d.out):point(p);
    d.temp.setAttribute("d",d.out?curve(pointOf(d.item,true),end):curve(end,pointOf(d.item,false)));
    for(const el of all(".canReceive"))el.classList.remove("canReceive");
    if(good)element(target.id).classList.add("canReceive");
  }
  function finishWire(e){
    const d=drag;drag=null;d.temp.remove();
    if(main.hasPointerCapture(d.pointer))main.releasePointerCapture(d.pointer);
    main.classList.remove("connecting");
    for(const el of all(".canReceive"))el.classList.remove("canReceive");
    if(!e||e.type!=="pointerup")return;
    const target=underPointer(e);
    if(!target)return;
    const p=local(e),clicked=Math.hypot(d.p.x-p.x,d.p.y-p.y)<5;
    if(clicked||target===main){
      if(!d.out)return notify(isJoin(d.item)?"从这里拖到视频或视频生成节点":"从这个端口拖到左侧的图片、前缀或录音即可连接");
      showAdd({x:e.clientX+7,y:e.clientY-18},[d.item],clicked?null:point(p));
    }else if(target!==d.item){
      const actorId=isVoice(d.item)?root.elementFromPoint(e.clientX,e.clientY)?.closest("[data-voice-actor]")?.dataset.voiceActor:undefined;
      attach(d.out?d.item:target,d.out?target:d.item,actorId);
    }
  }

  function sync(){
    const old=new Map(all(".item").map(el=>[el.dataset.id,el]));
    for(const o of board.items){
      if(!cardOnly(o))continue;
      let el=old.get(o.id);
      if(el && (!el.classList.contains(o.kind)||(o.path&&el.dataset.path!==o.path))){el.remove();el=null}
      if(!el){el=itemElement(o);world.append(el)}
      old.delete(o.id);position(el,o);
      if(o.path){
        el.dataset.path=o.path;
        el.querySelector(".caption span").textContent=o.name||(o.params?modes[o.params.mode]+" · ":"")+nameOf(o);
        if((isImage(o)&&o.params?.mode?.endsWith("img"))||(o.kind==="video"&&o.params?.mode?.endsWith("video"))){
          const model=o.kind==="video"?videoModelFor(o.params.videoModel):imageModelFor(o.params.imageModel);
          el.querySelector(".caption small").textContent=model.short+(o.width?" · "+o.width+" × "+o.height:"");
        }
        if(isVoice(o)){
          const n=board.items.filter(a=>a.kind==="flow"&&a.inputs.includes(o.id)).length;
          el.querySelector(".clipHead small").textContent=o.castRole?"全局 · "+o.castRole:n?"连接 "+n+" 个镜头":"从右侧 + 连到视频镜头";
        }
      }
      if(o.kind==="tts")renderSpeech(el,o,id=>editTts(findItem(id)));
      if(o.kind==="flow")renderFlow(o,el);
      if(isJoin(o))renderJoin(o,el,board.items,{preview,change:changeInputs,combine,notify,busy:joining.has(o.id)||inQueue(o,board)});
      if(o.kind==="slot")el.querySelector(".caption span").textContent=o.name;

      if(o.kind==="prefix"){
        const field=el.querySelector("textarea");
        if(field.value!==o.text)field.value=o.text||"";
        const count=board.items.filter(a=>a.kind==="flow"&&a.inputs.includes(o.id)).length;
        el.querySelector("small").textContent=count?"已连接 "+count+" 个节点":"从右侧 + 拉线";
      }
      if(o.kind==="job"){
        const p=el.querySelector("p");
        p.textContent=modes[o.params.mode]+jobTitle(o)+" · "+(o.error||"等待生成");
        if(!el.querySelector("[data-copy-text]"))p.after(copyButton(()=>findItem(o.id)?.error||p.textContent,"复制任务信息","复制文字"));
      }
      el.classList.toggle("error",!!o.error);
    }
    for(const el of old.values())el.remove();
    for(const id of selected)if(!element(id))selected.delete(id);
    memos.refresh();resources.refresh();
    $("#blank").hidden=board.items.some(cardOnly);
    $("#title").textContent=board.title;
    action("reel").hidden=!board.items.some(isReel);
    action("undo").disabled=!undo.length;
    action("redo").disabled=!redo.length;
    batchCounts();mark(true);view();jobText();
  }
  async function assets(type,offset=0){
    const page=await request("/assets?include_tags="+type+"&limit=100&offset="+offset);
    return {more:page.assets.length===100,items:page.assets.filter(a=>mediaExt.test(a.loader_path)||
      (type==="input"&&/(?:^|[\\/])InfiniteStudio[\\/]voice-[^/\\]+\.wav$/i.test(a.loader_path))).map(a=>({
      type,path:a.loader_path.replaceAll("\\","/"),width:a.metadata?.width,height:a.metadata?.height,duration:a.metadata?.duration,
      ...(a.loader_path.endsWith(".wav")?{kind:"voice"}:{}),
    }))};
  }
  function grid(){
    const q=$("#search").value.toLowerCase(),grid=$("#grid");grid.replaceChildren();
    const labels=new Map();
    for(const item of board.items)if(item.path&&item.name&&item.type===tab){
      const list=labels.get(item.path)||[];
      if(!list.includes(item.name))list.push(item.name);
      labels.set(item.path,list);
    }
    for(const a of library){
      const title=[...(labels.get(a.path)||[]),a.path].join(" · ");
      if(!title.toLowerCase().includes(q))continue;
      const cell=document.createElement("button");cell.className="asset";cell.title=title;cell.draggable=true;
      const m=isVoice(a)?document.createElement("div"):makeMedia(a);
      if(isVoice(a)){
        m.className="voiceAsset";m.textContent="♪ "+(labels.get(a.path)?.[0]||a.name||nameOf(a));
      }else if(m.tagName==="VIDEO"){
        m.preload="none";
        const obs=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){m.preload="metadata";m.load();obs.disconnect()}},{root:grid});
        obs.observe(m);
      }
      if(!isVoice(a)&&videoExt.test(a.path)){
        cell.innerHTML='<span>'+icon("play")+(a.duration?Number(a.duration).toFixed(1)+"s":"视频")+'</span>';
      }
      cell.prepend(m);
      cell.ondragstart=e=>{e.dataTransfer.setData("application/x-infinite-asset",String(library.indexOf(a)));e.dataTransfer.effectAllowed="copy"};
      cell.onclick=run(()=>{
        if(assetTarget){fillSource(assetTarget,mediaItem(a));toggleLibrary(false)}
        else add(mediaItem(a));
      });grid.append(cell);
    }
    if(!grid.childElementCount)grid.textContent="没有匹配的素材";
    if(library.more)grid.insertAdjacentHTML("beforeend",btn("more","","加载更多素材","加载更多"));
  }
  async function refresh(type=tab,more=false){
    tab=type;
    for(const k of ["output","input"])action(k).classList.toggle("active",k===type);
    const token=++lastLoad;
    if(!more){$("#grid").textContent="正在读取本机素材…";library=[]}
    const page=await assets(type,more?library.offset:0);
    if(token!==lastLoad)return;
    library.offset=(library.offset||0)+100;library.more=page.more;
    library.push(...page.items);grid();
  }
  const resources=installResourceNav({root,panel,icon,board:()=>board,owners:memos.owners,
    thumbnail:o=>makeMedia(o),closeLibrary:()=>toggleLibrary(false),locate:locateResource,setImageTags});
  function setImageTags(id,tags){
    const item=findItem(id);
    if(!isImage(item)||cleaner.clearing)return;
    if(conflict)return notify("当前画布已在其他页面更新，请先同步再修改标签");
    const prev=Array.isArray(item.imageTags)?item.imageTags:null;
    if(JSON.stringify(prev)===JSON.stringify(tags))return;
    remember();
    if(tags===null)delete item.imageTags;
    else item.imageTags=tags;
    action("undo").disabled=false;action("redo").disabled=true;
    save();
  }
  function locateResource(id,owner){
    const row=findItem(id);
    if(!row)return resources.refresh();
    const memo=!cardOnly(row);
    const o=memo?findItem(owner):row;
    queueUI.hide();mention.hide();
    $("#settings").hidden=$("#addMenu").hidden=$("#boards").hidden=assetMenu.hidden=true;
    if(dock.classList.contains("wide"))expandPrompt(false,false);
    main.focus({preventScroll:true});
    if(o){
      selected=new Set([o.id]);mark();
      // Frame the selection above the actual editor, including its reference strip.
      const box=main.getBoundingClientRect(),c=center();
      const top=92,bottom=Math.max(top+70,Math.min(box.bottom,dock.getBoundingClientRect().top)-box.top-16);
      const z=clamp(Math.min((main.clientWidth-116)/Math.max(1,o.w),(bottom-top)/Math.max(1,o.h)),.0125,1.45);
      Object.assign(board.view,{x:o.x+o.w/2,y:o.y+o.h/2+(c.y-(top+bottom)/2)/z,z,autoFit:false});
      view();
      const el=element(o.id);
      if(el){
        el.classList.remove("rnLocated");void el.offsetWidth;
        el.classList.add("rnLocated");
        el.onanimationend=()=>el.classList.remove("rnLocated");
      }
      save();
    }
    if(memo){
      if(!o)zoom(1);
      memos.reveal(owner,id);
    }
  }
  function toggleLibrary(show){
    if(!show)assetTarget=null;
    aside.hidden=!show;resources.library(show);action("assets").classList.toggle("active",show);
    view();if(show)refresh().catch(fail);
  }
  $("#search").oninput=grid;
  async function upload(file){
    const form=new FormData();
    form.append("image",file,file.name);form.append("type","input");form.append("subfolder","InfiniteStudio");
    const data=await request("/upload/image",{method:"POST",body:form});
    return {type:"input",path:[data.subfolder,data.name].filter(Boolean).join("/")};
  }
  async function dimensions(a){
    const m=makeMedia(a,false,false,true);
    return new Promise((ok,fail)=>{
      m.onload=m.onloadedmetadata=()=>ok({...a,width:m.naturalWidth||m.videoWidth,height:m.naturalHeight||m.videoHeight});
      m.onerror=()=>fail(new Error("浏览器无法预览 "+nameOf(a)));
    });
  }
  async function importFiles(files,at,targetId=null){
    const dest=board;
    const valid=Array.from(files).filter(file=>mediaExt.test(file.name)||audioFile(file));
    if(!valid.length)throw new Error("请拖入图片、视频或录音文件");
    if(targetId&&(valid.length!==1||videoExt.test(valid[0].name)||audioFile(valid[0])))throw new Error("每个图位请放一张静态图片");
    notify("正在导入 "+valid.length+" 个文件…");
    const items=[];let trimmed=false;
    for(const file of valid){
      if(!audioFile(file)){items.push(mediaItem(await dimensions(await upload(file))));continue}
      const sample=await prepareSound(file,false);
      const wav=new File([sample.blob],"voice-"+uid()+".wav",{type:"audio/wav"});
      const {path}=await upload(wav);
      items.push(voiceItem({path,name:sample.name,seconds:sample.seconds}));
      if(sample.shortened)trimmed=true;
    }
    if(dest!==board)return notify("文件已导入，可从素材库的输入文件添加");
    if(targetId){
      fillSource(targetId,items[0]);notify("已更新图片，所有相连镜头会使用新图");return;
    }
    remember();
    for(const [i,o] of items.entries())place(o,at&&i===0?at:point(center()),i!==0||!at);
    selected=new Set(items.map(o=>o.id));selectTool("pointer");
    if(!at||items.length>1)fit(items);
    else board.view.autoFit=false;
    sync();save();notify("已添加 "+items.length+" 个素材"+(trimmed?" · 较长的录音取前 12 秒":""));
    if(!aside.hidden && tab==="input")refresh().catch(fail);
  }
  $("#files").onchange=run(async()=>{
    const files=[...$("#files").files];$("#files").value="";
    const target=fileTarget;fileTarget=null;
    if(files.length)await importFiles(files,null,target);
  });
  function remove(){
    if(!selected.size)return;
    remember();
    const active=chosen().filter(x=>x.kind==="job"&&!x.error);
    board.items=board.items.filter(o=>!selected.has(o.id));
    if(selected.has(assetTarget))assetTarget=null;
    for(const o of board.items)if(o.kind==="flow"||isJoin(o)){o.inputs=o.inputs.filter(id=>!selected.has(id));pruneVoices(o,board.items)}
    selected.clear();sync();save();
    if(active.length)notify(active.some(x=>x.plan&&!x.plan.taskId)?"旧版任务已停止续接，当前片段仍在后台生成":"已移除卡片，已提交的整条任务仍会运行，可在素材库查看");
  }
  function duplicate(){
    if(!selected.size)return;
    const copies=structuredClone(chosen().filter(o=>o.kind!=="job"));
    if(!copies.length)return;
    remember();
    const ids=new Map(copies.map(o=>[o.id,uid()]));
    for(const o of copies){
      o.id=ids.get(o.id);
      if(isVoice(o))delete o.castRole;
      if(o.inputs)o.inputs=o.inputs.map(id=>ids.get(id)||id);
      if(o.draft?.mentions)for(const b of o.draft.mentions)b.id=ids.get(b.id)||b.id;
      if(o.voiceTargets)o.voiceTargets=Object.fromEntries(Object.entries(o.voiceTargets).map(([v,a])=>[ids.get(v)||v,ids.get(a)||a]));
      if(ids.has(o.parent))o.parent=ids.get(o.parent);
      if(o.kind==="flow"&&copies.length===1){
        o.tone=o.tone==="amber"?"mint":"amber";
        o.name=(o.name||modes[o.draft.mode])+" 副本";
        do{o.y+=o.h+74}while(board.items.some(a=>cardOnly(a)&&overlaps(o,a,32)));
      }else{o.x+=36;o.y+=46}
      board.items.push(o);
    }
    if(copies.length===1&&copies[0].kind==="flow")fit();
    memos.cloneFor(ids,board.items);
    selected=new Set(copies.map(o=>o.id));sync();save();
  }
  async function sendNode(o){
    let path=o.path;
    if(o.type!=="input"){
      const response=await fetch(url(o));
      if(!response.ok)throw new Error("找不到原始文件");
      path=(await upload(new File([await response.blob()],nameOf(o)))).path;
    }
    const canvas=app.canvas,g=canvas.graph;
    const node=window.LiteGraph.createNode(isVoice(o)?"LoadAudio":isImage(o)?"LoadImage":"LoadVideo");
    if(!node)throw new Error("当前工作流缺少加载节点");
    await new Promise(r=>setTimeout(r,0));
    const w=node.widgets.find(x=>x.name===(isVoice(o)?"audio":isImage(o)?"image":"file"));
    if(!w)throw new Error("未找到文件输入");
    const area=canvas.ds.visible_area;
    node.pos=[area[0]+area[2]*.5-150,area[1]+area[3]*.5-120];
    const nodes=g._nodes||g.nodes||[];
    for(let n=0;n<100&&[...nodes].some(a=>overlaps({x:a.pos[0],y:a.pos[1],w:a.size[0],h:a.size[1]},{x:node.pos[0],y:node.pos[1],w:320,h:340},40));n++)node.pos[0]+=370;
    g.beforeChange();g.add(node);
    const old=w.value,values=w.options?.values;
    if(Array.isArray(values)&&!values.includes(path))values.push(path);
    w.value=path;w.callback?.(path);node.onWidgetChanged?.(w.name,path,old,w);
    g.afterChange();g.change();close();canvas.centerOnNode(node);canvas.selectNode(node);
  }

  async function composite(rect,list){
    const owner=board,useOriginal=speed.active;
    const checkBoard=()=>{if(board!==owner)throw Error("画布已切换，已取消合成")};
    list=list.filter(a=>cardOnly(a)&&!isVoice(a)&&a.kind!=="prefix");
    if(!list.length)throw new Error("框内没有可合成的内容");
    const scale=Math.min(8192/Math.max(rect.w,rect.h),Math.sqrt(32000000/(rect.w*rect.h)),Math.max(1,...list.map(o=>(o.width||0)/o.w)));
    const c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(rect.w*scale));c.height=Math.max(1,Math.round(rect.h*scale));
    const ctx=c.getContext("2d");ctx.scale(scale,scale);ctx.translate(-rect.x,-rect.y);
    for(const o of list){
      if(o.path){
        checkBoard();
        if(useOriginal||speed.active){
          await drawSource(ctx,o,url(o),videoExt.test(o.path));
          continue;
        }
        const m=element(o.id).querySelector("img,video");
        if(isImage(o))await m.decode();
        else if(m.readyState<2)throw new Error("请等视频画面加载完成后再截帧");
        ctx.drawImage(m,o.x,o.y,o.w,o.h);
      }else if(o.kind==="stroke"){
        ctx.save();ctx.translate(o.x,o.y);ctx.strokeStyle=o.color;ctx.lineWidth=o.line;ctx.lineJoin=ctx.lineCap="round";
        ctx.stroke(new Path2D("M"+o.pts.map(p=>p.join(" ")).join(" L")));ctx.restore();
      }
    }
    const blob=await new Promise(r=>c.toBlob(r));
    if(!blob)throw new Error("合成失败，请缩小选区");
    checkBoard();
    await importFiles([new File([blob],"canvas-"+Date.now()+".png",{type:"image/png"})]);
  }
  function setMode(m){
    mode.value=m;
    engines.select();
    const a=current();
    if(isImage(a)&&!m.startsWith("txt")){
      const ratio=a.w/a.h;
      const size=$("#size").value,video=m.endsWith("video");
      const dims=size.includes("1344")?[1344,768]:size.includes("1280")?[1280,720]:
        video||size.includes("1152")?[1152,640]:[832,480];
      $("#size").value=ratio<.8?dims.reverse().join("×"):ratio<1.25?(video?"1024×1024":"768×768"):dims.join("×");
    }
    saveDraft();prompt.focus();
  }
  const pending=()=>state.boards.flatMap(b=>b.items.filter(o=>o.kind==="job"&&!o.error).map(o=>({b,o})));
  function jobText(){
    const n=pending().length;
    $("#jobs").textContent=n?n+" 项生成中":"";
  }
  const matchJob=id=>pending().find(({o})=>o.job===id);
  const resultIndex=new Map();
  function resultDetails(b,o){
    const parent=b.items.find(x=>x.id===o.parent);
    return {id:b.id+"/"+o.id,boardId:b.id,itemId:o.id,title:(o.name||parent?.name||modes[o.params?.mode]||nameOf(o))+jobTitle(o),
      summary:o.params?.prompt||"",created:o.completedAt||0,path:o.path,type:o.type,
      width:o.width,height:o.height,video:o.kind==="video"};
  }
  function getCompleted(){
    resultIndex.clear();
    for(const b of state.boards){
      for(const o of b.items.slice().reverse()){
        if(!o.path||!o.params||o.type!=="output"||!["image","video"].includes(o.kind))continue;
        const result=resultDetails(b,o);resultIndex.set(result.id,result);
      }
    }
    for(const r of state.finished||[])if(!resultIndex.has(r.id))resultIndex.set(r.id,r);
    const seen=new Set(),results=[];
    for(const r of resultIndex.values()){
      if(seen.has(r.path))continue;
      seen.add(r.path);
      results.push({...r,board:state.boards.find(b=>b.id===r.boardId)?.title||"历史记录",url:url(r),name:nameOf(r)});
    }
    return results;
  }
  function onResult(action,id){
    const r=resultIndex.get(id);
    if(!r)return notify("未找到这条生成记录");
    if(action==="download")return download(url(r),nameOf(r));
    const target=state.boards.find(b=>b.id===r.boardId)||board;
    if(target!==board)activate(target);
    let item=target.items.find(o=>o.id===r.itemId&&o.path===r.path);
    if(action==="preview")return preview(item||{...r,kind:r.video?"video":"image"});
    if(!item){
      item=mediaItem({path:r.path,type:r.type,width:r.width,height:r.height,completedAt:r.created});
      add(item);
    }
    if(dock.classList.contains("wide"))expandPrompt(false,false);
    selected=new Set([item.id]);mark();fit([item]);save();
  }
  const queueUI=queuePanel({root,api,request,notify,previewMedia:speed.make,getCompleted,onResult,copyButton,active:()=>panel.open&&!!state,
    onInterrupt:id=>{if(matchJob(id))poll()},onDequeue:()=>{if(pending().length)poll()},
    find:id=>{
      const job=matchJob(id);
      if(!job)return null;
      const {b,o}=job,f=b.items.find(v=>v.id===o.parent);
      return {label:(o.batchName||f?.name||modes[o.params.mode])+jobTitle(o),prompt:o.params.prompt,
        summary:b.title+" · "+(o.params.mode.endsWith("video")?durationLabel(timing(o.params).frames,timing(o.params).fps)+" · ":"")+o.params.prompt.slice(0,70)};
    },
    go:id=>{
      const job=matchJob(id);
      if(!job)return;
      if(job.b!==board)activate(job.b);
      if(dock.classList.contains("wide"))expandPrompt(false,false);
      selected=new Set([job.o.id]);mark();fit([job.o]);save();
    }
  });
  const checkTela=telaPreflight(request);
  async function enqueue(graph,prompt_id=uid(),task){
    await checkTela(graph);
    await adaptModels(graph, request);
    const extra_data=task?{infinite_studio:{task_id:task.plan?.taskId||prompt_id,title:(task.title||modes[task.params.mode])+jobTitle(task),...(task.params.sheetActive?{sheet:true}:{}),parts:task.plan?.parts.length||1}}:{};
    const data=await request("/prompt",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:graph,prompt_id,extra_data})});
    if(!data.prompt_id)throw new Error("提交任务时没有收到任务编号");
    return data.prompt_id;
  }
  const joining=new Set();
  const inQueue=(o,b)=>b.items.some(a=>a.kind==="job"&&!a.error&&a.parent===o.id);
  async function combine(source){
    const b=board;
    if(joining.has(source.id)||inQueue(source,b))return notify("这个节点已在合成中");
    joining.add(source.id);
    try{
      const {graph,params,width,height}=joinJob(source,b.items);
      // A card can outlive its file. Report stale references before queueing.
      const rows=sequence(source,b.items);
      for(let start=0;start<rows.length;start+=6){
        const gone=await Promise.all(rows.slice(start,start+6).map(async row=>{
          const r=await api.fetchApi(url(row.video).slice(4),{method:"HEAD",cache:"no-store"});
          return r.status===404?row.name:null;
        }));
        if(gone.some(Boolean))throw Error("找不到视频文件："+gone.filter(Boolean).join("、")+"。请重新连接可用的视频。");
      }
      if(!b.items.includes(source)||JSON.stringify(joinJob(source,b.items).params.paths)!==JSON.stringify(params.paths))
        throw Error("镜头已更改，请确认顺序后重新合成");
      const job=await enqueue(graph,uid(),{params});
      const o={id:uid(),kind:"job",job,params,width,height,parent:source.id,
        x:source.x+source.w+110,y:source.y,w:Math.min(416,408*width/height)};
      o.h=o.w*height/width;
      while(b.items.some(a=>cardOnly(a)&&overlaps(o,a,26)))o.y+=o.h+64;
      if(b===board)remember();
      b.items.push(o);
      if(b===board){selected=new Set([source.id]);sync();fit([source,o])}
      save();poll();notify("视频合一 · 已提交 "+params.paths.length+" 段");
    }catch(err){fail(err)}
    finally{joining.delete(source.id);if(b===board)sync()}
  }
  const batchButtons={images:"batchImages",videos:"batchVideos",missing:"batchMissing"};
  let batchRunning=false;
  const batchReport=document.createElement("details");
  batchReport.id="batchReport";batchReport.hidden=true;
  $("#queueRows").before(batchReport);
  function batchCounts(){
    const tips={
      images:"所有生图节点入队，包括已有图片和历史版本",
      videos:"所有视频生成节点入队，包括已出片和历史版本",
      missing:"只提交当前画布没有视频结果的节点，包括中断和失败的节点"
    };
    for(const [mode,id] of Object.entries(batchButtons)){
      const button=action(id);
      const {targets}=candidates(board.items,mode);
      button.querySelector("b").textContent=targets.length;
      button.title=board.title+" · "+tips[mode]+"。跳过正在运行及排队任务，不含视频合一。";
      button.disabled=batchRunning||!targets.length;
    }
  }
  async function generateBatch(mode){
    if(batchRunning||action("generate").disabled||cleaner.clearing)return;
    if(conflict)return notify("当前画布已在其他页面更新，请先同步");
    const b=board,button=action(batchButtons[mode]),label=button.getAttribute("aria-label");
    batchRunning=true;
    action("generate").disabled=true;
    batchCounts();
    button.classList.add("submitting");
    try{
      const disk=await read();
      if(!writing&&(disk?.revision||null)!==state.revision)return notify("画布已在别处更新，请先同步");
      let started=false;
      const items=b.items;
      const batch=await submitBatch(items,mode,{
        active:()=>b===board&&b.items===items&&panel.open&&!conflict&&!cleaner.clearing,
        progress:(index,total)=>{button.querySelector("b").textContent=index+"/"+total},
        enqueue:async({graph,prepared,name})=>{
          const id=uid();
          try{return await enqueue(graph,id,{...prepared,title:name})}
          catch(err){
            if(err.status&&err.status<500)throw err;
            // A lost response is not a reason to POST a duplicate job.
            const q=await request("/queue");
            if([...q.queue_pending,...q.queue_running].some(row=>row[1]===id))return id;
            if((await request("/history/"+id))[id])return id;
            throw err;
          }
        },
        register:({f,prepared,name},job)=>{
          if(!started&&b===board)remember();
          started=true;
          const {width,height}=prepared,w=Math.min(416,408*width/height);
          const o={id:uid(),kind:"job",job,...prepared,parent:f.id,batchName:name,
            x:f.x+f.w+94,y:f.y,w,h:w*height/width};
          while(b.items.some(a=>cardOnly(a)&&overlaps(o,a,26)))o.y+=o.h+64;
          b.items.push(o);
          save();
        }
      });
      const {added,skipped,issues,stopped}=batch;
      const parts=[label+" · 已入队 "+added];
      if(skipped.done)parts.push("已有视频 "+skipped.done);
      if(skipped.busy)parts.push("已在队列 "+skipped.busy);
      if(issues.length)parts.push("未提交 "+issues.length);
      if(stopped)parts.push("已停止，剩余 "+stopped);
      const summary=parts.join(" · ");
      const heading=document.createElement("summary"),body=document.createElement("div");
      heading.textContent=summary;body.textContent=[b.title,...issues].join("\n");
      batchReport.replaceChildren(heading,body);batchReport.hidden=false;
      batchReport.open=!!issues.length;
      notify(summary+(issues.length?"。打开队列查看原因":""),7000);
    }finally{
      batchRunning=false;
      button.classList.remove("submitting");
      action("generate").disabled=false;
      if(board===b)sync();else batchCounts();
      if(dirty)save();
      poll();queueUI.refresh();
    }
  }
  async function generate(){
    if(batchRunning)return;
    if(isJoin(current()))return combine(current());
    if(!imagePanel.valid())return;
    if(mode.value.endsWith("video")&&!timeValid()){
      secondInput.focus();return notify($("#timingNote").textContent);
    }
    const f=focusFlow(),b=board;
    const d=f?resolveInputs(f,b.items):draft();
    if(d.mode.endsWith("video")&&(!f||d.mode!=="ref2video")&&/[@＠][^\s@＠]*/.test(d.prompt)){
      prompt.focus();return notify("请在提示词里输入 @ 后从列表选择参考图");
    }
    const source=f||(d.mode.startsWith("txt")?null:current());
    if(!d.prompt.trim()){prompt.focus();return notify("先写一句画面描述")}
    if(!f&&!d.mode.startsWith("txt")&&!isImage(source))return notify("请选择一张图片，或选中已接好输入的生成节点");
    if(f&&b.items.some(a=>a.kind==="job"&&a.parent===f.id&&!a.error))return notify("这个镜头正在生成，其他镜头仍可提交");
    if(!d.seed)d.seed=String(crypto.getRandomValues(new Uint32Array(1))[0]);
    const prepared=prepareJob(d,source),{width,height}=prepared;
    // Keep @ aliases in history. Only the submitted prompt gets model-specific references.
    let submission=prepared;
    if(d.mode==="img2img"){
      const refs=editorRefs();
      const params={...prepared.params,prompt:redrawPrompt(d.prompt,refs,d.mentions,d.imageModel)};
      if(d.promptPrefix)params.promptPrefix=redrawPrompt(d.promptPrefix,refs,d.mentions,d.imageModel);
      submission={...prepared,params};
    }
    const graph=taskGraph(submission);
    if(action("generate").disabled)return;
    action("generate").disabled=true;
    try{
      const job=await enqueue(graph,uid(),{...prepared,title:f?.name});
      const o={id:uid(),kind:"job",job,...prepared,parent:source?.id,w:Math.min(416,408*width/height)};
      o.h=o.w*height/width;
      if(b===board){
        if(source)o.x=source.x+source.w+94,o.y=source.y;
        else o.x=b.view.x-o.w/2,o.y=b.view.y-o.h/2;
        while(b.items.some(a=>cardOnly(a)&&overlaps(o,a,26)))o.y+=o.h+64;
        remember();b.items.push(o);
        if(!f){selected=new Set([o.id]);fit(source?[source,o]:[o])}
        else if(b.view.autoFit)fit();
        sync();
      }else{
        const cards=b.items.filter(cardOnly);o.x=0;o.y=cards.length?Math.max(...cards.map(a=>a.y+a.h))+64:0;
        b.items.push(o);
      }
      save();poll();notify(o.plan?"已整条入队 · "+o.plan.parts.length+" 段连续生成并合并":isSceneViews(prepared.params)?"场景四视图已入队 · 三个方向分开重绘":prepared.params.sheetActive?"四视角已入队 · 完成后合成一张设定图":"已提交本机 ComfyUI 队列");
    }finally{action("generate").disabled=false}
  }
  function completeJob(b,o,itemList){
    const i=b.items.indexOf(o);
    if(i<0)return;
    b.items.splice(i,1,...itemList);
    if(board===b){
      // Only replace the matching pending job inside undo snapshots.
      for(const stack of [undo,redo])stack.forEach((s,i)=>{
        stack[i]=changes.replaceJob(s,o.id,itemList);
      });
      sync();
    }
    save();
  }
  function failedJob(b,o,why){
    const error=String(why);
    completeJob(b,o,[{...o,error}]);
    notify("生成未完成 · "+error+(o.plan?" · 选中任务卡可继续生成":""),7000);
  }
  // Store the next UUID before sending. If the response is lost, look that
  // UUID up in the queue/history instead of submitting the same segment twice.
  async function continueJob(b,o,plan){
    const submit=async()=>{
      if(conflict||!b.items.includes(o))return;
      if(!writing){
        const disk=await read();
        if((disk?.revision||null)!==state.revision&&!writing){
          conflict=true;saved.textContent="有其他页面改动";
          notify("另一个页面已更新画布，当前页面暂停续接，请刷新后查看",10000);
          return;
        }
      }
      if(!b.items.includes(o))return;
      const next={...o,job:uid(),plan};
      delete next.error;
      let graph;
      try{
        if(plan.taskId){
          const result=await request("/infinite-studio/checkpoints/"+encodeURIComponent(plan.taskId));
          next.plan={...plan,completed:Math.min(result.completed,plan.parts.length)};
        }
        graph=taskGraph(next);
      }
      catch(e){failedJob(b,o,e.message);return}
      completeJob(b,o,[next]);
      await flush();
      if(conflict||!b.items.includes(next))return;
      try{
        const id=await enqueue(graph,next.job,next);
        if(id!==next.job)completeJob(b,next,[{...next,job:id}]);
      }catch(e){
        if(e.status)failedJob(b,next,e.message);
        else notify("提交结果待确认，正在检查本机队列…");
      }
    };
    const locks=window.navigator.locks;
    if(locks)await locks.request("InfiniteStudio.advance."+o.id,submit);
    else await submit();
  }
  async function poll(){
    if(polling)return;
    polling=true;
    try{
      const jobs=pending();
      if(!jobs.length)return;
      const queue=await request("/queue");
      queue.queue_pending=sortQueue(queue.queue_pending);
      queueUI.display(queue);
      for(const {b,o} of jobs){
        const status=element(o.id)?.querySelector("p");
        const wait=queue.queue_pending.findIndex(x=>x[1]===o.job);
        if(wait>=0 || queue.queue_running.some(x=>x[1]===o.job)){
          let title=jobTitle(o);
          if(o.plan?.taskId&&wait<0){
            const {completed}=await request("/infinite-studio/checkpoints/"+encodeURIComponent(o.plan.taskId)).catch(()=>({}));
            if(Number.isInteger(completed)){
              queueUI.checkpoint(o.job,completed);
              title=jobTitle({params:o.params})+(completed>=o.plan.parts.length?" · 正在合并":" · 第 "+(completed+1)+"/"+o.plan.parts.length+" 段");
            }
          }
          if(status)status.textContent=modes[o.params.mode]+title+(wait>=0?" · 排队 "+(wait+1):queueUI.isStopping(o.job)?" · 正在中断…":" · 正在生成");
          continue;
        }
        const h=(await request("/history/"+encodeURIComponent(o.job)))[o.job];
        if(!b.items.includes(o))continue;
        if(queueUI.takeRemoved(o.job)&&!h){completeJob(b,o,[]);continue}
        if(h?.status?.messages?.some(m=>m[0]==="execution_interrupted")){
          completeJob(b,o,[{...o,error:"已中断"}]);
          notify("任务已中断"+(o.plan?" · 选中任务卡可继续生成":""));
          continue;
        }
        const nodes=h?.outputs||{};
        const savedNodes=nodes[8]||nodes[9]?[nodes[8],nodes[9]].filter(Boolean):Object.values(nodes);
        let outputs=savedNodes.flatMap(x=>x.images||x.videos||x.gifs||[]).filter(x=>x.type==="output"&&mediaExt.test(x.filename));
        if(!h||h.status?.status_str==="error"||!outputs.length){
          const err=h?.status?.messages?.find(m=>m[0]==="execution_error")?.[1];
          const msg=telaErrorMessage(err?.exception_message) || (h?"生成已中止或没有输出":"任务记录不可用，请查看素材库");
          failedJob(b,o,msg);continue;
        }
        if(o.plan&&!o.plan.taskId){
          const video=outputs.find(x=>videoExt.test(x.filename));
          if(!video){failedJob(b,o,"此段未生成视频");continue}
          const {parts,videos}=o.plan;
          if(videos.length<parts.length){
            const tail=outputs.find(x=>!videoExt.test(x.filename));
            if(!tail){failedJob(b,o,"此段缺少尾帧，无法续接");continue}
            await continueJob(b,o,{parts,videos:[...videos,video],tail});
            continue;
          }
          outputs=[video,o.plan.tail];
        }
        outputs.sort((a,b)=>Number(videoExt.test(b.filename))-Number(videoExt.test(a.filename)));
        const result=outputs.map((x,i)=>{
          const a=mediaItem({path:[x.subfolder,x.filename].filter(Boolean).join("/").replaceAll("\\","/"),type:"output",width:o.width,height:o.height});
          a.x=o.x+i*(o.w+70);a.y=o.y;a.w=o.w;a.h=o.h;a.parent=i?o.id:o.parent;
          if(!i){
            a.id=o.id;a.params=o.params;
            if(o.params.mode==="join"){a.duration=x.metadata?.duration||o.params.seconds;a.name="视频合一 · "+o.params.paths.length+" 段"}
            a.completedAt=h.status?.messages?.find(m=>m[0]==="execution_success")?.[1]?.timestamp||Date.now();
            const record=resultDetails(b,a);
            state.finished=[record,...(state.finished||[]).filter(x=>x.id!==record.id)].slice(0,250);
          }
          else while(b.items.some(v=>cardOnly(v)&&overlaps(v,a,25)))a.y+=a.h+65;
          return a;
        });
        completeJob(b,o,result);
        if(board===b && panel.open && b.view.autoFit)fit();
        else if(board===b && panel.open && selected.has(o.id) && result.length>1){
          const parent=b.items.find(x=>x.id===o.parent);
          fit(parent?[parent,...result]:result);
        }
        notify(modes[o.params.mode]+"已完成 · "+b.title);
        if(!aside.hidden&&tab==="output")refresh().catch(fail);
      }
      jobText();
    }catch(e){$("#jobs").textContent="等待服务连接…"}
    finally{
      polling=false;
      if(pending().length)setTimeout(poll,3000);
    }
  }
  function box(a,b){return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)}}
  function pointerDown(e){
    if(e.button===2||drag)return;
    $("#addMenu").hidden=true;
    const port=e.target.closest(".port");
    if(port&&tool==="pointer"&&!space&&e.button===0){wireStart(e,port);return}
    if(e.target.closest("button,audio"))return;
    if(e.target.closest(".prefix textarea")&&e.button===0&&tool==="pointer"&&!space&&e.shiftKey)return;
    if(e.button===0&&tool==="pointer"&&!space&&!e.shiftKey&&e.target.closest(".job p,.flow-copy,.prefix textarea")){
      const id=e.target.closest(".item").dataset.id;
      if(current()?.id!==id){selected=new Set([id]);mark()}
      return;
    }
    e.preventDefault();
    main.focus({preventScroll:true});
    const p=local(e),a=point(p),id=e.target.closest(".item")?.dataset.id;
    const pan=space||e.button===1||tool==="hand";
    if(!pan&&tool==="pointer"&&!e.shiftKey&&e.target.closest(".caption span")&&findItem(id)?.path){
      selected=new Set([id]);mark();return;
    }
    const op=pan?"pan":tool!=="pointer"?tool:id?(e.target.closest(".handle")?"size":"move"):"box";
    if(op==="move"||op==="size"){
      if(e.shiftKey&&selected.has(id)){selected.delete(id);mark();return}
      if(!selected.has(id)){if(!e.shiftKey)selected.clear();selected.add(id)}
      mark();
    }
    if(op==="box"&&!e.shiftKey){selected.clear();mark()}
    drag={op,id,p,a,start:{...board.view},play:!!e.target.closest(".play"),saved:[...selected],orig:chosen().map(o=>({...o})),points:[[a.x,a.y]],pointer:e.pointerId};
    if(op==="move"||op==="size"){
      const nodes=new Map(all(".item").map(el=>[el.dataset.id,el]));
      drag.targets=chosen().map((item,i)=>({item,orig:drag.orig[i],el:nodes.get(item.id)}));
    }
    (e.target.closest(".item") || main).setPointerCapture(e.pointerId);
    main.classList.toggle("panning",pan);
  }
  function pointerMove(e){
    const d=drag;
    if(!d||e.pointerId!==d.pointer)return;
    if(d.op==="wire"){wireMove(e);return}
    const p=local(e),a=point(p),dx=a.x-d.a.x,dy=a.y-d.a.y;
    if(!d.moved&&Math.abs(p.x-d.p.x)+Math.abs(p.y-d.p.y)<3)return;
    if(!d.moved&&["move","size"].includes(d.op))remember();
    if(d.op!=="box")board.view.autoFit=false;
    d.moved=true;
    switch(d.op){
      case "pan":
        board.view.x=d.start.x-(p.x-d.p.x)/d.start.z;board.view.y=d.start.y-(p.y-d.p.y)/d.start.z;moveView();break;
      case "move":case "size":
        for(const {item:o,orig,el} of d.targets){
          if(!el?.isConnected)continue;
          if(d.op==="move"){o.x=orig.x+dx;o.y=orig.y+dy}
          else if(o.id===d.id){
            if(o.kind==="prefix"){o.w=Math.max(268,orig.w+dx);o.h=Math.max(128,orig.h+dy)}
            else{o.w=Math.max(40,orig.w+dx);o.h=o.w*orig.h/orig.w}
          }
          position(el,o);
        }
        memos.schedule();moveWires();break;
      case "box":case "crop":
        $("#rubber").hidden=false;position($("#rubber"),box(d.p,p));
        if(d.op==="box"){
          const rect=box(d.a,a),next=new Set([...d.saved,...board.items.filter(o=>cardOnly(o)&&overlaps(o,rect)).map(o=>o.id)]);
          if(next.size!==selected.size||[...next].some(id=>!selected.has(id))){selected=next;mark()}
        }
        break;
      case "pen":{
        d.points.push([a.x,a.y]);
        const stroke={w:1,h:1,pts:d.points,color:$("#color").value,line:Number($("#line").value)};
        const svg=strokeShape(stroke);svg.id="sketch";$("#sketch")?.remove();world.append(svg);break;
      }
    }
  }
  function pointerUp(e){
    if(!drag||drag.pointer!==e.pointerId)return;
    if(drag.op==="wire"){finishWire(e);return}
    const d=drag;drag=null;main.classList.remove("panning");$("#rubber").hidden=true;$("#sketch")?.remove();
    if(main.hasPointerCapture(e.pointerId))main.releasePointerCapture(e.pointerId);
    if(!d.moved&&d.op==="move"&&d.play&&e.type==="pointerup"){
      const video=board.items.find(o=>o.id===d.id);
      if(video){selected=new Set([d.id]);mark();preview(video)}
    }else if(d.op==="pen"&&d.moved){
      const line=Number($("#line").value),pts=d.points;
      const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs)-line,y=Math.min(...ys)-line;
      remember();
      board.items.push({id:uid(),kind:"stroke",x,y,w:Math.max(...xs)-x+line,h:Math.max(...ys)-y+line,line,color:$("#color").value,pts:pts.map(([u,v])=>[+(u-x).toFixed(2),+(v-y).toFixed(2)])});
      selected.clear();sync();save();
    }else if(d.op==="crop"&&d.moved&&e.type==="pointerup"){
      const r=box(d.a,point(local(e)));selectTool("pointer");
      if(r.w>1&&r.h>1)composite(r,board.items.filter(o=>cardOnly(o)&&o.kind!=="job"&&overlaps(o,r))).catch(fail);
    }else if(d.moved&&d.op==="pan"&&speed.active){
      view();save(true);
    }else if(d.moved&&d.op==="move"&&speed.active){
      // Moving an item only changes position. Its DOM and drag paths are live.
      if(wireFrame){cancelAnimationFrame(wireFrame);paintMovedWires()}
      action("undo").disabled=!undo.length;action("redo").disabled=!redo.length;
      speed.refresh();save();
    }else if(d.moved&&d.op!=="box"){sync();save()}
  }
  main.onpointerdown=pointerDown;main.onpointermove=pointerMove;
  main.onpointerup=main.onpointercancel=pointerUp;
  main.ondblclick=e=>{
    if(tool!=="pointer"||space||e.target.closest("button,audio,textarea"))return;
    const target=root.elementFromPoint(e.clientX,e.clientY);
    const o=board.items.find(o=>o.id===target?.closest(".item")?.dataset.id);
    if(o?.path){selected=new Set([o.id]);mark();if(target.closest(".caption span"))renameCard(o);else preview(o)}
    else if(o?.kind==="tts")editTts(o);
    else if(o?.kind==="prefix")element(o.id).querySelector("textarea").focus({preventScroll:true});
    else if(o?.kind==="flow"){selected=new Set([o.id]);mark();prompt.focus()}
    else if(o?.kind==="slot")chooseFile(o.id);
  };
  main.onwheel=e=>{
    if(e.target.closest(".prefix textarea")&&!e.ctrlKey)return;
    const scrollable=e.target.closest(".job.error p,.flow .flow-copy,.join-list");
    if(scrollable&&!e.ctrlKey&&scrollable.scrollHeight>scrollable.clientHeight)return;
    e.preventDefault();
    if(!drag)zoom(board.view.z*Math.exp(-clamp(e.deltaY,-300,300)*.0015),local(e));
  };
  const assetMenu=$("#assetMenu");
  panel.addEventListener("pointerdown",e=>{if(!assetMenu.contains(e.target))assetMenu.hidden=true},true);
  main.oncontextmenu=e=>{
    if(e.target.closest(".job p,.flow-copy,.prefix textarea"))return;
    e.preventDefault();
    const o=findItem(e.target.closest(".item")?.dataset.id);
    if(!o?.path||drag)return;
    selected=new Set([o.id]);mark();main.focus({preventScroll:true});
    $("#addMenu").hidden=true;
    action("assetTags").hidden=!isImage(o);
    assetMenu.hidden=false;
    assetMenu.style.left=Math.max(5,Math.min(e.clientX,innerWidth-assetMenu.offsetWidth-8))+"px";
    assetMenu.style.top=Math.max(5,Math.min(e.clientY,innerHeight-assetMenu.offsetHeight-8))+"px";
  };
  main.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect="copy";main.classList.add("dragover")};
  main.ondragleave=e=>{if(!main.contains(e.relatedTarget))main.classList.remove("dragover")};
  main.ondrop=e=>{
    e.preventDefault();main.classList.remove("dragover");
    const p=point(local(e)),data=e.dataTransfer.getData("application/x-infinite-asset");
    const t=findItem(e.target.closest(".item")?.dataset.id);
    const slot=t?.kind==="slot"?t.id:null;
    if(data!==""&&library[data]){
      if(slot){try{fillSource(slot,mediaItem(library[data]))}catch(err){fail(err)}}
      else add(mediaItem(library[data]),p);
    }else if(e.dataTransfer.files.length)importFiles(e.dataTransfer.files,p,slot).catch(fail);
  };

  const shade=$("#shade"),dialog=$("#shade > section");
  let previewItem=null,cleanup=null,tagDialog=null;
  function editImageTags(item){
    if(!isImage(item)||!shade.hidden)return;
    const owner=board,target=resources.tagTarget(item);
    if(!target)return;
    dialog.replaceChildren();
    tagDialog=installTagEditor(dialog,(id,tags)=>{
      dismiss();
      if(board!==owner||findItem(id)!==item)return;
      setImageTags(id,tags);resources.refresh();
    },dismiss);
    cleanup=()=>{tagDialog.close();tagDialog=null};
    const head=dialog.querySelector(".rnEditorHead");
    head.insertAdjacentHTML("beforeend",btn("dismiss","close","关闭标签编辑"));
    if(item.path)head.after(makeMedia(item));
    shade.hidden=false;
    tagDialog.open(target.row,null,target.known);
  }
  function dismiss(){
    cleanup?.();cleanup=null;previewItem=null;
    shade.hidden=true;dialog.replaceChildren();main.focus({preventScroll:true});
  }
  function popup(title,html){
    dialog.innerHTML='<div class="row"><strong></strong><span class="fill"></span>'+btn("dismiss","close","关闭窗口")+'</div>'+html;
    dialog.querySelector("strong").textContent=title;
    dialog.querySelector("[data-do=dismiss]").before(copyButton(()=>dialogText(dialog),"复制对话框文字","复制文字"));
    shade.hidden=false;
  }
  function edit(kind,o,at){
    const prefix=kind==="prefix";
    popup(prefix?"前缀提示词":kind==="rename"?"画布名称":"新建画布",
      (prefix?'<textarea id="edit" class="prefixEditor" aria-label="前缀提示词" placeholder="写下共用的风格、光线或画面要求…" spellcheck="false"></textarea>':'<input id="edit" maxlength="70" aria-label="画布名">')+
      '<div class="row"><span class="fill"></span>'+btn("dismiss","","取消","取消")+btn("ok","check","确认","确定")+'</div>');
    const field=$("#edit");
    field.value=prefix?o?.text||"":kind==="rename"?board.title:"画布 "+(state.boards.length+1);
    field.focus();if(!prefix)field.select();
    action("ok").onclick=()=>{
      const text=prefix?field.value:field.value.trim();if(!prefix&&!text)return;
      if(prefix&&text===o.text)return dismiss();
      dismiss();
      if(kind==="rename"){board.title=text;sync();save()}
      else if(kind==="new"){const b=fresh(text);state.boards.push(b);activate(b);save()}
      else if(o){remember();o.text=text;sync();save()}
    };
    field.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing&&(!prefix||e.ctrlKey)){e.preventDefault();action("ok").click()}};
  }
  function watchReel(o,m){
    const info=dialog.querySelector("small"),refresh=action("reelRefresh");
    const controller=new AbortController(),signal=controller.signal;
    let current=null,pending=null,checking=null,loading=false;
    const duration=()=>Number.isFinite(m.duration)?m.duration:0;
    const label=meta=>{
      const seconds=meta?.seconds||duration();
      return [(meta?.last?"已合并至 "+meta.last:"连续播放"),seconds?+seconds.toFixed(2)+" 秒":""].filter(Boolean).join(" · ");
    };
    function describe(){
      info.textContent=pending?label(pending)+(m.paused?" · 可刷新续看":" · 片尾更新"):label(current);
    }
    function loadLatest(){
      if(loading||signal.aborted)return;
      const position=m.currentTime,play=m.ended||!m.paused||!!m.error,rate=m.playbackRate;
      if(pending)current=pending;
      pending=null;loading=true;refresh.disabled=true;
      info.textContent="正在读取最新合并视频…";
      m.onloadedmetadata=()=>{
        if(signal.aborted)return;
        loading=false;refresh.disabled=false;
        m.playbackRate=rate;
        const more=duration()>position+.05;
        m.currentTime=more?position:0;
        describe();
        if(play&&more)m.play().catch(()=>{if(!signal.aborted)info.textContent=label(current)+" · 点击播放继续"});
      };
      m.src=url(o);
    }
    function check(){
      if(checking)return checking;
      checking=reelStatus(o,signal).then(meta=>{
        if(signal.aborted)return;
        if(!current&&(!duration()||!(meta.seconds>duration()+.1)))current=meta;
        pending=meta.version===current?.version?null:meta;
        if(!loading&&!m.error)describe();
      }).catch(()=>{
        if(!signal.aborted&&!loading&&!m.error)info.textContent=label(current)+" · 可手动刷新";
      }).finally(()=>{checking=null});
      return checking;
    }
    refresh.onclick=async()=>{
      if(loading)return;
      refresh.disabled=true;await check();
      if(signal.aborted||loading)return;
      refresh.disabled=false;
      if(!m.paused&&!m.ended&&!m.error){
        if(!pending)info.textContent=label(current)+" · 播放中，可暂停后刷新";
        return;
      }
      loadLatest();
    };
    m.onerror=()=>{
      if(signal.aborted)return;
      loading=false;refresh.disabled=false;
      info.textContent="合并视频暂不可用，请稍后刷新续看";
    };
    m.onloadedmetadata=describe;
    m.onplay=m.onpause=()=>{if(!loading&&!m.error&&!signal.aborted)describe()};
    m.onended=async()=>{
      await check();
      if(!signal.aborted&&m.ended&&pending&&(!pending.seconds||pending.seconds>duration()+.05))loadLatest();
    };
    check();
    const timer=setInterval(()=>{if(!document.hidden&&!loading)check()},15000);
    cleanup=()=>{
      controller.abort();clearInterval(timer);
      m.pause();m.removeAttribute("src");m.load();
    };
  }
  function preview(o){
    previewItem=o;
    popup(o.name||nameOf(o),'<div id="preview"></div><div class="row"><small></small><span class="fill"></span>'+
      (isReel(o)?btn("reelRefresh","refresh","暂停后刷新续看，播放中将在片尾自动更新","刷新续看"):"")+
      (o.kind!=="video"?"":btn("capture","pic","提取当前帧","截取当前帧"))+btn("download","download","下载原文件","下载")+'</div>');
    const m=makeMedia(o,true);
    $("#preview").append(m);
    dialog.querySelector("small").textContent=isVoice(o)?"录音素材"+(o.seconds?" · "+o.seconds.toFixed(1)+" 秒":""):(o.width||"")+" × "+(o.height||"");
    if(isVoice(o)){m.play().catch(()=>{});cleanup=()=>m.pause()}
    if(o.kind==="video"){
      if(isReel(o))watchReel(o,m);
      else cleanup=()=>{m.pause();m.removeAttribute("src");m.load()};
      m.play().catch(()=>{});
      action("capture").onclick=run(async()=>{
        const c=document.createElement("canvas");c.width=m.videoWidth;c.height=m.videoHeight;
        c.getContext("2d").drawImage(m,0,0);const blob=await new Promise(r=>c.toBlob(r));
        if(!blob)throw new Error("请等视频加载完成");
        dismiss();await importFiles([new File([blob],"frame-"+Date.now()+".png",{type:"image/png"})]);
      });
    }
  }
  function activate(b){
    memos.reset();
    board=b;state.active=b.id;undo=[];redo=[];selected.clear();
    recoverSamples(b);
    editingFlow=null;assetTarget=null;fileTarget=null;$("#addMenu").hidden=true;
    fillDraft(b.draft);selectTool("pointer");sync();
    if(b.view.autoFit!==false)fit();
  }
  function boards(){
    const el=$("#boards");el.hidden=!el.hidden;
    el.innerHTML=btn("new","plus","新建空白画布","新建画布")+
      btn("exampleZh","prefix","新建中文示例画布，不提交任务","示例 · 雨巷茶馆")+
      btn("exampleEn","prefix","Create an English example board without rendering","Example · Rainy Teahouse")+"<hr>";
    for(const b of state.boards){
      const pick=document.createElement("button");pick.textContent=b.title+" · "+b.items.filter(cardOnly).length;
      pick.classList.toggle("active",b===board);
      pick.onclick=()=>{el.hidden=true;if(b!==board){activate(b);save()}};
      el.append(cleaner.row(b,pick,icon("trash")));
    }
    el.insertAdjacentHTML("beforeend","<hr>"+btn("backup","download","备份全部画布布局","备份布局 JSON")+
      btn("clearBoard","trash","清空当前画布","清空当前画布…"));
  }
  const cleaner=boardCleaner({
    root,request,notify,flush,current:()=>({state,board}),
    ready:()=>!writing&&!conflict,changed:()=>dirty,
    busy:target=>joining.size||action("generate").disabled||pending().some(job=>job.b===target),
    applied(next,restoreActive){
      speed.clear();
      if(dirty||restoreActive)save();
      else {localStorage.removeItem(backupKey);saved.textContent="已保存"}
      resultIndex.clear();queueUI.hide();toggleLibrary(false);
      lastLoad++;library=[];$("#grid").replaceChildren();
      if(next!==board)activate(next);
      else jobText();
    }
  });
  function download(src,name){
    const link=document.createElement("a");link.href=src;link.download=name;
    link.click();
  }
  async function perform(id){
    const o=current();
    switch(id){
      case "boards":return boards();
      case "clearBoard":return cleaner.show();
      case "reel":{
        const reel=board.items.find(isReel);
        if(reel)return preview(reel);
        return;
      }
      case "batchVideos":return generateBatch("videos");
      case "batchImages":return generateBatch("images");
      case "batchMissing":return generateBatch("missing");
      case "queue":return queueUI.toggle();
      case "reloadQueue":return queueUI.refresh();
      case "queueClose":return queueUI.hide();
      case "mention":return mention.open();
      case "audioPanel":return sounds();
      case "cast":
        $("#addMenu").hidden=true;
        cleanup=openCast({board,initial:o,dialog,popup,dismiss,upload,voiceItem,url,place,remember,sync,save,notify});return;
      case "voiceCard":return sounds(o,true);
      case "newTts":{
        $("#addMenu").hidden=true;
        const node={kind:"tts",id:uid(),name:"中文对白",w:425,h:220,
          tts:{input:"",voice:"ryan",language:"Chinese",instructions:"清晰自然的普通话，语气真诚。",seed:94831}};
        add(node);return editTts(node);
      }
      case "editTts":if(o?.kind==="tts")return editTts(o);break;
      case "addVoice":return sounds(null,true);
      case "organize":{
        const cards=board.items.filter(cardOnly);
        if(!cards.length)return notify("画布上还没有素材");
        remember();
        if(dock.classList.contains("wide"))expandPrompt(false,false);
        selected.clear();organizeCanvas(cards);state.links=true;
        sync();fit();save();main.focus({preventScroll:true});return notify("已按连线整理 "+cards.length+" 张卡片 · Ctrl + Z 可撤销");
      }
      case "exampleZh":case "exampleEn":return openExample(id==="exampleEn"?"en":"zh");
      case "shared":return openTemplate();
      case "joinClips":return addJoin(chosen());
      case "addNode":if(!$("#addMenu").hidden){$("#addMenu").hidden=true;return}return showAdd(null,chosen().filter(o=>sourceOK(o)||videoSource(o)));
      case "pick":return chooseFile(o.id);
      case "pickAsset":assetTarget=o.id;toggleLibrary(true);return notify("点选一张图片，填入当前图位");
      case "assetTags":case "imageTags":
        assetMenu.hidden=true;return editImageTags(o);
      case "assetPreview":case "assetRename":
        assetMenu.hidden=true;
        if(o?.path)return id==="assetRename"?renameCard(o):preview(o);
        return;
      case "label":return renameCard(o);
      case "branch":return duplicate();
      case "multi":return newNode("ref2video",chosen(),null);
      case "rename":case "new":return edit(id);
      case "backup":{
        const src=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));
        download(src,"InfiniteStudio-"+Date.now()+".json");setTimeout(()=>URL.revokeObjectURL(src),5000);return;
      }
      case "exit":return close();
      case "assets":case "library":case "hide":return toggleLibrary(id==="library"||aside.hidden);
      case "refresh":return refresh();
      case "more":return refresh(tab,true);
      case "input":case "output":$("#search").value="";return refresh(id);
      case "pointer":case "hand":case "pen":case "crop":return selectTool(id);
      case "link":state.links=!state.links;links();return save();
      case "prefix":{
        if(dock.classList.contains("wide"))expandPrompt(false,false);
        const card={id:uid(),kind:"prefix",text:"",w:368,h:208};
        add(card);
        element(card.id).querySelector("textarea").focus({preventScroll:true});return;
      }
      case "editPrefix":return edit("prefix",o);
      case "note":return memos.toolbar();
      case "nodeMemo":$("#addMenu").hidden=true;return memos.toggleCurrent(o);
      case "undo":return history(undo,redo);
      case "redo":return history(redo,undo);
      case "upload":case "browse":return chooseFile(null);
      case "fastMode":if(!drag){speed.toggle();links()}return;
      case "map":$("#map").hidden=!$("#map").hidden;action("map").classList.toggle("active",!$("#map").hidden);drawMap();return;
      case "fit":fit();return save();
      case "plus":return zoom(board.view.z*1.25);
      case "minus":return zoom(board.view.z/1.25);
      case "actual":return zoom(1);
      case "tidy":{
        const list=selected.size>1?chosen():board.items.filter(cardOnly);
        if(!list.length)return;
        remember();const origin=bounds(list);arrange(list);
        for(const a of list){a.x+=origin.x;a.y+=origin.y}
        fit(list);sync();return save();
      }
      case "expandPrompt":return expandPrompt(!dock.classList.contains("wide"));
      case "options":$("#settings").hidden=!$("#settings").hidden;$("#settings").scrollTop=0;return;
      case "retryPart":if(o?.plan&&o.error){await continueJob(board,o,o.plan);poll()}return;
      case "generate":return generate();
      case "remix":return setMode("img2img");
      case "animate":return setMode("img2video");
      case "reference":return setMode("ref2video");
      case "reuse":fillDraft(o.params);saveDraft();prompt.focus();return;
      case "preview":case "grab":return preview(o);
      case "download":return download(url(o),nameOf(o));
      case "duplicate":return duplicate();
      case "delete":return remove();
      case "merge":return composite(bounds(chosen()),chosen().filter(a=>a.kind!=="job"));
      case "send":return sendNode(o);
      case "dismiss":return dismiss();
      case "help":return popup("画布操作",
        "<p>右侧「资源导航」按当前画布列出素材、节点和备注。按 Ctrl + F 搜索名称，点击结果定位。点右上角收起，用右侧「资源」再次展开。</p>"+
        "<p>选中图片点「标签」，也可右键点「编辑标签」或点导航里的标签图标。可多选角色、道具、场景或输入自定义标签。可在「图片」页点标签筛选，也能搜索 #角色 陆川 或 #角色 #夜景。</p>"+
        "<p>点节点右上角的便签图标，或选中节点按 N，在旁边查看和编辑备注。备注框、文字和连线跟随画布缩放和平移。拖动标题栏调整位置，双击标题栏重新定位。备注不会送入生成。左侧便签按钮可查看未绑定的旧记录。</p>"+
        "<p>「一键图片生成」和「一键视频生成」会提交本画布同类节点，包括已有结果和旧版。「仅生成未出片」只提交还没有视频结果卡的镜头。三者均跳过已在队列的节点，视频合一仍需单独点击。提交失败的原因可在队列里查看。</p>"+
        "<p>图片节点点「详细参数」可调整采样、重绘、负面提示词等。图生图选择「场景四视图」后，分别调整右侧、背面、左侧的重绘强度及方向描述。左上保留参考图，其余方向由模型推断。</p>"+
        "<p>文生图和图生图的提示词框上方可以选「老版 · INT8 + FP8」或「新版 · 双 BF16」。新节点和以前没有选择的节点默认用老版。四视角也使用所选模型，每个节点单独记住选择。</p>"+
        "<p>点左侧「＋」→「前缀提示词」，在蓝色卡片里输入共用文字，也可点「放大编辑」。从右侧 + 拉线到一个或多个生成节点。多条前缀按连线顺序排在节点正文之前，可在下方用 ‹ › 调整。双击蓝线只断开这条连接，已入队任务不受影响。</p>"+
        "<p>从图片右侧的 + 拖到生成节点，可共享素材。拖到空白处新建分支。双击输入线断开。选节点后，在底部调整顺序、填写提示词。参考图生视频可接 1 至 9 张图，图生视频接首帧和可选尾帧。</p>"+
        "<p>图生图里输入 @ 选底图，点击缩略图可更换。一个图生图节点只用一张底图，换图会更新该节点的所有底图引用。双击素材标题或按 F2 改名。弹窗内选中文字按 Ctrl + C，或点「复制文字」。</p>"+
        "<p>在文生图或图生图里选择「四视角设定图」，或在自动布局下写「左边面部特写，右边正面、侧面、背面全身图」。图生图请指定底图为正面头像或正面全身。特写与正面共用脸部图像，侧面和背面按描述生成。8K 采用 2 倍放大。</p>"+
        "<p>在「角色音色库」为同名角色图统一绑定声音，紫色虚线代表自动跟随，双击仅本镜关闭。手动指定优先，未绑定时由 MiniMax H3 自动生成音色。点左侧麦克风录制或导入录音，从录音卡右侧 + 拖到视频节点。文生视频和图生视频可接一条录音。参考图生视频中可直接拖到镜头内人物缩略图，或在下方选择录音对应的角色，最多 3 个。双击紫色实线断开单镜指定，自动跟随音色库。音色与背景音乐可分开设置。</p>"+
        "<p>输入总时长 1 至 30 秒，支持小数。帧数根据时长和帧率自动计算。15 秒以内一次生成，超过 15 秒自动分段并合并。提示词上方可切换 H3 模型。老版融合 INT8 默认 8 步。剪枝 BF16 和原版双 BF16 默认 14 步，生成设置可切换 10 步预览或 20 步完整采样。视频细节可选清晰、轻柔或关闭。成片音轨选择静音会跳过原声和混音。</p>"+
        "<p>「队列」里能看到实际采样步数与估算总进度，长视频会标明当前片段和合成阶段。可调整等待顺序，或切到「已完成」找作品。点「强制中断」再点「确认中断」可停止运行。中断或失败的多段任务可选中卡片点「继续生成」。Shift + F 整理全部卡片。</p>"+
        "<dl><dt>滚轮 / F</dt><dd>以指针为中心缩放 / 查看全部</dd><dt>按住空格拖动</dt><dd>平移画布，也可以使用中键</dd><dt>V / H / B / C</dt><dd>选择、抓手、画笔、框选合成</dd>"+
        "<dt>拖动空白处</dt><dd>框选，按 Shift 追加选择</dd><dt>双击</dt><dd>预览素材</dd><dt>Ctrl + V</dt><dd>粘贴剪贴板中的图片</dd>"+
        "<dt>Ctrl + D / Delete</dt><dd>复制 / 从画布移除</dd><dt>Ctrl + Z / Y</dt><dd>撤销 / 重做</dd><dt>Ctrl + Enter</dt><dd>提交生成任务</dd></dl>"+
        "<p>选中图片可重绘、生成视频或送到工作流。合成会使用视频当前显示的画面。画布保存布局与文件引用，移除卡片不会删除原文件。</p>");
    }
  }
  panel.addEventListener("click",e=>{
    const id=e.target.closest("[data-do]")?.dataset.do;
    const item=findItem(e.target.closest(".item")?.dataset.id);
    if(e.target.closest(".slotPick"))return chooseFile(item.id);
    if(e.target.closest(".flow-quality")){
      const box=$("#settings"),close=current()===item&&!box.hidden;
      selected=new Set([item.id]);mark();box.hidden=close;
      if(!close)box.scrollTop=0;
      return;
    }
    if(e.target.closest(".flow-run")){
      selected=new Set([item.id]);mark();generate().catch(fail);return;
    }
    const kind=e.target.closest("[data-kind]")?.dataset.kind;
    if(kind){
      $("#addMenu").hidden=true;
      if(kind==="join")return addJoin(menuSource.map(findItem).filter(Boolean),menuAt);
      try{newNode(kind,menuSource.map(findItem).filter(sourceOK),menuAt)}catch(err){fail(err)}
      return;
    }
    if(id!=="addNode"&&!e.target.closest("main"))$("#addMenu").hidden=true;
    if(id!=="boards"&&!e.target.closest("#boards")||id==="new"||id==="backup")$("#boards").hidden=true;
    if(id!=="options"&&!e.target.closest("#settings"))$("#settings").hidden=true;
    if(e.target===shade)dismiss();
    if(id==="download"&&!shade.hidden&&previewItem){download(url(previewItem),nameOf(previewItem));return}
    if(id)perform(id).catch(fail);
  });
  panel.oncancel=e=>e.preventDefault();
  const typing=()=>root.activeElement?.matches("input,textarea,select,[contenteditable=true]");
  function key(e){
    if(!panel.open||!board)return;
    if(cleaner.open||queueUI.confirming){e.stopImmediatePropagation();return}
    const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
    e.stopImmediatePropagation();
    if(e.isComposing||e.keyCode===229)return;
    if(tagDialog?.key(e,root.activeElement))return;
    if(shade.hidden&&!drag&&resources.key(e))return;
    if(memos.key(e,flush))return;
    if(mention.key(e))return;
    if(root.activeElement===prompt&&prompt.editorKey(e))return;
    if(k==="escape"&&root.activeElement?.matches(".manualCopy")){
      e.preventDefault();root.activeElement.remove();hideNotice();return;
    }
    if(mod&&k==="a"&&!typing()){
      const area=!shade.hidden?dialog:!$("#queuePanel").hidden?$("#queuePanel"):!$("#settings").hidden?$("#settings"):null;
      if(area){
        e.preventDefault();
        const sel=root.getSelection?.()||window.getSelection(),range=document.createRange();
        range.selectNodeContents(area);sel.removeAllRanges();sel.addRange(range);return;
      }
    }
    if(k==="escape"){
      e.preventDefault();
      if(drag?.op==="wire")finishWire(null);
      else if(!shade.hidden)dismiss();
      else if(!assetMenu.hidden)assetMenu.hidden=true;
      else if(!$("#queuePanel").hidden)queueUI.hide();
      else if(!$("#addMenu").hidden)$("#addMenu").hidden=true;
      else if(!$("#settings").hidden||!$("#boards").hidden)$("#settings").hidden=$("#boards").hidden=true;
      else if(dock.classList.contains("wide"))expandPrompt(false);
      else if(typing())main.focus();
      else if(tool!=="pointer")selectTool("pointer");
      else {selected.clear();mark()}
      return;
    }
    if(!shade.hidden){
      if(k==="enter"&&$("#edit")&&(mod||$("#edit").tagName==="INPUT")&&!root.activeElement?.matches("button")){e.preventDefault();action("ok").click()}
      return;
    }
    if(drag)return;
    if(mod&&k==="enter"&&root.activeElement?.matches(".prefix textarea")){e.preventDefault();main.focus({preventScroll:true});return}
    if(mod&&k==="enter"){e.preventDefault();generate().catch(fail);return}
    if(mod&&k==="s"){e.preventDefault();flush();return}
    if(typing())return;
    if(k==="f2"&&!mod&&current()?.path){e.preventDefault();assetMenu.hidden=true;renameCard(current());return}
    if(!mod&&e.shiftKey&&k==="f"){e.preventDefault();if(!e.repeat)perform("organize").catch(fail);return}
    if(k===" "){e.preventDefault();space=true;main.classList.add("space");return}
    if(mod&&k==="a"){e.preventDefault();selected=new Set(board.items.filter(cardOnly).map(o=>o.id));mark();return}
    const id=mod?({z:e.shiftKey?"redo":"undo",y:"redo",d:"duplicate"})[k]:
      ({f:"fit",h:"hand",v:"pointer",b:"pen",c:"crop",n:"nodeMemo",delete:"delete",backspace:"delete","=":"plus","-":"minus"})[k];
    if(id){e.preventDefault();if(!e.repeat)perform(id).catch(fail)}
  }
  function release(){if(drag?.op==="wire")finishWire(null);space=false;main.classList.remove("space")}
  window.addEventListener("keydown",key,true);
  window.addEventListener("keyup",e=>{if(panel.open){e.stopImmediatePropagation();if(e.key===" ")release()}},true);
  window.addEventListener("blur",release);
  window.addEventListener("paste",e=>{
    if(!panel.open)return;
    e.stopImmediatePropagation();
    if(cleaner.open||queueUI.confirming||!shade.hidden||!e.clipboardData)return;
    if(root.activeElement?.closest(".nodeMemoPanel,#resourceNav"))return;
    if(root.activeElement===prompt&&e.clipboardData.types.includes("text/plain")){
      e.preventDefault();prompt.pastePlain(e.clipboardData.getData("text/plain"));return;
    }
    if(!e.clipboardData.files.length)return;
    e.preventDefault();importFiles(e.clipboardData.files).catch(fail);
  },true);
  for(const type of ["dragenter","dragover","drop","paste","wheel","pointerdown","pointerup","click","contextmenu"])panel.addEventListener(type,e=>e.stopPropagation());
  new ResizeObserver(()=>{
    if(board&&panel.open)board.view.autoFit?fit():view();
  }).observe(main);
  window.addEventListener("pagehide",()=>{if(dirty)flush()});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&dirty)flush()});
  function close(){
    memos.reset();
    if(dirty)flush();
    queueUI.hide();mention.hide();release();dismiss();panel.close();panel.querySelectorAll("video,audio").forEach(m=>m.pause());
    const u=new URL(location.href);if(u.searchParams.has("infinite")){u.searchParams.delete("infinite");window.history.replaceState(window.history.state,"",u)}
  }
  async function open(){
    if(panel.open)return;
    if(!state||(!dirty&&!writing&&!conflict&&!polling)){
      const disk=await read(),cached=localStorage.getItem(backupKey);
      let draftState=cached?JSON.parse(cached):null;
      const recover=draftState&&draftState.revision===(disk?.revision||null);
      state=recover?draftState:disk||{version:1,revision:null,links:true,boards:[fresh("最近创作")]};
      const upgraded=upgradeNotes(state);
      const first=!recover&&!disk;
      panel.showModal();toggleLibrary(false);
      activate(state.boards.find(b=>b.id===state.active)||state.boards[0]);
      if(first){fit();save()}
      else if(recover||upgraded)save();
      else saved.textContent="已保存";
    }else panel.showModal();
    main.focus({preventScroll:true});view();if(!pending().length)queueUI.refresh();poll();
  }
  return {open:()=>open().catch(failOpen)};
  function failOpen(e){console.error(e);alert("无限画布打开失败\n"+e.message)}
}
