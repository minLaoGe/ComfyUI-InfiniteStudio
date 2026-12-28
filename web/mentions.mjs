import {imageModelFor} from "./recipes.mjs?v=tela1";

// Visible aliases follow a card ID. Only the final graph uses positional H3 tags.
export const pictureName=o=>String(o.name||o.path?.split("/").pop()?.replace(/\.[^./]+$/,"")||"图片")
  .replace(/[@＠<>\r\n]+/g," ").replace(/\s+/g," ").trim()||"图片";
export function aliasFor(o,bindings){
  const name=pictureName(o);
  const existing=bindings.find(b=>b.id===o.id&&b.label===name);
  if(existing)return existing.label;
  let label=name;
  for(let n=2;bindings.some(b=>b.label===label&&b.id!==o.id);n++)label=name+"·"+n;
  return label;
}
export function oldTags(text){
  return [...text.matchAll(/\{\{\s*ref\s*(\d+)\s*\}\}/gi)].map(m=>({
    start:m.index,end:m.index+m[0].length,tag:m[0],number:Number(m[1])
  }));
}
export function conflictFor(text,refs){
  for(const t of oldTags(text)){
    if(!refs[t.number-1])return t.tag+" 超出图片数量";
    const prefix=text.slice(0,t.start).trimEnd().replace(/[：:]\s*$/,"");
    const names=refs.filter(o=>prefix.endsWith(pictureName(o)));
    if(names.length===1&&refs[t.number-1].id!==names[0].id)return pictureName(names[0])+" 与 "+t.tag+" 的图片不一致";
  }
  return "";
}
// The editor, thumbnails and H3 compiler share one longest-match parser.
export function mentionRanges(source,refs,bindings=[]){
  const entries=new Map(),ranges=[];
  for(const b of bindings)if(b?.label)entries.set(b.label,b.id);
  for(const o of refs){
    const label=pictureName(o);
    if(!entries.has(label))entries.set(label,refs.filter(r=>pictureName(r)===label).length===1?o.id:null);
  }
  const names=[...entries.keys()].sort((a,b)=>b.length-a.length);
  for(const m of source.matchAll(/[@＠]/g)){
    const right=source.slice(m.index+1);
    if(/[a-z0-9._+-]/i.test(source[m.index-1]||"")&&/^[a-z0-9.-]+\.[a-z]{2,}\b/i.test(right))continue;
    let name=names.find(n=>right.startsWith(n));
    if(name&&/^·\d+/.test(right.slice(name.length)))name=undefined;
    const id=entries.get(name),index=refs.findIndex(o=>o.id===id);
    ranges.push({name,id,index,ref:refs[index],start:m.index,end:m.index+1+(name?.length||0)});
  }
  return ranges;
}
// An unknown @ has no reliable end delimiter in prose. Mark the nearby text
// for editing, but never turn that guess into an atomic chip or a binding.
export function referenceIssues(text,refs,bindings=[],ranges=mentionRanges(text,refs,bindings)){
  const issues=[];
  for(const t of ranges){
    if(t.ref?.path)continue;
    let end=t.end;
    if(!t.name){
      const word=text.slice(t.start+1).match(/^[\p{L}\p{N}_.·-]{1,24}/u)?.[0]||"";
      const label=word.match(/^(.+?)的/u)?.[1]||word;
      end=t.start+1+label.length;
    }
    const line=text.slice(0,t.start).split("\n").length;
    const token=text.slice(t.start,end);
    const reason=!t.name?"未匹配参考图":!t.id?"有多张同名图片":!t.ref?"参考图已断开":"尚未添加图片";
    issues.push({start:t.start,end,line,token,reason,message:"第 "+line+" 行 · "+token+" "+reason});
  }
  return issues;
}
// A redraw has one source. Replacing it must update other references to
// the old source in the same draft, without touching ordinary names or emails.
export function redrawMention(source,refs,bindings,image,{start,end:stop}){
  const label=pictureName(image),tag="@"+label;
  const token=tag+(/\s/.test(source[stop]||"")?"":" ");
  let left=source.slice(0,start),right=source.slice(stop);
  for(const t of mentionRanges(source,refs,bindings).reverse()){
    if(!t.id)continue;
    if(t.end<=start)left=left.slice(0,t.start)+tag+left.slice(t.end);
    else if(t.start>=stop)right=right.slice(0,t.start-stop)+tag+right.slice(t.end-stop);
  }
  return {text:left+token+right,caret:left.length+token.length,label};
}

export function redrawPrompt(text,refs,bindings,imageModel){
  const family=imageModelFor(imageModel).family;
  const qwen=family==="qwen",tela=family==="tela";
  const ranges=mentionRanges(text,refs,bindings);
  if(qwen||tela){
    const [issue]=referenceIssues(text,refs,bindings,ranges);
    if(issue)throw new Error(issue.message+"，请从 @ 列表中重新选图");
  }
  let plain=text;
  for(const t of ranges.reverse()){
    if(!t.id)continue;
    if(!t.ref)throw new Error("@"+t.name+" 对应的底图已断开，请点击标签重新选图");
    const name=tela?"<Picture "+(t.index+1)+">":qwen?"<image"+(t.index+1)+">":pictureName(t.ref);
    plain=plain.slice(0,t.start)+name+plain.slice(t.end);
  }
  if(!tela)return plain;
  const conflict=conflictFor(text,refs);
  if(conflict)throw new Error(conflict+"，请点击旧编号重新选图");
  return plain.replace(/\{\{\s*ref\s*(\d+)\s*\}\}/gi,(_,n)=>"<Picture "+Number(n)+">");
}

export function bindPrompt(text,refs,bindings=[]){
  const conflict=conflictFor(text,refs);
  if(conflict)throw new Error(conflict+"，请点击旧编号重新选图");
  const used=new Set();
  const source=text.replace(/\{\{\s*ref\s*(\d+)\s*\}\}/gi,(_,n)=>"<Picture "+Number(n)+">");
  let result="",cursor=0;
  const ranges=mentionRanges(source,refs,bindings);
  const [issue]=referenceIssues(source,refs,bindings,ranges);
  if(issue)throw new Error(issue.message+"，请从 @ 列表中重新选图");
  for(const {id,index,start,end} of ranges){
    used.add(id);
    result+=source.slice(cursor,start)+"<Subject "+(index+1)+">";
    cursor=end;
  }
  return {text:result+source.slice(cursor),used};
}

export function installMentions({root,prompt,choices,mode,select,thumbnail,multiImage=()=>false}){
  const menu=root.querySelector("#mentionMenu");
  let span=null,visible=[],index=0;
  function hide(){
    menu.hidden=true;span=null;visible=[];
    prompt.setAttribute("aria-expanded","false");prompt.removeAttribute("aria-activedescendant");
  }
  function highlight(pos){
    if(!visible.length)return;
    index=(pos+visible.length)%visible.length;
    const rows=[...menu.querySelectorAll(".mention-option")];
    rows.forEach((row,i)=>row.setAttribute("aria-selected",String(index===i)));
    prompt.setAttribute("aria-activedescendant",rows[index].id);
    rows[index].scrollIntoView?.({block:"nearest"});
  }
  function pick(i){
    if(!span||!visible[i])return;
    const item=visible[i],range=span;hide();select(item,range);
  }
  function show(start,end,query=""){
    const options=choices(),q=query.toLowerCase().trim();
    visible=options.filter(({o,n})=>!q||pictureName(o).toLowerCase().includes(q)||n&&String(n)===q);
    if(!visible.length&&query.length>0&&/[，。？！,\s]/.test(query)){hide();return}
    span={start,end};index=0;
    menu.replaceChildren();
    const heading=document.createElement("small");
    const multi=mode().endsWith("img")&&multiImage();
    const redraw=mode().endsWith("img")&&!multi,hasBase=options.some(item=>item.n);
    heading.textContent=!options.length?"先把图片拖入画布":!visible.length?"没有匹配的图片，试试输入图名":
      multi?"选择参考图 · 最多连接 10 张，回车确认":redraw?(hasBase?"图生图仅用一张底图，换图会同步更新本节点的 @ 引用":"选择图生图底图 · 回车确认"):
      mode()==="ref2video"?"选择参考图 · ↑ ↓ 移动，回车确认":"选择后使用「参考图生视频」";
    menu.append(heading);
    visible.forEach(({o,n},i)=>{
      const row=document.createElement("button");
      row.className="mention-option";row.type="button";row.tabIndex=-1;
      row.id="mention-"+i;row.setAttribute("role","option");row.title=o.path;
      const label=document.createElement("span"),tag=document.createElement("small");
      label.textContent=pictureName(o);
      tag.textContent=redraw?(n?"当前底图":hasBase?"替换底图":"用作底图"):n?"图 "+n:"＋ 连接";
      row.append(thumbnail(o),label,tag);
      row.onpointerdown=e=>e.preventDefault();
      row.onclick=e=>{e.stopPropagation();pick(i)};
      menu.append(row);
    });
    menu.hidden=false;prompt.setAttribute("aria-expanded","true");
    const rect=prompt.getBoundingClientRect();
    const above=rect.top-12,below=window.innerHeight-rect.bottom-12;
    const top=above>=Math.min(250,below);
    menu.style.maxHeight=Math.max(95,Math.min(312,top?above:below))+"px";
    menu.style.left=Math.max(8,Math.min(rect.left,window.innerWidth-350))+"px";
    menu.style.top=top?"auto":rect.bottom+5+"px";
    menu.style.bottom=top?window.innerHeight-rect.top+5+"px":"auto";
    menu.scrollTop=0;highlight(0);
  }
  function update(){
    const end=prompt.selectionStart;
    const left=prompt.value.slice(0,end);
    const m=left.match(/[@＠]([^@＠\r\n，。！？；,!?;]{0,80})$/u);
    if(!m||end!==prompt.selectionEnd||prompt.tokenAt?.(m.index)?.end<end)return hide();
    if(m[1]&&!choices().some(({o})=>pictureName(o).toLowerCase().includes(m[1].toLowerCase()))&&m[1].length>5)return hide();
    show(m.index,end,m[1]);
  }
  function open(){
    prompt.focus({preventScroll:true});
    const a=prompt.selectionStart,b=prompt.selectionEnd;
    const tag=oldTags(prompt.value).find(t=>a>=t.start&&a<=t.end);
    if(tag)return show(tag.start,tag.end);
    show(a&&/[@＠]/.test(prompt.value[a-1])?a-1:a,b);
  }
  function key(e){
    if(menu.hidden||e.isComposing)return false;
    if(e.key==="Escape")hide();
    else if(e.key==="ArrowDown"||e.key==="ArrowUp")highlight(index+(e.key==="ArrowDown"?1:-1));
    else if((e.key==="Enter"||e.key==="Tab")&&!e.ctrlKey&&!e.metaKey&&visible.length)pick(index);
    else{if(["ArrowLeft","ArrowRight","Home","End","Tab","Enter"].includes(e.key))hide();return false}
    e.preventDefault();return true;
  }
  prompt.addEventListener("input",e=>{if(!e.isComposing)update()});
  prompt.addEventListener("compositionend",update);
  prompt.addEventListener("click",e=>{
    const token=e.target.closest?.(".prompt-ref");
    if(token){
      const at=prompt.tokenAt(Number(token.dataset.start));
      if(at){prompt.focus({preventScroll:true});show(at.start,at.end);return}
    }
    if(prompt.selectionStart!==prompt.selectionEnd)return hide();
    const tag=oldTags(prompt.value).find(t=>prompt.selectionStart>=t.start&&prompt.selectionStart<t.end);
    if(tag)show(tag.start,tag.end);else update();
  });
  prompt.addEventListener("blur",hide);
  root.addEventListener("pointerdown",e=>{if(e.target!==prompt&&!menu.contains(e.target))hide()},true);
  window.addEventListener("resize",hide);
  return {open,hide,key};
}
