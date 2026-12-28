import {imageDefaults, imageDefaultsFor, imageModelFor} from './recipes.mjs?v=tela1'

const directions = [['Right','右侧','90°'],['Back','背面','180°'],['Left','左侧','270°']]
const viewDefaults = {
  viewRightStrength:'65', viewBackStrength:'75', viewLeftStrength:'65',
  viewPromptWeight:'65', viewBlur:'0', viewCrop:'off', viewSeedMode:'offset',
  viewRight:'', viewBack:'', viewLeft:''
}
const menus = {
  imageSampler: ['sampler_name','res_multistep','euler','er_sde','euler_ancestral','dpmpp_2m','heun'],
  imageScheduler: ['scheduler','simple','normal','karras','sgm_uniform','beta']
}
export const imageFields = [...Object.keys(imageDefaults), ...Object.keys(viewDefaults)]
const number = (id,name,min,max,step=1) =>
  `<label>${name}<input id="${id}" type="number" min="${min}" max="${max}" step="${step}" required></label>`

export function imageMarkup(close) {
  return `<div id="imageControls" hidden>
    <div class="row imgHead">
      <strong id="imgHeading">图片参数</strong><span class="fill"></span>
      <button id="resetImage" type="button" title="恢复采样和重绘默认值，保留提示词、模型、尺寸和种子">恢复默认</button>
      <button id="closeImage" type="button" aria-label="关闭图片参数">${close}</button>
    </div>
    <div id="imgLayoutRow" class="imgGrid">
      <label>输出布局<select id="imgLayout"></select></label>
      <label id="redrawBox">重绘强度 %<input id="redrawPct" type="number" min="1" max="100" step="1" required></label>
      <small id="imgLayoutHint"></small>
    </div>
    <div id="viewSettings" hidden>
      <div id="viewRedraw"><div class="imgLine"><b>分方向重绘</b><small>正面使用原图</small></div>
      <div class="imgAngles">${directions.map(([key,label,angle])=>number('view'+key+'Strength',label+' '+angle+'（%）',1,100)).join('')}</div>
      <small>数值越低，原图保留越多。数值越高，视角和物件更容易变化。</small>
      <div class="imgWeights"><label for="viewPromptWeight">方向权重（%）</label>
        <input type="range" id="weightSlider" min="0" max="100" aria-label="方向提示词权重">
        <input type="number" id="viewPromptWeight" min="0" max="100" step="1" required>
      </div>
      <small id="imgRatio"></small>
      <div class="imgGrid">
        <label>参考图裁切<select id="viewCrop"><option value="off">完整参考图</option><option value="sides">左右等比取景</option><option value="legacy">旧版侧裁拉伸</option></select></label>
        ${number('viewBlur','模糊半径 · 0 关闭',0,31)}
        <small id="cropHint"></small>
      </div></div>
      <label>方向种子<select id="viewSeedMode"><option value="offset">按右、后、左递增</option><option value="same">三个方向相同</option></select></label>
      <details id="directionDetails"><summary>右、后、左提示词</summary>
        <small>留空时自动使用主提示词和对应方向。请在主提示词描述场景，把各方向可见的物件和位置写在下方。四宫格由程序拼接。</small>
        ${directions.map(([key,label,angle])=>`<label>${label} ${angle}<textarea id="view${key}" rows="3" placeholder="留空使用默认方向描述" spellcheck="false"></textarea></label>`).join('')}
      </details>
    </div>
    <div class="imgLine"><b>采样参数</b><small id="samplingHint"></small></div>
    <div class="imgGrid">
      ${number('imageSteps','采样步数 Steps',1,10000)}
      ${number('imageCfg','提示引导 CFG',0,100,0.01)}
      <label>采样器<select id="imageSampler"></select></label>
      <label>调度器<select id="imageScheduler"></select></label>
      ${number('imageShift','采样偏移 Shift',0,100,0.01)}
      <div id="imgSeed"></div>
    </div>
    <label>负面提示词<textarea id="negative" rows="3" spellcheck="false" placeholder="不希望出现的内容，留空使用默认空条件"></textarea></label>
    <small id="negativeHint" role="status"></small>
  </div>`
}

export function setupImagePanel({$, api, saveDraft, remember, editing}) {
  const box=$('#settings'), layout=$('#sheetMode'), mode=$('#mode')
  const el=id=>$('#'+id)
  const panel=el('imageControls'), seed=el('seed').closest('label')
  const seedSlot=document.createComment('video seed')
  seed.before(seedSlot)
  const items=el('imgLayout')
  for (const opt of layout.options) items.add(opt.cloneNode(true))
  const putOption=(id,value)=>{
    const field=el(id)
    if (!Array.from(field.options).some(o=>o.value===value)) field.add(new Option(value,value))
    field.value=value
  }
  for (const [id,[, ...choices]] of Object.entries(menus)) {
    for (const v of choices) el(id).add(new Option(v,v))
  }
  // A ComfyUI install can add sampler names. Never replace a saved choice
  // just because the object list was slow to arrive or the server changed.
  api.fetchApi('/object_info/KSampler').then(r=>r.ok?r.json():null).then(info=>{
    const schema=info?.KSampler?.input?.required
    for (const [id,[name]] of Object.entries(menus)) {
      const spec=schema?.[name]
      const choices=Array.isArray(spec?.[0])?spec[0]:spec?.[1]?.options
      if (!choices?.length) continue
      const field=el(id), value=field.value || imageDefaults[id]
      field.replaceChildren(...choices.map(v=>new Option(v,v)))
      putOption(id,value)
    }
  }).catch(()=>{}) // Offline mode keeps the built-in menus.
  const assign=(id,value)=>{if(menus[id])putOption(id,String(value));else el(id).value=value}
  const defaults=()=>({...imageDefaultsFor(el('imageModel').value),...viewDefaults})
  let family
  function changeModel() {
    const model=imageModelFor(el('imageModel').value)
    if (family!==model.family) {
      for (const [id,value] of Object.entries(imageDefaultsFor(model.id))) if(id!=='negative') assign(id,value)
      family=model.family
    }
  }
  function fill(d) {
    family=imageModelFor(d.imageModel).family
    const preset=defaults()
    for (const id of imageFields) {
      const fixed=family==='tela' && id in imageDefaults && id!=='negative'
      assign(id,fixed?preset[id]:d[id]??preset[id])
    }
    el('redrawPct').value=el('strength').value
    el('directionDetails').open=false
  }
  function collect(d) {
    if (!d.mode.endsWith('img')) return
    for (const id of Object.keys(imageDefaults)) d[id]=el(id).value
    if (d.mode==='img2img' && (d.sheetMode==='scene'||Object.keys(viewDefaults).some(id=>el(id).value!==viewDefaults[id]))) {
      for (const id of Object.keys(viewDefaults)) d[id]=el(id).value
    }
  }
  function update(name,characterSheet,referenceCount) {
    const image=mode.value.endsWith('img'), redraw=mode.value==='img2img'
    const scene=redraw&&layout.value==='scene'
    const model=imageModelFor(el('imageModel').value)
    const tela=model.family==='tela', referenceModel=tela || model.family==='qwen'
    box.classList.toggle('imageSettings',image)
    panel.hidden=!image
    if (image && seed.parentNode!==el('imgSeed')) el('imgSeed').append(seed)
    if (!image && seed.parentNode!==box) seedSlot.after(seed)
    for (const menu of [layout,items]) {
      const opt=menu.querySelector('[value="scene"]')
      opt.hidden=!redraw
      opt.disabled=!redraw||referenceCount>1
      opt.title=referenceCount>1?'场景四视图只接收一张母图':''
    }
    if(!image) return
    for(const id of ['imageSteps','imageCfg','imageSampler','imageScheduler','negative']) el(id).closest('label').hidden=tela
    el('imageShift').closest('label').hidden=model.family!=='zimage'
    el('viewRedraw').hidden=referenceModel
    el('resetImage').hidden=tela&&!scene
    el('resetImage').title=tela?'恢复方向种子递增，保留提示词和种子':referenceModel?'恢复当前模型的采样默认值，保留提示词、模型、尺寸和种子':scene?'右、后、左恢复为 65%、75%、65%，方向权重 65%，完整参考图，无模糊。恢复采样默认值，保留提示词、模型和种子。':'恢复采样和重绘默认值，保留提示词、模型、尺寸和种子'
    items.value=layout.value
    el('imgHeading').textContent=name || (redraw?'图生图参数':'文生图参数')
    el('imgHeading').title=el('imgHeading').textContent
    el('redrawBox').hidden=!redraw||scene||referenceModel
    el('imgLayoutHint').textContent=scene?'1536 × 864 · 左上为正面，右上为右侧，右下为背面，左下为左侧。':
      characterSheet?'角色设定图 · 特写、正面、侧面、背面':redraw&&referenceModel?'使用 1 至 '+model.references+' 张参考图，通过提示词描述需要保留和修改的内容。':redraw?'重绘强度越小，画面越接近输入图。':'输出一张图片。连接底图后可选场景四视图。'
    el('viewSettings').hidden=!scene
    el('weightSlider').value=el('viewPromptWeight').value
    const percent=Number(el('viewPromptWeight').value)
    el('imgRatio').textContent=el('viewPromptWeight').validity.valid?
      '方向描述 '+percent+'%　／　主提示词 '+(100-percent)+'%':'请输入 0 到 100 的整数'
    el('cropHint').textContent=({off:'三路使用完整参考图。',sides:'左右取半宽，保持比例。',legacy:'复现旧版的全高侧裁和拉伸。'})[el('viewCrop').value]
    el('samplingHint').textContent=tela?'H3 Image · PDD 6 步 · Euler · CFG 1':scene?'三个方向共用':characterSheet?'四次采样共用':model.label
    el('negativeHint').hidden=tela
    el('negativeHint').textContent=Number(el('imageCfg').value)===1?'CFG 为 1 时，常规采样不使用负面引导。设置大于 1 的 CFG 可启用负面引导。':'提高 CFG 可能增加耗时，建议先小幅调整。'
  }
  el('resetImage').onclick=()=>{
    if (editing()) remember()
    if(family==='tela'){
      assign('viewSeedMode',viewDefaults.viewSeedMode)
      saveDraft()
      return
    }
    for(const [id,value] of Object.entries(defaults())) if (id!=='negative' && !directions.some(([key])=>id==='view'+key))assign(id,value)
    el('redrawPct').value=el('strength').value='65'
    saveDraft()
  }
  el('closeImage').onclick=()=>{box.hidden=true}
  items.oninput=()=>{layout.value=items.value;saveDraft()}
  el('weightSlider').oninput=()=>{el('viewPromptWeight').value=el('weightSlider').value;saveDraft()}
  el('redrawPct').oninput=()=>{
    if(el('redrawPct').validity.valid){el('strength').value=el('redrawPct').value;saveDraft()}
  }
  for (const id of imageFields) el(id).oninput=()=>saveDraft()
  function valid() {
    if (!mode.value.endsWith('img')) return true
    // Settings may be closed when Generate is clicked. Ignore only hidden
    // subsections inside the panel, not the popup containing the panel.
    const bad=[...panel.querySelectorAll('input:invalid')].find(input=>!panel.contains(input.closest('[hidden]')))
    if(!bad)return true
    box.hidden=false
    bad.focus()
    bad.reportValidity()
    return false
  }
  return {fill,collect,update,valid,changeModel}
}
