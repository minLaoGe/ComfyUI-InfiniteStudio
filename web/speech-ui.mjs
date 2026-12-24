const path="/infinite-studio/qwen";
const cast=["ryan","aiden","uncle_fu","eric","dylan","serena","vivian","ono_anna","sohee"];
export function renderSpeech(el,o,edit){
 if(!el.querySelector(".ttsBody")){
 el.style.cssText+=";background:#242135;color:#f4edff;border:1px solid #9b7ae2;padding:19px;box-sizing:border-box;overflow:hidden;font:14px/1.6 'Microsoft YaHei'";
 el.innerHTML='<div style="display:flex;color:#c8adff;align-items:center;gap:10px"><strong>声音生成</strong><small>Qwen3-TTS　/　本机</small></div><div style="font-size:18px;font-weight:600;margin:7px 0" class="ttsName"></div><div class="ttsBody" style="line-height:23px;height:69px;overflow:hidden;word-break:break-all;white-space:pre-wrap"></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><small style="color:#beb3d7"></small><button type="button" style="background:#c9b1ff;color:#23173b;padding:7px 14px;border-radius:7px;font-weight:700">编辑与生成</button></div>';
 const button=el.querySelector('button')
 button.onpointerdown=e=>e.stopPropagation()
 button.onclick=e=>{e.stopPropagation();edit(el.dataset.id)}
 }
 el.querySelector(".ttsBody").textContent=o.tts.input||"输入一句台词，生成独立的录音卡。";
 el.querySelector(".ttsName").textContent=o.name;
 el.querySelector("div:last-child small").textContent=o.tts.voice+"   ·   种子 "+o.tts.seed;
}
async function backend(){
 const base="/api"+path;
 const r=await fetch(base+'/health',{cache:'no-store',signal:AbortSignal.timeout(2400)});
 if(r.ok&&(await r.json()).ok)return base;
 throw Error("未检测到同源 Qwen 语音插件，请检查安装。");
}
export function editSpeech(o,{popup,dialog,commit,dismiss,notify,btn}){
 popup("声音生成　 /　 Qwen3-TTS",'<div id="ttsEdit" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;min-width:0;width:100%;margin:18px 0"><label>卡片名称<input id="qName" maxlength="40"></label><label>本机声线<select id="qSpeaker"></select></label><label style="grid-column:1/-1">中文原句<textarea id="qText" rows="3" maxlength="360" placeholder="只输入实际要说的话"></textarea></label><label style="grid-column:1/-1">表演要求<textarea id="qStyle" rows="2" maxlength="240" placeholder="例如：惊讶地压低声音，尾句上扬。"></textarea></label><label>种子<input id="qSeed" type="number" min="0" max="9007199254740991"></label><small style="align-self:center">生成结果是独立的录音卡。用 3–6 秒清晰人声做音色参考，整句可作后期配音。</small></div><div id="qStatus" style="white-space:normal;color:#d1b8ff;max-width:610px"></div><div class="row"><span class="fill"></span><button id="qSave">保存节点</button><button id="qRun" style="background:#bb99fa;color:#1e1038;font-weight:bold">生成声音</button></div>');
 const fix=document.createElement("style");
 fix.textContent="section.pop:has(#ttsEdit){width:min(680px,92vw);grid-template-columns:minmax(0,1fr)}#ttsEdit label,#ttsEdit input,#ttsEdit textarea,#ttsEdit select{min-width:0}#ttsEdit small{white-space:normal;overflow-wrap:anywhere}#qStatus:empty{display:none}@media(max-width:550px){#ttsEdit{grid-template-columns:minmax(0,1fr)!important}}";
 dialog.append(fix);
 const $=s=>dialog.querySelector('#'+s),status=$('qStatus');
 for(const input of dialog.querySelectorAll('#ttsEdit input,#ttsEdit textarea,#ttsEdit select'))input.style.cssText="width:100%;display:block;border:1px solid #505464;margin-top:5px;border-radius:6px;background:#171a22;padding:8px;box-sizing:border-box;height:auto;color:#eee;font:14px/1.6 'Microsoft YaHei';resize:vertical";
 for(let name of cast)$('qSpeaker').append(new Option(name,name));
 $('qName').value=o.name;$('qSpeaker').value=o.tts.voice;$('qText').value=o.tts.input;$('qStyle').value=o.tts.instructions;$('qSeed').value=o.tts.seed;
 const save=async play=>{
  const t={input:$('qText').value.trim(),voice:$('qSpeaker').value,language:"Chinese",instructions:$('qStyle').value.trim(),seed:Number($('qSeed').value)};
  if(!Number.isSafeInteger(t.seed)||t.seed<0||!t.input){status.textContent="请填写中文原句和有效的非负整数种子。";return}
  const name=$('qName').value.trim()||'中文对白';
  try{
   await commit(t,name);
   if(!play){dismiss();return}
   dialog.querySelectorAll('input,textarea,select,#qRun,#qSave').forEach(e=>e.disabled=true);
   status.textContent="正在调用本机 Qwen，请等待。本次只生成一份音频。";
   const url=await backend();
   const r=await fetch(url+'/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(t)});
   if(!r.ok){const why=await r.json().catch(()=>({}));throw Error(why.detail||why.error||"生成失败 "+r.status)}
   const wav=await r.blob();
   const ctx=new OfflineAudioContext(1,1,32000),decoded=await ctx.decodeAudioData(await wav.arrayBuffer());
   await commit(t,name,wav,decoded.duration);
   if(status.isConnected)dismiss();
   notify("声音已生成，可试听或从录音卡右侧连到视频。");
  }catch(err){if(status.isConnected)status.textContent=err.message;else notify(err.message)}
  finally{if(status.isConnected)dialog.querySelectorAll('input,textarea,select,#qRun,#qSave').forEach(e=>e.disabled=false)}
 };
 $('qRun').onclick=()=>save(true);$('qSave').onclick=()=>save(false);
}
