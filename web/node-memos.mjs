// Notes live in the board's existing undoable item list. A panel is only a view,
// never a graph input. No changes are saved merely by opening or folding one.
export const cardOnly=o=>o.kind!=="note";
const eligible=o=>o && cardOnly(o) && o.kind!=="stroke";
const shelf="__unbound__";
const labels={flow:"生成节点",image:"图片",video:"视频",voice:"录音",join:"视频合一",prefix:"前缀",job:"生成任务",slot:"图位",tts:"声音",recast:"人物替换"};
export function memoIndex(items){
  const byId=new Map(items.map(o=>[o.id,o])), links=new Map(), groups=new Map();
  const connect=(id,owner)=>{
    if(!eligible(byId.get(owner)))return;
    if(!links.has(id))links.set(id,new Set());
    links.get(id).add(owner);
  };
  for(const o of items)if(eligible(o)){
    for(const id of o.inputs||[])if(byId.get(id)?.kind==="note")connect(id,o.id);
    if(byId.get(o.parent)?.kind==="note")connect(o.parent,o.id);
  }
  for(const n of items)if(!cardOnly(n)){
    // Explicit bindings take precedence over historical project provenance.
    const seen=new Set();let ids=[],curr=n;
    while(curr?.kind==="note"&&!seen.has(curr.id)){
      seen.add(curr.id);
      if(Array.isArray(curr.memoFor)){ids=curr.memoFor.filter(id=>eligible(byId.get(id)));break}
      ids=[...(links.get(curr.id)||[])];
      const p=byId.get(curr.parent);
      if(eligible(p))ids.push(p.id);
      if(ids.length)break;
      curr=p;
    }
    for(const id of new Set(ids.length?ids:[shelf])){
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(n);
    }
  }
  for(const rows of groups.values())rows.sort((a,b)=>Number(!!b.memoSummary)-Number(!!a.memoSummary));
  return {byId,groups};
}
const css=`
  .item.hasMemoButton>.caption{padding-right:34px}
  .item.flow .flow-copy{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  .item .nodeMemoToggle{
    --sz:26px;
    position:absolute;z-index:2;top:calc(-1 * var(--sz) - 4px);right:0;
    width:var(--sz);height:var(--sz);min-width:0;padding:0;
    background:#23282c;color:#a6b1b5;border:1px solid #41494f;border-radius:7px;
    cursor:pointer;pointer-events:auto
  }
  .item:is(.job,.tts) .nodeMemoToggle{top:6px;right:6px}
  .item.tts>.row:first-child{padding-right:34px}
  .nodeMemoToggle svg{width:64%;height:64%;stroke-width:1.8}
  .nodeMemoToggle.hasText,#tools [data-do=note].hasText{color:#ffd37e;background:#393226;border-color:#665331}
  .nodeMemoToggle.hasText::after{content:"";width:18%;aspect-ratio:1;position:absolute;top:-7%;right:-5%;border-radius:50%;background:#ffd071;box-shadow:0 0 0 2px #1c1e21}
  .item .nodeMemoToggle:is(:hover,[aria-expanded=true]){color:#38290d;background:#ffda8c;border-color:#ffdc99}
  .memoLayer{position:absolute;inset:0;pointer-events:none;z-index:3;overflow:visible}
  .memoLayer>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;stroke:#cba864;stroke-width:1.4}
  .nodeMemoPanel{
    pointer-events:auto;position:absolute;display:flex;flex-direction:column;
    top:0;left:0;min-width:0;color:#f7e4bf;background:#27251f;
    border:1px solid #80683f;border-radius:13px;box-shadow:0 5px 18px #0005;
    overflow:hidden;cursor:default;user-select:none;text-align:left
  }
  .nodeMemoPanel:focus-within{border-color:#d0a95d}
  .memoHead{display:flex;align-items:center;gap:6px;color:#ffda93;padding:7px 8px 7px 12px;
    background:#383125;border-bottom:1px solid #514633;cursor:grab;touch-action:none}
  .memoHead>svg{height:16px;width:16px}
  .memoHead strong{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px}
  .memoHead button{height:26px;width:26px;padding:0;min-width:0;color:#f1d8a9;border-radius:7px}
  .memoHead button svg{width:16px;height:16px}
  .memoHead button:hover{background:#ffda9326;color:white}
  .memoList{display:grid;min-height:0;grid-template-columns:minmax(0,1fr);gap:8px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#7f6d50 transparent;padding:9px}
  .memoList textarea{background:#201f1a;color:#faf1dd;font:14px/1.65 "Segoe UI","Microsoft YaHei UI",sans-serif;
    width:100%;display:block;padding:8px 10px;margin:0;border:1px solid #484132;border-radius:8px;outline:none;
    resize:vertical;min-height:68px;max-height:350px;user-select:text;cursor:text;scrollbar-width:thin;overscroll-behavior:contain}
  .memoList textarea:focus{border-color:#d2ab64}
  .memoList textarea::placeholder{color:#b0a58f}
  .memoRowHead{display:flex;align-items:center;gap:6px;margin-bottom:4px;padding-left:3px}
  .memoRowHead label{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:#d4bf9d}
  .nodeMemoPanel .copyText{width:auto;min-width:66px;height:25px;padding:0 6px;gap:4px;color:#ffda93;background:#ffda9312}
  .nodeMemoPanel .copyText:hover{color:white;background:#ffda9326}
  .nodeMemoPanel .copyText svg{width:14px;height:14px}
  .memoFoot{font-size:11px;line-height:17px;color:#c8b998;padding:0 12px 8px}
`;
function node(name,cls,parent){
  const el=document.createElement(name);el.className=cls;parent?.append(el);return el;
}
function button(cls,title,svg,parent){
  const el=node("button",cls,parent);el.type="button";el.title=title;
  el.setAttribute("aria-label",title);el.innerHTML=svg;return el;
}
export function installMemos({root,main,world,icon,action,board,remember,save,notify,copyButton}){
  node("style","memoStyle",root).textContent=css;
  const layer=node("div","memoLayer",world),open=new Map(),buttons=new Map();
  const ns="http://www.w3.org/2000/svg",lines=document.createElementNS(ns,"svg");
  lines.setAttribute("aria-hidden","true");layer.append(lines);
  const loose=root.querySelector('#tools [data-do="note"]');
  let groups=new Map(),byId=new Map(),frame=0,front=2,fieldId=0;
  const getNotes=id=>groups.get(id)||[];
  function badge(id){
    const b=id===shelf?loose:buttons.get(id);
    if(!b)return;
    const total=getNotes(id).filter(n=>n.text?.trim()).length;
    const name=id===shelf?"画布备注":"节点备注";
    const label=(open.has(id)?"收起":"展开")+name+(total?"（"+total+"）":"");
    b.classList.toggle("hasText",!!total);
    b.setAttribute("aria-expanded",String(open.has(id)));
    b.setAttribute("aria-label",label);b.title=label;
  }
  function close(id){
    const entry=open.get(id);if(!entry)return;
    entry.el.remove();entry.line.remove();open.delete(id);badge(id);schedule();
  }
  function reset(){
    for(const id of [...open.keys()])close(id);
    cancelAnimationFrame(frame);frame=0;
  }
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const area=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
  function schedule(){if(open.size&&!frame)frame=requestAnimationFrame(layout)}
  function layout(){
    frame=0;if(!open.size||!main.isConnected)return;
    const box=world.getBoundingClientRect(),z=board().view.z;
    const rect=el=>{const r=el.getBoundingClientRect();return {x:(r.left-box.left)/z,y:(r.top-box.top)/z,w:r.width/z,h:r.height/z}};
    const viewport=rect(main);
    if(!viewport.w||!viewport.h)return;
    const blocked=[rect(root.querySelector("#dock")),rect(root.querySelector("#tools"))],placed=[];
    // Choose a visible spot once. Keep offsets in the same units as the cards.
    const boxes=Array.from(open.values(),e=>{
      const owner=buttons.get(e.id)?.closest(".item");
      return {e,host:owner?rect(owner):null,anchor:owner?rect(buttons.get(e.id)):null};
    });
    const obstacles=[];
    if(buttons.size<180&&boxes.some(({e})=>!e.offset))for(const b of buttons.values())obstacles.push(rect(b));
    for(const {e,host,anchor} of boxes){
      const pinned=e.id===shelf;
      if(!pinned&&!host)continue;
      const x=pinned?0:anchor.x+anchor.w/2,y=pinned?0:anchor.y+anchor.h/2;
      const w=304,h=e.h;
      if(!e.offset){
        const pad=8/z;
        const place=(xx,yy)=>({x:clamp(xx,viewport.x+pad,viewport.x+viewport.w-w-pad),
          y:clamp(yy,viewport.y+pad,viewport.y+viewport.h-h-pad),w,h});
        const candidates=pinned?[place(viewport.x+80/z,viewport.y+64/z)]:[
          place(host.x+host.w+23,y-18),place(host.x-w-23,y-18),
          place(host.x+host.w-w,host.y+host.h+19),place(host.x+host.w-w,y-h-26),
          place(host.x+host.w+23,y-h+18),place(host.x-w-23,y-h+18)
        ];
        const cost=a=>placed.reduce((s,b)=>s+10*area(a,b),0)+blocked.reduce((s,b)=>s+5*area(a,b),0)+
          obstacles.reduce((s,b)=>s+70*area(a,b),0)+(host?area(a,host):0);
        let best=candidates[0],score=cost(best);
        for(const a of candidates.slice(1)){const s=cost(a);if(s<score){best=a;score=s}}
        e.offset={x:best.x-x,y:best.y-y};
      }
      const best={x:x+e.offset.x,y:y+e.offset.y,w,h};
      placed.push(best);
      Object.assign(e.el.style,{width:w+"px",maxHeight:h+"px",transform:"translate("+best.x+"px,"+best.y+"px)"});
      const endX=clamp(x,best.x,best.x+w),endY=clamp(y,best.y+13,best.y+Math.min(36,h-4));
      e.line.setAttribute("d",pinned?"":"M "+x+" "+y+" L "+endX+" "+endY);
    }
  }
  function addField(e,n){
    const row=node("div","memoRow",e.list);
    const head=node("div","memoRowHead",row);
    const hint=node("label","",head);
    const field=node("textarea","memoText",row);
    hint.htmlFor=field.id="memoText-"+(++fieldId);
    head.append(copyButton(()=>field.value,"复制这条备注","复制"));
    field.spellcheck=false;field.value=n?.text||"";
    field.dataset.noteId=n?.id||"";
    field.placeholder="写下中文说明或修改意见…";
    const len=field.value.split("\n").reduce((a,s)=>a+Math.max(1,Math.ceil(s.length/18)),0);
    field.style.height=clamp(len*23+26,92,198)+"px";
    let editing=false;
    field.onblur=()=>{editing=false};
    field.oninput=()=>{
      const owner=e.id,card=byId.get(owner);
      if(open.get(owner)!==e||!board()||owner!==shelf&&!eligible(card))return;
      let record=byId.get(field.dataset.noteId);
      if(!record&&!field.value.trim())return;
      if(!editing){remember();editing=true}
      if(!record){
        if(owner===shelf)return;
        record={id:crypto.randomUUID(),kind:"note",parent:owner,memoFor:[owner],
          x:card.x+card.w+32,y:card.y,w:280,h:166,text:""};
        board().items.push(record);byId.set(record.id,record);
        if(!groups.has(owner))groups.set(owner,[]);
        groups.get(owner).push(record);field.dataset.noteId=record.id;
      }
      record.text=field.value;
      for(const [id,rows] of groups)if(rows.includes(record)){
        badge(id);
        const panel=open.get(id);
        if(panel)for(const f of panel.list.querySelectorAll("textarea")){
          if(f!==field&&f.dataset.noteId===record.id&&f.value!==record.text)f.value=record.text;
        }
      }
      action("undo").disabled=false;action("redo").disabled=true;
      save(true);
    };
    return field;
  }
  function populate(e){
    const data=getNotes(e.id),owner=byId.get(e.id);
    const title=e.id===shelf?"画布备注":(owner?.name||labels[owner?.kind]||"节点")+" · 备注";
    e.heading.textContent=title;e.heading.title=title;
    const fields=[...e.list.querySelectorAll("textarea")];
    if(!data.length&&owner){
      if(fields.length!==1||fields[0].dataset.noteId){e.list.replaceChildren();addField(e)}
    }else if(fields.length!==data.length||data.some((n,i)=>n.id!==fields[i].dataset.noteId)){
      e.list.replaceChildren();for(const n of data)addField(e,n);
    }else for(const [i,n] of data.entries())if(fields[i].value!==(n.text||""))fields[i].value=n.text||"";
    resize(e);
  }
  function resize(e){
    const all=[...e.list.querySelectorAll("textarea")];
    const multi=all.length>1;
    if(e.multi!==multi){
      e.multi=multi;
      e.copy?.remove();
      e.copy=copyButton(()=>[...e.list.querySelectorAll("textarea")].map(f=>f.value)
        .filter(text=>text.trim()).join("\n\n"),multi?"复制全部备注":"复制备注",multi?"复制全部":"复制");
      e.heading.after(e.copy);
    }
    for(const [i,f] of all.entries()){
      const head=f.previousElementSibling,hint=head.firstElementChild,record=byId.get(f.dataset.noteId);
      head.hidden=!multi;
      hint.textContent=(record?.memoSummary?"中文说明":record?.name||"备注 "+(i+1))+(record?.memoFor?.length>1?" · 多节点共用":"");
      head.lastElementChild.setAttribute("aria-label","复制这条备注 · "+hint.textContent);
      f.setAttribute("aria-label",hint.textContent);
    }
    e.h=all.length>1?356:Math.min(356,Math.max(206,(parseFloat(all[0]?.style.height)||92)+96));
    schedule();
  }
  function toggle(id){
    if(open.has(id)){close(id);return}
    if(id===shelf&&!getNotes(shelf).length)return notify("暂无独立便签。点击节点右上角的便签图标可添加备注。");
    if(id!==shelf&&!buttons.has(id))return;
    const el=node("div","nodeMemoPanel",layer);el.dataset.owner=id;
    el.setAttribute("role","group");el.setAttribute("aria-label",id===shelf?"画布备注":"节点备注");
    const line=document.createElementNS(ns,"path");lines.append(line);
    const header=node("div","memoHead",el);header.innerHTML=icon("note");
    const heading=node("strong","",header);
    const add=id!==shelf?button("memoAdd","追加一条备注",icon("plus"),header):null;
    const fold=button("memoCollapse","收起备注",icon("close"),header);
    const list=node("div","memoList",el);
    node("div","memoFoot",el).textContent=id===shelf?"旧画布中未绑定节点的便签":"仅作备注 · 不参与生成";
    const e={id,el,line,heading,list};open.set(id,e);
    el.style.zIndex=++front;
    el.onpointerdown=()=>{el.style.zIndex=++front};
    fold.onclick=()=>close(id);
    if(add)add.onclick=()=>{
      const existing=[...list.querySelectorAll("textarea")].find(f=>!f.value.trim());
      const field=existing||addField(e);resize(e);
      field.focus({preventScroll:true});list.scrollTop=field.parentElement.offsetTop-12;
    };
    let drag;
    header.onpointerdown=ev=>{
      if(ev.button!==0||ev.target.closest("button")||!e.offset)return;
      ev.preventDefault();header.setPointerCapture(ev.pointerId);
      drag={x:ev.clientX,y:ev.clientY,start:e.offset};
    };
    header.onpointermove=ev=>{
      if(!drag)return;
      const z=board().view.z;
      e.offset={x:drag.start.x+(ev.clientX-drag.x)/z,y:drag.start.y+(ev.clientY-drag.y)/z};
      schedule();
    };
    header.onlostpointercapture=()=>{drag=null};
    header.ondblclick=ev=>{if(!ev.target.closest("button")){e.offset=null;schedule()}};
    populate(e);badge(id);layout();
    if(!getNotes(id).length)list.querySelector("textarea")?.focus({preventScroll:true});
  }
  function refresh(){
    ({byId,groups}=memoIndex(board().items));
    buttons.clear();
    for(const el of world.querySelectorAll(".item")){
      const id=el.dataset.id;if(!eligible(byId.get(id)))continue;
      let b=el.querySelector(".nodeMemoToggle");
      if(!b){
        el.classList.add("hasMemoButton");
        b=button("nodeMemoToggle","展开节点备注",icon("note"),el);
        b.onclick=ev=>{ev.stopPropagation();toggle(id)};
        for(const name of ["dblclick","pointerdown","contextmenu"])b.addEventListener(name,ev=>ev.stopPropagation());
      }
      buttons.set(id,b);badge(id);
    }
    badge(shelf);
    for(const [id,e] of open){
      if(id===shelf?!getNotes(id).length:!buttons.has(id))close(id);
      else populate(e);
    }
    schedule();
  }
  layer.addEventListener("wheel",ev=>{
    if(ev.ctrlKey||ev.metaKey)return;
    const scrollable=el=>el&&el.scrollHeight>el.clientHeight;
    if(scrollable(ev.target.closest("textarea"))||scrollable(ev.target.closest(".memoList")))ev.stopPropagation();
  });
  for(const name of ["pointerdown","pointermove","pointerup","pointercancel","click","dblclick","contextmenu","dragover","drop"]){
    layer.addEventListener(name,ev=>{if(name==="drop"||name==="dragover")ev.preventDefault();ev.stopPropagation()});
  }
  // Duplicating a shot must never turn a private remark into a shared edit.
  function cloneFor(ids,rows){
    for(const [from,to] of ids){
      const card=rows.find(x=>x.id===to);
      if(!card)continue;
      if(card.inputs)card.inputs=card.inputs.filter(id=>byId.get(id)?.kind!=="note");
      for(const n of getNotes(from))rows.push({id:crypto.randomUUID(),kind:"note",parent:to,memoFor:[to],
        x:card.x+card.w+32,y:card.y,w:280,h:166,text:n.text||"",...(n.memoSummary?{memoSummary:true}:{})});
    }
  }
  function owners(){
    const result=new Map();
    for(const [owner,notes] of groups){
      for(const n of notes)if(!result.has(n.id))result.set(n.id,owner);
    }
    return result;
  }
  function reveal(owner,noteId){
    const id=owner||shelf;
    if(!open.has(id))toggle(id);
    const e=open.get(id);
    if(!e)return;
    e.offset=null;e.el.style.zIndex=++front;layout();
    const field=[...e.list.querySelectorAll("textarea")].find(f=>f.dataset.noteId===noteId);
    if(field){
      e.list.scrollTop=field.parentElement.offsetTop-e.list.offsetTop;
      field.focus({preventScroll:true});
    }
  }
  return {owners,reveal,refresh,schedule,reset,cloneFor,toggle,toolbar:()=>toggle(shelf),
    toggleCurrent:o=>eligible(o)?toggle(o.id):toggle(shelf),
    key(e,flush){
      const field=root.activeElement;
      if(!field?.closest(".nodeMemoPanel"))return false;
      const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
      if(mod&&k==="s"){e.preventDefault();flush()}
      if(k==="escape"||mod&&k==="enter"){
        e.preventDefault();close(field.closest(".nodeMemoPanel").dataset.owner);main.focus({preventScroll:true});
      }
      return true;
    }};
}
