import {categories,untagged,tagKey,parseTags,suggestTags,tagButton,installTagEditor} from "./image-tags.mjs?v=tags2";
import {imageModelFor,videoModelFor} from "./recipes.mjs?v=tela1";

const tabs={all:"全部",image:"图片",video:"视频",voice:"声音",node:"节点",note:"备注"};
const modes={txt2img:"文生图",img2img:"图生图",txt2video:"文生视频",img2video:"图生视频",ref2video:"参考图生视频"};
const kinds={
  image:["图片","image","pic"],video:["视频","video","movie"],voice:["声音","voice","mic"],
  videoFlow:["视频生成","node","movie"],imageFlow:["图片生成","node","pic"],
  join:["视频合一","node","link"],prefix:["前缀提示词","node","prefix"],tts:["声音生成","node","mic"],
  recast:["视频人物替换","node","node"],job:["生成任务","node","bolt"],slot:["素材图位","node","gallery"],
  stroke:["画笔","node","pen"],other:["其他节点","node","node"],note:["备注","note","note"]
};
const order=Object.keys(kinds);
const names=new Intl.Collator("zh-CN",{numeric:true,sensitivity:"base"});
const normal=value=>value.normalize("NFKC").toLowerCase().replace(/\s+/g,"");
const filename=o=>o?.path?.split(/[\\/]/).pop()||"";
const display=o=>o?.name?.trim()||o?.batchName?.trim()||o?.castRole||o?.params?.name||filename(o);
const compact=s=>s?.trim().replace(/\s+/g," ").slice(0,90);

// A row represents a placement on this board. Reused files keep separate targets.
export function buildResources(items,owners=new Map()){
  const byId=new Map(items.map(o=>[o.id,o])),totals=new Map(),seen=new Map();
  const rows=items.map(o=>{
    const mode=o.draft?.mode||o.params?.mode;
    const kind=o.kind==="flow"?(mode?.endsWith("video")?"videoFlow":"imageFlow"):
      Object.hasOwn(kinds,o.kind)?o.kind:"other";
    const [group,type,symbol]=kinds[kind],owner=owners.get(o.id);
    const parent=display(byId.get(owner||o.parent));
    const file=filename(o),label=display(o);
    const title=label||compact(o.text||o.tts?.input||o.draft?.prompt)||parent||modes[mode]||group;
    const size=o.width&&o.height?o.width+" × "+o.height:"";
    const config=o.draft||o.params;
    const model=mode?.endsWith("video")?videoModelFor(config.videoModel):mode?.endsWith("img")?imageModelFor(config.imageModel):null;
    const duration=o.duration||o.seconds||(kind==="videoFlow"&&o.draft?.seconds);
    const info=[o.error||modes[mode],model?.engine==="tela"?model.short:"",size||o.draft?.size,duration?duration+" 秒":"",
      file!==title?file:"",parent!==title?parent:""].filter(Boolean).join(" · ")||group;
    const key=kind+"\n"+normal(title);
    totals.set(key,(totals.get(key)||0)+1);
    const suggested=kind==="image"?suggestTags(o,byId):[];
    const manual=kind==="image"&&Array.isArray(o.imageTags);
    const tags=manual?parseTags(o.imageTags.filter(t=>typeof t==="string").join(" ")):suggested;
    return {id:o.id,owner,type,kind,group,symbol,title,info,key,item:o,tags,suggested,manual,
      search:normal([title,file,o.castRole,group,modes[mode],o.text,parent,model?.short,model?.label,model?.checkpoint].join("\n"))};
  });
  rows.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind)||
    Number(!a.item.name)-Number(!b.item.name)||names.compare(a.title,b.title)||
    a.item.y-b.item.y||a.item.x-b.item.x);
  for(const r of rows)if(totals.get(r.key)>1){
    const n=(seen.get(r.key)||0)+1;seen.set(r.key,n);
    r.copy=n+"/"+totals.get(r.key);
  }
  return rows;
}
export function filterResources(rows,query,type="all",tag=""){
  const words=[],exact=tag?[tagKey(tag)]:[];
  for(const word of tagKey(query).split(/\s+/).filter(Boolean)){
    if(word.startsWith("#")&&word.length>1)exact.push(word.slice(1));
    else words.push(word);
  }
  return rows.filter(r=>(type==="all"||type===r.type)&&
    exact.every(t=>r.kind==="image"&&(t===untagged?!r.tags.length:r.tags.some(v=>tagKey(v)===t)))&&
    words.every(w=>r.search.includes(w)||r.tags.some(v=>tagKey(v).includes(w))));
}

function tagChoices(rows){
  const custom=parseTags(rows.flatMap(r=>r.tags).join(" ")).filter(t=>!categories.includes(t)).sort(names.compare);
  return [...categories,...custom];
}

// Canvas actions must also work with the sidebar closed or filtered.
export function imageTagTarget(items,item){
  if(item?.kind!=="image")return null;
  const rows=buildResources(items),row=rows.find(r=>r.item===item);
  return row?{row,known:tagChoices(rows)}:null;
}

export function installResourceNav({root,panel,icon,board,owners,thumbnail,locate,closeLibrary,setImageTags}){
  const narrow=matchMedia("(max-width:850px)"),storage="InfiniteStudio.resourceNav";
  let wanted=true,library=false,currentBoard,rows=[],type="all",active,first,refreshTimer;
  let tag="",known=categories;
  try{wanted=localStorage.getItem(storage)!=="hidden"}catch{}
  let overlay=false;
  const layers='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m3 7 9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4"/></svg>';
  panel.insertAdjacentHTML("beforeend",
    '<button type="button" id="resourceOpen" hidden aria-label="展开资源导航" title="展开资源导航 · Ctrl + F" aria-controls="resourceNav">'+layers+'<span>资源</span></button>'+
    '<nav id="resourceNav" aria-label="资源导航" hidden>'+
      '<div class="rnHead">'+layers+'<strong>资源导航</strong><output aria-live="polite"></output>'+
      '<button type="button" title="收起资源导航" aria-label="收起资源导航"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v14H5zM14 5v14M8 10l2 2-2 2"/></svg></button></div>'+
      '<label class="rnFind"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/></svg>'+
      '<input type="search" placeholder="名称、文件、备注或 #标签" aria-label="搜索画布资源" autocomplete="off" spellcheck="false"><kbd>Ctrl F</kbd></label>'+
      '<div class="rnTabs" role="group" aria-label="资源分类"></div>'+
      '<div class="rnTags" role="group" aria-label="按图片标签筛选" hidden></div>'+
      '<div class="rnList"></div><div class="rnEmpty" hidden></div></nav>');
  const nav=root.querySelector("#resourceNav"),open=root.querySelector("#resourceOpen");
  const input=nav.querySelector("input"),list=nav.querySelector(".rnList"),filters=nav.querySelector(".rnTabs");
  const empty=nav.querySelector(".rnEmpty"),count=nav.querySelector("output");
  const tagBar=nav.querySelector(".rnTags");
  const folded=new Set(),buttons=new Map();
  const editor=installTagEditor(nav,(id,tags)=>{
    if(board()===currentBoard)setImageTags(id,tags);
    refresh();
    const trigger=buttons.get(id)?.trigger;
    (trigger?.isConnected?trigger:list).focus({preventScroll:true});
  });
  list.tabIndex=-1;
  function updateTags(){
    known=tagChoices(rows);
    if(tag!==untagged&&!known.includes(tag))tag="";
    const filters=["",...categories,untagged,...known.slice(categories.length)];
    if(filters.length!==tagBar.children.length||filters.some((v,i)=>v!==tagBar.children[i].dataset.tag))
      tagBar.replaceChildren(...filters.map(t=>tagButton(t,t===tag)));
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting||!target.isConnected)continue;
      observer.unobserve(target);
      const r=buttons.get(target.dataset.image);
      if(r&&r.thumb===target)target.replaceChildren(thumbnail(r.item));
    }
  },{root:list,rootMargin:"100px"});
  function select(id){
    buttons.get(active)?.el.removeAttribute("aria-current");
    active=id;
    buttons.get(id)?.el.setAttribute("aria-current","true");
  }
  function button(row){
    const old=buttons.get(row.id);
    if(old&&old.owner===row.owner&&old.path===row.item.path&&old.source===row.item.type&&old.title===row.title&&
      old.info===row.info&&old.copy===row.copy&&old.kind===row.kind&&old.manual===row.manual&&
      old.tags.join(" ")===row.tags.join(" "))return {...old,...row};
    const el=document.createElement("button");
    el.type="button";el.className="rnEntry";el.dataset.resource=row.id;el.dataset.type=row.type;
    el.title=[row.title,row.info,row.item.path].filter(Boolean).join("\n");
    el.innerHTML='<span class="rnThumb">'+icon(row.symbol)+'</span><span class="rnText"><span></span><small></small></span>'+
      '<svg class="rnTarget" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/></svg>';
    const text=el.querySelector(".rnText"),thumb=el.firstElementChild;
    text.firstElementChild.textContent=row.title;
    const detail=text.lastElementChild;
    if(row.copy)detail.append(row.copy+" · ");
    for(const tag of row.tags){
      const badge=document.createElement("span");
      badge.dataset.tag=tag;badge.textContent=tag;detail.append(badge," ");
    }
    detail.append(row.info);
    if(row.kind==="image"&&row.item.path)thumb.dataset.image=row.id;
    if(active===row.id)el.setAttribute("aria-current","true");
    let container=el,trigger;
    if(row.kind==="image"){
      if(row.tags.length)el.title+="\n"+(row.manual?"标签":"自动识别")+" · "+row.tags.join("、");
      container=document.createElement("div");container.className="rnImageRow";
      trigger=document.createElement("button");trigger.type="button";trigger.className="rnTagEdit";
      trigger.dataset.editTags=row.id;trigger.setAttribute("aria-expanded","false");
      trigger.title="编辑图片标签 · "+row.title+(row.copy?" · "+row.copy:"");
      trigger.setAttribute("aria-label",trigger.title);
      trigger.innerHTML=icon("tag");
      el.lastElementChild.remove();
      container.append(el,trigger);
    }
    return {...row,el,thumb,container,trigger,path:row.item.path,source:row.item.type};
  }
  function render(reset=false){
    if(nav.hidden)return;
    const results=filterResources(rows,input.value,type,tag),search=!!input.value.trim();
    const top=reset?0:list.scrollTop;
    const fragment=document.createDocumentFragment();
    first=null;
    count.textContent=results.length===rows.length?rows.length:results.length+" / "+rows.length;
    nav.querySelector("kbd").hidden=!!input.value;
    for(const b of filters.children)b.setAttribute("aria-pressed",String(b.dataset.type===type));
    tagBar.hidden=type!=="image";
    for(const b of tagBar.children)b.setAttribute("aria-pressed",String(b.dataset.tag===tag));
    empty.hidden=!!results.length;
    empty.textContent=!rows.length?"当前画布还没有资源":search||tag?"没有匹配的资源，试试其他名称或标签":"当前画布没有这类资源";
    observer.disconnect();
    for(const kind of order){
      const group=results.filter(r=>r.kind===kind);
      if(!group.length)continue;
      const expanded=!folded.has(kind);
      const head=document.createElement("button");
      head.type="button";head.className="rnGroup";head.dataset.group=kind;
      head.setAttribute("aria-expanded",String(expanded));
      head.innerHTML=icon("down")+"<span>"+group[0].group+"</span><small>"+group.length+"</small>";
      fragment.append(head);
      if(!expanded)continue;
      for(const r of group){
        const {el,thumb,container}=buttons.get(r.id);
        first??=el;
        fragment.append(container);
        if(thumb.dataset.image&&!thumb.querySelector("img"))observer.observe(thumb);
      }
    }
    list.replaceChildren(fragment);list.scrollTop=top;
  }
  function refresh(){
    clearTimeout(refreshTimer);
    const b=board();
    if(!b||nav.hidden)return;
    const changed=b!==currentBoard;
    if(changed){
      editor.close();currentBoard=b;input.value="";type="all";tag="";active=null;
      folded.clear();buttons.clear();
    }
    rows=buildResources(b.items,owners());
    updateTags();
    const next=rows.map(r=>[r.id,button(r)]);
    buttons.clear();for(const [id,entry] of next)buttons.set(id,entry);
    const editing=editor.current,current=buttons.get(editing?.id);
    if(editing&&(current?.item!==editing.item||current.trigger!==editing.trigger))editor.close();
    render(changed);
  }
  function visibility(){
    const show=!library&&(narrow.matches?overlay:wanted);
    nav.hidden=!show;open.hidden=show||library;
    open.setAttribute("aria-expanded",String(show));
    panel.classList.toggle("library",library||show);
    if(show)refresh();
    else{editor.close();observer.disconnect();list.replaceChildren();buttons.clear();rows=[]}
  }
  function toggle(on){
    if(narrow.matches)overlay=on;
    else{
      wanted=on;
      try{localStorage.setItem(storage,on?"open":"hidden")}catch{}
    }
    if(on&&library)closeLibrary();
    else visibility();
    if(on)input.focus({preventScroll:true});
    else root.querySelector("main").focus({preventScroll:true});
  }
  function jump(id){
    editor.close();
    if(board()!==currentBoard)return refresh();
    const row=buttons.get(id);
    if(!row)return;
    if(narrow.matches)toggle(false);
    locate(id,row.owner);
    select(id);
  }
  open.onclick=()=>toggle(true);
  nav.querySelector(".rnHead button").onclick=()=>toggle(false);
  for(const [key,label] of Object.entries(tabs)){
    const tab=document.createElement("button");
    tab.type="button";tab.textContent=label;tab.dataset.type=key;
    tab.onclick=()=>{editor.close();type=key;tag="";tagBar.scrollTop=0;folded.clear();render(true)};
    filters.append(tab);
  }
  tagBar.onclick=e=>{
    const b=e.target.closest("button");
    if(!b)return;
    editor.close();tag=tag===b.dataset.tag?"":b.dataset.tag;
    folded.clear();render(true);
  };
  input.oninput=()=>{editor.close();folded.clear();render(true)};
  list.onclick=e=>{
    const b=e.target.closest("button");
    if(!b)return;
    if(b.dataset.editTags){
      const r=buttons.get(b.dataset.editTags);
      if(board()!==currentBoard||!r)return refresh();
      if(editor.current?.item===r.item)editor.close(true);
      else editor.open(r,b,known);
      return;
    }
    if(b.dataset.resource)return jump(b.dataset.resource);
    editor.close();
    const k=b.dataset.group;
    if(folded.has(k))folded.delete(k);else folded.add(k);
    render();
  };
  narrow.addEventListener("change",()=>{
    // Keep a pending edit open when the window crosses the overlay breakpoint.
    overlay=narrow.matches&&!!editor.current;
    if(!editor.current)visibility();
  });
  panel.addEventListener("close",()=>editor.close());
  panel.addEventListener("input",e=>{
    if(nav.hidden||!e.target.closest("main,#composer"))return;
    clearTimeout(refreshTimer);refreshTimer=setTimeout(refresh,220);
  });
  return {refresh,select,library(show){library=show;visibility()},
    tagTarget(item){
      if(editor.current?.item===item){editor.focusInput();return null}
      return imageTagTarget(board().items,item);
    },
    key(e){
      const field=root.activeElement,mod=e.ctrlKey||e.metaKey;
      if(mod&&e.key.toLowerCase()==="f"&&!e.altKey){
        e.preventDefault();editor.close();toggle(true);input.select();return true;
      }
      if(field!==open&&!nav.contains(field))return false;
      if(editor.key(e,field))return true;
      if(mod&&/^[zy]$/i.test(e.key)&&!field.matches("input")&&!editor.current)return false;
      if(e.key==="Escape"){
        e.preventDefault();
        if(input.value){input.value="";render(true);input.focus()}
        else if(tag){tag="";render(true);input.focus()}
        else toggle(false);
      }else if(e.key==="Enter"&&field===input){
        e.preventDefault();if(!mod&&!e.repeat&&first)jump(first.dataset.resource);
      }else if((e.key==="ArrowDown"||e.key==="ArrowUp")&&(field===input||field.matches(".rnEntry"))){
        e.preventDefault();
        const entries=[...list.querySelectorAll(".rnEntry")];
        const i=entries.indexOf(field)+(e.key==="ArrowDown"?1:-1);
        (i<0?input:entries[i]||field).focus();
      }
      return true;
    }};
}
