import {connect, newFlow} from './flow.mjs?v=studio18-cast1'

// Local, editable cards. Opening the example never reads a user's media library.
const demo = {
  zh: {
    title: '雨巷茶馆',
    prefix: '雨后清晨，水彩插画，薄雾和暖黄灯光。',
    shots: [
      ['A · 茶馆全景', '从门口看向空茶馆。左侧木窗，右侧茶架，尽头一扇圆窗。'],
      ['B · 茶杯特写', '青瓷杯放在窗边木桌上，杯口升起一缕热气。']
    ]
  },
  en: {
    title: 'Rainy Teahouse',
    prefix: 'Watercolor, mist after the morning rain, warm lantern light.',
    shots: [
      ['A · Wide shot', 'An empty teahouse seen from the door. Windows on the left, tea shelves on the right, a round window ahead.'],
      ['B · Close-up', 'A celadon cup on a wooden table by the window. A curl of steam rises from the rim.']
    ]
  }
}

export function teahouseExample(language) {
  const {title, prefix, shots} = language === 'en' ? demo.en : demo.zh
  const style = {kind:'prefix', id:crypto.randomUUID(), text:prefix, x:0, y:165, w:368, h:208}
  const items = [style]
  for (const [index, [name, prompt]] of shots.entries()) {
    const shot = newFlow('txt2img', name)
    Object.assign(shot, {x:590, y:300*index, tone:index ? 'amber' : 'mint'})
    Object.assign(shot.draft, {size:'1280×720', sheetMode:'off', seed:'428', prompt})
    connect(shot, style, items)
    items.push(shot)
  }
  return {title, items}
}
