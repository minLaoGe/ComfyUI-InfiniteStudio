export const categories=["角色","道具","场景"];
export const untagged="未标记";
export const tagKey=tag=>tag.normalize("NFKC").toLowerCase();

// Keep the first spelling of each tag, including when reusing another card's tag.
export function parseTags(value,known=[]){
  const names=new Map(known.map(tag=>[tagKey(tag),tag]));
  const tags=new Map();
  for(const tag of value.normalize("NFKC").split(/[\s#,、]+/)){
    if(!tag||tag==="全部"||tag===untagged)continue;
    const key=tagKey(tag);
    if(!tags.has(key))tags.set(key,names.get(key)||tag);
  }
  return [...tags.values()];
}

// Suggestions are derived, never written back. Only follow the source chain,
// not arbitrary references used by a shot or a neighbouring copy of the file.
export function suggestTags(image,byId){
  let o=image;
  for(let n=0;n<8&&(o?.kind==="image"||o?.kind==="flow");n++,o=byId.get(o.parent)){
    const p=o.params||o.draft||{};
    const label=[o.name,o.batchName,p.name,o.path?.split(/[\\/]/).pop()].join(" ");
    if(o.propsBatch||/道具/.test(label))return ["道具"];
    if(p.sheetMode==="scene"||/场景|环境图|环景|同点环视|同点四视图|顺时针四视图|空镜|全景图|高位全景|沿崖全景|净场/.test(label))return ["场景"];
    if(p.sheetMode==="on"||/角色|定妆|正脸|面容|服装与身形参考|姿势参考|人物设定/.test(label))return ["角色"];
    const intro=String(p.prompt||"").slice(0,90);
    if(/道具(图|设定)|\bprop (study|reference)\b|\bproduct close-up\b/i.test(intro))return ["道具"];
    if(/角色(图|设定)|\bmascot\b|\bcharacter (sheet|design)\b/i.test(intro))return ["角色"];
  }
  return [];
}

export function tagButton(tag,selected){
  const b=document.createElement("button");
  b.type="button";b.dataset.tag=tag;b.textContent=b.title=tag||"全部";
  b.setAttribute("aria-pressed",String(selected));
  return b;
}

// Editing is local until Done, so removing the active filter tag never hides
// the card midway through an edit. null restores suggestions, [] clears them.
export function installTagEditor(host,commit,onCancel){
  host.insertAdjacentHTML("beforeend",
    '<section class="rnEditor" aria-label="编辑图片标签" hidden>'+
      '<div class="rnEditorHead"><strong>图片标签</strong><span></span><small></small></div>'+
      '<div class="rnOptions" role="group" aria-label="选择标签"></div>'+
      '<div class="rnNew"><input type="text" aria-label="自定义标签" placeholder="新标签，空格或逗号分隔" autocomplete="off" spellcheck="false">'+
        '<button type="button">添加</button></div>'+
      '<div class="rnActions"><button type="button" title="使用生成记录和名称推断分类">恢复自动</button>'+
        '<button type="button">清空</button><button type="button">取消</button><button type="button">完成</button></div>'+
    '</section>');
  const box=host.querySelector(".rnEditor"),options=box.querySelector(".rnOptions");
  const input=box.querySelector("input"),label=box.querySelector("span"),status=box.querySelector("small");
  const [reset,clear,cancel,done]=box.querySelectorAll(".rnActions button");
  let row,trigger,known,selected,auto;
  function paint(){
    status.textContent=auto?"自动识别":"手动标记";
    const keys=new Set(selected.map(tagKey));
    options.replaceChildren(...known.map(tag=>tagButton(tag,keys.has(tagKey(tag)))));
  }
  function open(r,button,tags){
    close();
    row=r;trigger=button;known=[...tags];selected=[...r.tags];
    auto=!r.manual;
    label.textContent=label.title=r.title+(r.copy?" · "+r.copy:"");
    trigger?.setAttribute("aria-expanded","true");
    box.hidden=false;input.value="";input.setCustomValidity("");paint();options.scrollTop=0;
    trigger?.scrollIntoView({block:"nearest"});focusInput();
  }
  function focusInput(){input.focus({preventScroll:true})}
  function close(focus=false){
    if(!row)return;
    trigger?.setAttribute("aria-expanded","false");box.hidden=true;
    if(focus)trigger?.focus({preventScroll:true});
    row=trigger=null;
  }
  function add(){
    const names=parseTags(input.value,known);
    if(!names.length&&input.value.trim()){
      input.setCustomValidity("请使用「全部」「未标记」以外的标签名");input.reportValidity();return false;
    }
    if(names.length){
      auto=false;
      for(const name of names){
        if(!known.includes(name))known.push(name);
        if(!selected.includes(name))selected.push(name);
      }
      input.value="";paint();options.scrollTop=options.scrollHeight;
    }
    return true;
  }
  input.oninput=()=>input.setCustomValidity("");
  box.querySelector(".rnNew button").onclick=()=>{add();input.focus()};
  options.onclick=e=>{
    const b=e.target.closest("button");
    if(!b)return;
    const tag=b.dataset.tag,on=b.getAttribute("aria-pressed")==="true";
    selected=on?selected.filter(t=>tagKey(t)!==tagKey(tag)):[...selected,tag];
    auto=false;status.textContent="手动标记";b.setAttribute("aria-pressed",String(!on));
  };
  function replace(tags,automatic){
    selected=[...tags];auto=automatic;input.value="";input.setCustomValidity("");paint();
  }
  reset.onclick=()=>replace(row.suggested,true);
  clear.onclick=()=>replace([],false);
  cancel.onclick=onCancel||(()=>close(true));
  done.onclick=()=>{
    if(!row||!add())return;
    const id=row.id,tags=auto?null:selected;
    close();commit(id,tags);
  };
  return {open,close,focusInput,get current(){return row},key(e,field){
    if(!row)return false;
    if(e.key==="Escape"){e.preventDefault();cancel.onclick();return true}
    if(e.key==="Enter"&&field===input){e.preventDefault();if(!e.repeat)add();return true}
    return false;
  }};
}
