export function boardCleaner({root,request,notify,flush,current,ready,changed,busy,applied}){
  const $=selector=>root.querySelector(selector);
  const clearBox=document.createElement("dialog");
  clearBox.id="clearBoard";
  clearBox.setAttribute("aria-labelledby","clearHeading");
  clearBox.setAttribute("aria-describedby","clearSummary clearWarning");
  clearBox.innerHTML='<strong id="clearHeading">要清空当前画布吗？</strong><div id="clearName"></div>'+
    '<div id="clearSummary" role="status"></div>'+
    '<p id="clearWarning">专属素材将从磁盘永久删除，不进入回收站，无法撤销。其他画布共用的素材和外部文件会保留。</p>'+
    '<label><input type="checkbox">同时删除这张画布</label>'+
    '<div class="row"><span class="fill"></span><button type="button" autofocus>取消</button>'+
    '<button type="button" id="clearConfirm" disabled>确定永久清空</button></div>';
  root.append(clearBox);
  const cancelClear=clearBox.querySelector("button"),confirmClear=$("#clearConfirm"),removeBoard=clearBox.querySelector("input");
  let clearing=false;
  cancelClear.onclick=()=>clearBox.close();
  clearBox.oncancel=e=>{if(clearing)e.preventDefault()};
  clearBox.onclose=()=>{confirmClear.onclick=null;$("main").focus({preventScroll:true})};
  removeBoard.onchange=()=>{confirmClear.textContent=removeBoard.checked?"确定永久删除画布":"确定永久清空"};
  function row(target,pick,trash){
    const el=document.createElement("div"),remove=document.createElement("button");
    el.className="boardChoice";
    pick.title=target.title;
    const title=document.createElement("span");
    title.textContent=pick.textContent;pick.replaceChildren(title);
    remove.type="button";remove.dataset.deleteBoard=target.id;
    remove.title="删除画布「"+target.title+"」";
    remove.setAttribute("aria-label",remove.title);
    remove.innerHTML=trash+"删除";
    remove.onclick=()=>clearBoard(target).catch(e=>notify(e.message));
    el.append(pick,remove);
    return el;
  }
  async function clearBoard(selected){
    $("#boards").hidden=true;
    const {state,board:active}=current(),target=selected||active;
    if(busy(target))return notify("这张画布有任务正在提交或生成，请等待完成后再操作");
    if(!ready())return notify("请等画布保存完成。如有其他页面改动，请先刷新。");
    await flush();
    if(!ready()||changed())return notify("请先确认画布已保存");
    if(clearBox.open)return;
    if(!state.boards.includes(target)||active!==current().board)return notify("画布已变化，请重新选择");
    const revision=state.revision;
    const call=(action,extra={})=>request("/infinite-studio/clear-board",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action,boardId:target.id,revision,...extra})
    });
    const summary=$("#clearSummary");
    $("#clearName").textContent=target.title;
    summary.textContent="正在核对素材和生成记录…";
    $("#clearHeading").textContent=selected?"确定永久删除这张画布？":"要清空当前画布吗？";
    removeBoard.closest("label").hidden=!!selected;
    removeBoard.checked=!!selected;removeBoard.onchange();
    confirmClear.disabled=true;
    clearBox.showModal();
    const token=crypto.randomUUID();clearBox.dataset.token=token;
    try{
      const plan=await call("preview");
      if(!clearBox.open||clearBox.dataset.token!==token)return;
      const size=plan.bytes?"（"+(plan.bytes<104858?"小于 0.1":(plan.bytes/1048576).toLocaleString("zh-CN",{maximumFractionDigits:1}))+" MB）":"";
      summary.textContent="将清除 "+plan.cards+" 张卡片、全部连线、提示词和 "+plan.history+" 条生成记录，永久删除 "+plan.files+" 个专属素材文件"+size+"。"+
        (plan.shared?"保留 "+plan.shared+" 个共用文件。":"");
      confirmClear.disabled=false;
      confirmClear.onclick=async()=>{
        if(clearing)return;
        confirmClear.disabled=true;
        if(!ready()||changed()||busy(target)||state.revision!==revision||current().board!==active){
          summary.textContent="画布已变化，请取消后重新确认。";return;
        }
        clearing=true;cancelClear.disabled=removeBoard.disabled=true;
        summary.textContent="正在清空，请稍候…";
        try{
          const result=await call("confirm",{stamp:plan.stamp,remove:removeBoard.checked});
          // Preserve live job objects on other boards while the queue is polling.
          const others=state.boards.filter(b=>b!==target);
          state.boards=result.state.boards.map(b=>others.find(other=>other.id===b.id)||b);
          state.active=active===target?result.state.active:active.id;
          state.revision=result.state.revision;
          state.finished=(state.finished||[]).filter(r=>r.boardId!==target.id);
          applied(state.boards.find(b=>b.id===state.active),state.active!==result.state.active);
          clearBox.close();
          notify(result.failed?"画布已清空，有 "+result.failed+" 个素材文件未能删除":(removeBoard.checked?"已删除画布":"已清空画布")+" · 已永久删除 "+plan.files+" 个素材文件");
        }catch(e){
          summary.textContent=e.status===409?e.message:"无法确认删除结果，请刷新页面核对。";
        }finally{
          clearing=false;cancelClear.disabled=removeBoard.disabled=false;
        }
      };
    }catch(e){
      if(clearBox.dataset.token===token)summary.textContent=e.status===404?"请重启 ComfyUI 以启用画布清理功能。":e.message;
    }
  }
  return {show:clearBoard,row,get open(){return clearBox.open},get clearing(){return clearing}};
}
