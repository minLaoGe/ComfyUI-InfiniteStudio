import {queueProgress} from "./progress.mjs?v=studio20-image1";

export function sortQueue(rows){
  return rows.slice().sort((a,b)=>Number(a[0])-Number(b[0])||(a[1]<b[1]?-1:a[1]>b[1]?1:0));
}
export function queuePanel({root,api,request,notify,previewMedia,find,go,active,copyButton,getCompleted=()=>[],onResult=()=>{},onInterrupt=()=>{},onDequeue=()=>{}}){
  const q=s=>root.querySelector(s),panel=q("#queuePanel"),rows=q("#queueRows"),note=q("#queueNote");
  const create=(tag,text,cls)=>{
    const el=panel.ownerDocument.createElement(tag);
    if(text)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const progress=queueProgress({api,create,header:q('[data-do=queue]')});
  const tabs=create("div",null,"queueTabs");
  tabs.setAttribute("role","group");tabs.setAttribute("aria-label","任务状态");
  const liveTab=create("button","进行中"),doneTab=create("button","已完成");
  const search=create("input");
  search.id="completedFilter";search.type="search";search.placeholder="搜索提示词、作品名或画布";
  search.setAttribute("aria-label",search.placeholder);
  tabs.append(liveTab,doneTab);note.before(tabs,search);
  const pageSize=16;
  let busy=false,timer,lastKey="",completed=false,limit=pageSize;
  const clear=create("button","清空等待");
  clear.id="clearPending";clear.disabled=true;
  clear.title="删除 ComfyUI 中所有尚未开始的任务";
  q('[data-do=reloadQueue]').before(clear);
  const confirmation=create("dialog"),heading=create("strong"),summary=create("p"),actions=create("div",null,"row");
  confirmation.id="queueConfirm";heading.id="queueConfirmTitle";summary.id="queueConfirmText";
  confirmation.setAttribute("aria-labelledby",heading.id);
  confirmation.setAttribute("aria-describedby",summary.id);
  const cancel=create("button","取消"),confirm=create("button","确定删除");
  cancel.autofocus=true;confirm.id="confirmDequeue";
  actions.append(create("span",null,"fill"),cancel,confirm);
  confirmation.append(heading,summary,actions);root.append(confirmation);
  const removed=new Set();
  let waiting=[],selection=[];
  function ask(ids,title){
    if(!ids.length||busy||confirmation.open)return;
    selection=ids.slice();
    heading.textContent=title;
    summary.textContent="将从 ComfyUI 队列删除所选的 "+selection.length+" 个等待任务。正在运行的任务、已完成的作品和之后加入的任务都会保留。";
    confirm.textContent="确定删除 "+selection.length+" 项";
    confirmation.showModal();
  }
  clear.onclick=()=>ask(waiting,"清空全部等待任务？");
  cancel.onclick=()=>confirmation.close();
  confirmation.oncancel=e=>{if(busy)e.preventDefault()};
  confirm.onclick=async()=>{
    if(busy||!confirmation.open)return;
    busy=true;confirm.disabled=cancel.disabled=true;
    try{
      const before=await request("/queue");
      const pending=new Set(before.queue_pending.map(row=>row[1]));
      const ids=selection.filter(id=>pending.has(id));
      if(!ids.length){notify("所选任务已不在等待队列中");return}
      for(const id of ids)if(find(id))removed.add(id);
      // ComfyUI only looks in its pending heap for these IDs. Never interrupt a job that started meanwhile.
      const response=await api.fetchApi("/queue",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({delete:ids})});
      if(!response.ok)throw new Error("队列操作失败");
      const after=await request("/queue");
      const remaining=new Set([...after.queue_running,...after.queue_pending].map(row=>row[1]));
      for(const id of ids)if(remaining.has(id))removed.delete(id);
      display(after);
      const count=ids.filter(id=>!remaining.has(id)).length;
      notify(count?"已移除 "+count+" 个等待任务":"所选任务已开始，未删除");
      onDequeue();
    }catch(e){
      notify("无法确认删除结果，请刷新队列核对",5500);
    }finally{
      busy=false;confirm.disabled=cancel.disabled=false;
      confirmation.close();await refresh();
    }
  };
  function setView(done){
    completed=done;lastKey="";limit=pageSize;rows.replaceChildren();rows.scrollTop=0;
    search.hidden=!done;
    clear.hidden=done;
    liveTab.setAttribute("aria-pressed",String(!done));
    doneTab.setAttribute("aria-pressed",String(done));
    note.textContent=done?"":"正在读取队列…";
  }
  setView(false);
  liveTab.onclick=()=>{if(completed){setView(false);refresh()}};
  doneTab.onclick=()=>{if(!completed){setView(true);refresh()}};
  search.oninput=()=>{limit=pageSize;rows.scrollTop=0;showResults()};

  const dateFormat=new Intl.DateTimeFormat("zh-CN",{
    year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"
  });
  function resultCard(result){
    const {id,title,board,summary,created,url,video,name}=result;
    const el=create("article",null,"queueItem queueResult");
    const thumb=create("div",null,"resultThumb");
    const media=previewMedia?.(url,!!video,false,name||title||"")||create(video?"video":"img");
    if(!previewMedia){
      if(video){
        media.muted=true;media.playsInline=true;media.preload="metadata";
      }else{
        media.loading="lazy";media.decoding="async";media.alt=name||title||"";
      }
      media.onerror=()=>{thumb.textContent="预览不可用"};
      media.src=video&&!url.includes("#")?url+"#t=0.05":url;
    }
    thumb.append(media,create("span",video?"视频":"图片"));
    const copy=create("div",null,"resultCopy");
    const heading=create("b",title||name||"未命名作品");
    heading.title=[board,title,name].filter(Boolean).join(" · ");
    const info=create("div",null,"resultInfo");
    const time=create("time","时间未知");
    if(created>0&&Number.isFinite(new Date(created).valueOf())){
      time.dateTime=new Date(created).toISOString();
      time.textContent=dateFormat.format(created);
    }
    info.append(create("span",board||"未命名画布"),time);
    const description=create("p",summary||name||"");
    description.title=summary||"";
    const controls=create("div",null,"row");
    async function act(action){
      if(action!=="download")hide();
      try{await onResult(action,id)}
      catch(error){notify(error.message||"无法打开作品",5500)}
    }
    el.onclick=()=>{
      const selection=root.getSelection?.()||el.ownerDocument.getSelection();
      if(selection&&!selection.isCollapsed&&el.contains(selection.anchorNode))return;
      act("locate");
    };
    for(const [action,label] of [["locate","定位"],["preview","预览"],["download","下载"]]){
      const button=create("button",label);
      button.dataset.resultAction=action;
      button.onclick=e=>{e.stopPropagation();act(action)};
      controls.append(button);
    }
    if(copyButton)controls.append(copyButton(()=>summary||name||title,summary?"复制完整提示词":"复制作品名"));
    copy.append(heading,info,description,controls);
    el.append(thumb,copy);
    return el;
  }
  // Read the persisted board items even when the server has no queue history.
  function showResults(){
    if(panel.hidden||!completed)return;
    const all=getCompleted(),query=search.value.trim().toLowerCase();
    const terms=query.split(/\s+/);
    const matches=all.filter(o=>{
      if(!query)return true;
      const text=[o.summary,o.title,o.board,o.name].join(" ").toLowerCase();
      return terms.every(t=>text.includes(t));
    }).sort((a,b)=>(b.created||0)-(a.created||0));
    const page=matches.slice(0,limit);
    const key=JSON.stringify([query,all.length,matches.length,page]);
    if(key===lastKey)return;
    lastKey=key;
    note.textContent=(query?"找到 "+matches.length+" 件，共 "+all.length+" 件":"全部画布 · "+all.length+" 件作品")+" · 最新在前";
    const scroll=rows.scrollTop;
    rows.replaceChildren(...page.map(resultCard));
    if(!matches.length)rows.append(create("p",query?"没有匹配的作品，试试其他关键词。":"暂无已完成的作品，生成后会显示在这里。","emptyQueue"));
    if(matches.length>page.length){
      const more=create("button","加载更多","queueMore");
      more.onclick=()=>{limit+=pageSize;showResults()};
      rows.append(more);
    }
    rows.scrollTop=scroll;
  }
  // Only a non-empty ID from a running row may reach /interrupt.
  // An empty request to ComfyUI would interrupt unrelated work.
  const stopping=new Map();
  function isStopping(id){return (stopping.get(id)||0)>Date.now()}
  function interruptControls(el,controls,id){
    if(typeof id!=="string"||!id.trim())return;
    const stop=create("button","强制中断");
    stop.dataset.interrupt=id;
    stop.title="停止这条任务，保留其他排队任务";
    const question=create("div",null,"stopConfirm");
    const cancel=create("button","取消"),confirm=create("button","确认中断");
    cancel.dataset.cancelInterrupt=id;confirm.dataset.confirmInterrupt=id;
    question.append(create("span","停止当前任务及后续步骤？其他任务将继续。"),cancel,confirm);
    question.setAttribute("role","alert");
    function reflect(){
      const waiting=isStopping(id);
      stop.textContent=waiting?"正在中断…":"强制中断";
      stop.disabled=waiting;
      question.remove();stop.hidden=false;
    }
    stop.onclick=()=>{
      if(isStopping(id))return;
      stop.hidden=true;el.append(question);cancel.focus({preventScroll:true});
    };
    cancel.onclick=()=>{reflect();stop.focus({preventScroll:true})};
    confirm.onclick=async()=>{
      if(panel.hidden||completed||!rows.contains(question)||isStopping(id))return;
      stopping.set(id,Infinity);reflect();
      try{
        await request("/interrupt",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt_id:id})});
        // A 200 only acknowledges the request. Queue/history decide its actual outcome.
        stopping.set(id,Date.now()+15000);
        notify("已请求中断，正在等待当前运算停止");
        onInterrupt(id);
      }catch(e){
        stopping.delete(id);
        notify("中断请求失败，请重试 · "+e.message,5500);
      }finally{reflect();await refresh()}
    };
    reflect();controls.append(stop);
  }
  function display(queue){
    const pending=sortQueue(queue.queue_pending),running=queue.queue_running;
    waiting=pending.map(row=>row[1]).filter(id=>typeof id==="string"&&id);
    clear.disabled=!waiting.length;
    clear.textContent=waiting.length?"清空等待 ("+waiting.length+")":"清空等待";
    for(const row of running)removed.delete(row[1]);
    q("#queueCount").textContent=String(running.length+pending.length);
    progress.sync(running);
    if(panel.hidden)return;
    if(completed)return showResults();
    for(const [id,until] of stopping)if(until!==Infinity&&(!isStopping(id)||!running.some(row=>row[1]===id)))stopping.delete(id);
    note.textContent="运行中 "+running.length+" · 等待 "+pending.length+" · 仅等待任务可调序";
    const signature=JSON.stringify([running,pending].map(group=>group.map(row=>[row[1],row[0],find(row[1])?.label,isStopping(row[1])])));
    if(signature===lastKey)return;
    lastKey=signature;
    const scroll=rows.scrollTop;
    rows.replaceChildren();
    function row(data,i,live){
      const [,id,,extra]=data,meta=extra?.infinite_studio,own=find(id);
      const el=create("div",null,"queueItem"+(live?" live":""));
      const heading=create("div",null,"row");
      heading.append(create("small",live?"运行中":"等待 "+(i+1)),create("b",own?.label||meta?.title||"ComfyUI 工作流"));
      el.append(heading);
      if(own)el.append(create("p",own.summary));
      else el.append(create("p","任务 "+String(id||"未知").slice(0,8)));
      if(live)progress.attach(el,id);
      const controls=create("div",null,"row");
      if(own){
        const view=create("button","定位");view.onclick=()=>{hide();go(id)};
        controls.append(view,create("span","","fill"));
      }
      if(copyButton)controls.append(copyButton(()=>own?.prompt||own?.summary||[meta?.title,id].filter(Boolean).join("\n"),own?.prompt?"复制完整提示词":"复制任务信息"));
      if(live)interruptControls(el,controls,id);
      if(!live&&meta?.task_id){
        for(const [action,label,disabled] of [["top","置顶",i===0],["up","上移",i===0],["down","下移",i===pending.length-1],["bottom","置底",i===pending.length-1]]){
          const button=create("button",label);button.disabled=disabled;
          button.dataset.move=action;
          button.onclick=async()=>{
            if(busy)return;
            busy=true;
            try{
              const updated=await request("/infinite-studio/priority",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt_id:id,action})});
              notify("已调整至等待队列第 "+updated.position+" 位");
            }catch(e){notify("无法改序 · "+e.message,5500)}
            finally{busy=false;await refresh()}
          };
          controls.append(button);
        }
      }
      if(!live&&typeof id==="string"&&id){
        const remove=create("button","删除","deletePending");
        remove.title="删除这条等待任务";
        remove.onclick=()=>ask([id],"删除第 "+(i+1)+" 个等待任务？");
        controls.append(remove);
      }
      if(controls.childElementCount)el.append(controls);
      rows.append(el);
    }
    running.forEach((data,i)=>row(data,i,true));
    progress.paint();
    pending.forEach((data,i)=>row(data,i,false));
    if(!rows.childElementCount)rows.append(create("p","暂无任务，点击生成后可在这里查看进度。","emptyQueue"));
    rows.scrollTop=scroll;
  }
  async function refresh(){
    clearTimeout(timer);
    if(!active())return;
    try{
      if(completed&&!panel.hidden)showResults();
      else display(await request("/queue"));
    }
    catch{if(!completed)note.textContent="等待 ComfyUI 连接…"}
    finally{clearTimeout(timer);if(active()&&!panel.hidden)timer=setTimeout(refresh,2500)}
  }
  function hide(){panel.hidden=true;clearTimeout(timer);q('[data-do=queue]').classList.remove("active")}
  function toggle(){
    if(!panel.hidden)return hide();
    panel.hidden=false;lastKey="";q('[data-do=queue]').classList.add("active");refresh();
  }
  api.addEventListener?.("status",e=>{
    const n=e.detail?.exec_info?.queue_remaining;
    if(Number.isInteger(n))q("#queueCount").textContent=String(n);
    if(n===0)progress.sync([]);
    if(active()&&!panel.hidden)refresh();
  });
  return {refresh,toggle,hide,display,isStopping,checkpoint:progress.checkpoint,
    get confirming(){return confirmation.open},takeRemoved:id=>removed.delete(id)};
}
