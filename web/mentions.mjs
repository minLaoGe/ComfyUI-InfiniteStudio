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

export function redrawPrompt(text,refs,bindings){
  let plain=text;
  for(const t of mentionRanges(text,refs,bindings).reverse()){
    if(!t.id)continue;
    if(!t.ref)throw new Error("@"+t.name+" 对应的底图已断开，请点击标签重新选图");
    plain=plain.slice(0,t.start)+pictureName(t.ref)+plain.slice(t.end);
  }
  return plain;
}

export function bindPrompt(text,refs,bindings=[]){
  const conflict=conflictFor(text,refs);
  if(conflict)throw new Error(conflict+"，请点击旧编号重新选图");
  const used=new Set();
  const source=text.replace(/\{\{\s*ref\s*(\d+)\s*\}\}/gi,(_,n)=>"<Picture "+Number(n)+">");
  let result="",cursor=0;
  for(const {name,id,index,start,end} of mentionRanges(source,refs,bindings)){
    if(!name)throw new Error("未找到 @ 后的参考图，请输入 @ 后从列表选图");
    if(!id)throw new Error("有多张同名图片，请重新选择 @"+name);
    if(index<0)throw new Error("@"+name+" 对应的图片已断开，请重新连接或选择");
    used.add(id);
    result+=source.slice(cursor,start)+"<Subject "+(index+1)+">";
    cursor=end;
  }
  return {text:result+source.slice(cursor),used};
}

export function installMentions({root,prompt,choices,mode,select,thumbnail}){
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
    const redraw=mode().endsWith("img"),hasBase=options.some(item=>item.n);
    heading.textContent=!options.length?"先把图片拖入画布":!visible.length?"没有匹配的图片，试试输入图名":
      redraw?(hasBase?"图生图仅用一张底图，换图会同步更新本节点的 @ 引用":"选择图生图底图 · 回车确认"):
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
