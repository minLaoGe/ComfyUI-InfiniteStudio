import {mentionRanges,referenceIssues} from "./mentions.mjs?v=refErrors1";

// Keep the stored value and clipboard plain. DOM chip text is exactly its
// original @alias, so offsets in the prompt and in the rendered text agree.
export function paintText(el,text,refs,bindings,thumbnail){
  const ranges=mentionRanges(text,refs,bindings);
  const issues=referenceIssues(text,refs,bindings,ranges);
  const invalid=new Map(issues.map(t=>[t.start,t]));
  const parts=ranges.filter(p=>p.name);
  const children=[...el.children];
  const key=p=>JSON.stringify([p.id,p.ref?.type,p.ref?.path,p.ref?.name,p.index,!!p.ref?.voice,invalid.get(p.start)?.message]);
  const end=p=>invalid.get(p.start)?.end??p.end;
  if(el.textContent===text&&children.length===ranges.length&&ranges.every((p,i)=>{
    const node=children[i];
    if(node.dataset.key!==key(p)||node.textContent!==text.slice(p.start,end(p)))return false;
    node.dataset.start=p.start;return true;
  }))return {parts,issues,changed:false};
  let pos=0;
  const frag=document.createDocumentFragment();
  for(const p of ranges){
    if(pos<p.start)frag.append(text.slice(pos,p.start));
    const tag=document.createElement("span");
    tag.dataset.key=key(p);tag.dataset.start=p.start;
    if(!p.name){
      // A half-typed alias must remain editable, including during IME composition.
      tag.className="ref-unknown";tag.title=invalid.get(p.start).message;
      tag.textContent=text.slice(p.start,end(p));
      frag.append(tag);pos=end(p);continue;
    }
    tag.contentEditable="false";
    tag.className="prompt-ref";
    if(p.ref?.path){
      const pic=thumbnail(p.ref);pic.alt="";pic.draggable=false;
      tag.append(pic);tag.dataset.ref=p.id;
      tag.title="图 "+(p.index+1)+" · "+(p.ref.name||p.name)+(p.ref.voice?" · 本镜头已连接录音":"");
      if(p.ref.voice)tag.classList.add("voiced");
    }else{
      tag.classList.add("unbound");tag.title=invalid.get(p.start).message+"，点击重新选择";
    }
    const name=document.createElement("span");name.textContent=text.slice(p.start,p.end);
    tag.append(name);frag.append(tag);pos=p.end;
  }
  if(pos<text.length)frag.append(text.slice(pos));
  el.replaceChildren(frag);
  return {parts,issues,changed:true};
}

export function installEditor(el,context,thumbnail){
  const root=el.getRootNode();
  let text="",caret=[0,0],parts=[],composing=false,before,internal=false;
  const undo=[],redo=[];
  const focused=()=>root.activeElement===el;
  const selection=()=>root.getSelection?.()||window.getSelection();
  function read(){
    if(!focused())return caret;
    const sel=selection();
    if(!sel?.rangeCount)return caret;
    const r=sel.getComposedRanges?.({shadowRoots:[root]})?.[0]||sel.getRangeAt(0);
    if(!el.contains(r.startContainer)||!el.contains(r.endContainer))return caret;
    const offset=(node,n)=>{
      const range=document.createRange();range.selectNodeContents(el);range.setEnd(node,n);
      return range.toString().length;
    };
    return caret=[offset(r.startContainer,r.startOffset),offset(r.endContainer,r.endOffset)];
  }
  function point(n){
    for(const [i,node] of [...el.childNodes].entries()){
      const size=node.textContent.length;
      if(n<=size){
        if(node.nodeType===3)return [node,n];
        if(node.classList?.contains("ref-unknown"))return [node.firstChild,n];
        return [el,n===0?i:i+1];
      }
      n-=size;
    }
    return [el,el.childNodes.length];
  }
  function move(a,b=a,scroll=false){
    a=Math.max(0,Math.min(a,text.length));b=Math.max(a,Math.min(b,text.length));
    caret=[a,b];
    if(!focused()||composing)return;
    const r=document.createRange();r.setStart(...point(a));r.setEnd(...point(b));
    const sel=selection();
    sel.removeAllRanges();sel.addRange(r);
    if(scroll&&r.getBoundingClientRect){
      const bounds=el.getBoundingClientRect(),p=r.getBoundingClientRect();
      if(p.height&&p.bottom>bounds.bottom-5)el.scrollTop+=p.bottom-bounds.bottom+8;
      else if(p.height&&p.top<bounds.top+5)el.scrollTop-=bounds.top-p.top+8;
      else if(!p.height&&b===text.length)el.scrollTop=el.scrollHeight;
    }
  }
  function refresh(){
    if(composing)return;
    const [a,b]=read(),{refs,bindings}=context();
    const painted=paintText(el,text,refs,bindings,thumbnail);
    parts=painted.parts;
    if(painted.changed)move(a,b);
    return painted.issues;
  }
  function snap(){return {text,caret:read().slice()}}
  function checkpoint(s){
    if(!s||s.text===text)return;
    undo.push(s);if(undo.length>120)undo.shift();redo.length=0;
  }
  function notify(){
    internal=true;
    try{el.dispatchEvent(new window.Event("input",{bubbles:true,composed:true}))}finally{internal=false}
  }
  function replace(value,a,b,emit=true){
    const prev=snap();
    value=String(value).replace(/\r\n?/g,"\n");
    text=text.slice(0,a)+value+text.slice(b);
    checkpoint(prev);before=null;refresh();move(a+value.length,a+value.length,true);
    if(emit)notify();
  }
  function restore(from,to){
    if(!from.length)return;
    to.push(snap());const s=from.pop();
    text=s.text;refresh();move(...s.caret,true);notify();
  }
  function cutToken(back){
    const [a,b]=read();
    if(a!==b)return false;
    const token=parts.find(p=>back?p.end===a:p.start===a);
    if(!token)return false;
    replace("",token.start,token.end);return true;
  }
  Object.defineProperties(el,{
    value:{get:()=>text,set:value=>{
      text=String(value??"").replace(/\r\n?/g,"\n");composing=false;before=null;
      undo.length=redo.length=0;refresh();move(text.length);el.scrollTop=0;
    }},
    selectionStart:{get:()=>read()[0]},selectionEnd:{get:()=>read()[1]},
    placeholder:{get:()=>el.dataset.placeholder,set:v=>{el.dataset.placeholder=v;el.setAttribute("aria-placeholder",v)}}
  });
  el.setRangeText=(value,a,b)=>replace(value,a,b,false);
  el.setSelectionRange=move;
  el.tokenAt=i=>parts.find(t=>t.start===i);
  el.refresh=refresh;
  el.editorKey=e=>{
    if(composing||e.isComposing||e.keyCode===229)return false;
    const mod=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
    if(mod&&["z","y"].includes(key)){
      e.preventDefault();
      if(key==="y"||e.shiftKey)restore(redo,undo);else restore(undo,redo);
      return true;
    }
    if(mod&&key==="a"){e.preventDefault();move(0,text.length);return true}
    if(mod&&["b","i","u"].includes(key)){e.preventDefault();return true}
    if(!mod&&key==="enter"){e.preventDefault();replace("\n",...read());return true}
    if(!mod&&["backspace","delete"].includes(key)&&cutToken(key==="backspace")){
      e.preventDefault();return true;
    }
    return false;
  };
  el.addEventListener("beforeinput",e=>{
    if(composing||e.isComposing)return;
    const k=e.inputType;
    if(k==="insertParagraph"||k==="insertLineBreak"){e.preventDefault();replace("\n",...read());return}
    if(k==="historyUndo"||k==="historyRedo"){e.preventDefault();k==="historyUndo"?restore(undo,redo):restore(redo,undo);return}
    if(k?.startsWith("format")||k==="insertFromDrop"){e.preventDefault();return}
    if((k==="deleteContentBackward"||k==="deleteContentForward")&&cutToken(k==="deleteContentBackward")){e.preventDefault();return}
    before=snap();
  });
  el.addEventListener("compositionstart",()=>{before=snap();composing=true});
  el.addEventListener("compositionend",()=>{
    composing=false;text=el.textContent;checkpoint(before);before=null;refresh();
  });
  el.addEventListener("input",e=>{
    if(internal)return;
    const initial=before||{text,caret:caret.slice()};
    text=el.textContent;
    if(e.isComposing||composing)return;
    checkpoint(initial);before=null;refresh();
  },true);
  el.addEventListener("pointerdown",e=>{if(e.target.closest(".prompt-ref"))e.preventDefault()});
  el.addEventListener("drop",e=>e.preventDefault());
  for(const kind of ["copy","cut"])el.addEventListener(kind,e=>{
    const [a,b]=read();
    if(a===b||!e.clipboardData)return;
    e.preventDefault();e.clipboardData.setData("text/plain",text.slice(a,b));
    if(kind==="cut")replace("",a,b);
  });
  el.pastePlain=data=>replace(data,...read());
  el.addEventListener("keydown",read);
  el.addEventListener("keyup",read);
  el.addEventListener("pointerup",read);
  el.addEventListener("focus",()=>move(...caret));
  return el;
}
