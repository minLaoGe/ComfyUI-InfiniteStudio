const clean = text => String(text ?? '').replace(/[*#\x60]/g, '').replace(/：/g, ':').trim()
const face = /(?:正面)?(?:面部|脸部|人脸|头部|头像|脸|五官)(?:正面)?大?特写/

// Require a layout as well as all four shots. "正面面部特写" does not
// count as a front full-body view.
export function detectSheet(text) {
  const s = clean(text).replace(/\s/g, '')
  if (!face.test(s) || !/全身/.test(s)) return false
  if (/分(?:开|别)生成[四4]张|(?:不要|无需|不需要|禁止|取消|去掉).{0,5}(?:特写|拼图|同图|[三四]视图|[正侧背]面全身)/.test(s)) return false
  const layout = /同图|同一(?:张|幅|个)?(?:图|画)|一张.{0,8}(?:图|画)|一幅画|一图|设定图|拼图|拼版|排版|并排|四联|四格|四视图|三视图/
  if (!layout.test(s) && !/左[边侧半].{0,45}右[边侧半]/.test(s)) return false
  if (/全身三视图|三视图.{0,4}全身/.test(s)) return true
  const views = s.replace(new RegExp(face, 'g'), '|')
    .replace(/面|视图|视角|角度|图|照|立绘|三个|三种|站立/g, '')
  const list = views.replace(/[、，,和与及+＋/／()（）]/g, '')
  return /正侧[背后]全身|全身正侧[背后]/.test(list) ||
    [/正全身|全身正/, /侧全身|全身侧/, /[背后]全身|全身[背后]/].every(re => re.test(views))
}

const choice = /(?:首选|使用|选用|采用|改为|只要|只用|优先|风格\s*:)\s*(真人|3D|国漫)(?:摄影|写实|风格)?/gi
function styleOf(source, prefix = '') {
  // Paired "真人:" and "3D:" headings are alternate templates. Prefer the
  // character's CG styling unless the user explicitly selects live action.
  const positive = source.replace(/(?:非|不是|不要|不能像|禁止|避免)\s*(?:真人|写实|照片|3D|国漫)/gi, '')
  const selected = [...positive.matchAll(choice)].at(-1)?.[1]
  const real = selected ? selected === '真人' : /真人|实拍|人像摄影/.test(positive) && !/3D|国漫|CG建模/i.test(positive)
  // A requested medium such as watercolor should not acquire the default CG look.
  if (!selected && !real && !/3D|国漫|CG建模/i.test(positive) &&
      /画风|风格|水墨|水彩|工笔|油画|版画|素描|线稿|彩铅|插画|手绘|2D|watercolor|illustration/i.test(prefix)) return ''
  return real ? '真人摄影，自然肤质，柔和影棚光' : '3D国漫动画角色，精细CG建模，PBR材质，细腻哑光肤质，柔和均匀的影棚光'
}

// In a pasted template these headings end the character description. In a
// connected prefix they precede it. Keep its visual cues, not the page layout.
function prefixDetails(prefix, style) {
  const sections = prefix.split(/(?:^|\n)\s*(真人|3D)\s*:/i)
  let text = sections[0]
  for (let i = 1; i < sections.length; i += 2) {
    if ((sections[i] === '真人') === style.startsWith('真人')) text += '\n' + sections[i + 1]
  }
  text = text.replace(/(?:人物生成|人物群像|人物|风格|提示词|画面)?前缀\s*:/g, '')
    .replace(/(?:形象描述|外貌描述|角色描述|人物描述|外观描述)\s*:/g, '')
    .replace(/(?:输出|分辨率\s*:?)?\s*[48]\s*[kKＫｋ]/g, '')
  return character(text).filter(s =>
    !/拼版|排版|并排|左[边侧半]|右[边侧半]|同一[张幅]|一张图|一幅画|四[联格]|缩小版|群像|^(正|侧|背|后)$/.test(s) &&
    !(style.startsWith('真人') && /3D|国漫|CG建模|PBR/i.test(s)))
}

function character(source) {
  const name = source.match(/(?:名字|姓名)\s*:\s*([^\n，,。；;]+)/)?.[1].trim()
  const description = source.split(/(?:形象描述|外貌描述|角色描述|人物描述|外观描述)\s*:/).at(-1).trim()
  // Stop before the repeated style/layout suffix. Keep all appearance,
  // clothing and pose details in the actual description, across lines.
  const body = description.split(/(?:人物生成前缀|人物群像前缀)\s*:|\n\s*(?:真人|3D)\s*:/i)[0]
    .replace(/(?:名字|姓名|代称|别名)\s*:[^\n]*/g, '')
    .replace(choice, '')
    .replace(/(?:单人|人物)?(?:正面站立|面向镜头|正对镜头|全身入镜|从头顶到鞋底完整可见|全身立绘|纯白背景|纯白底)/g, '')
    .replace(/(?:真人|3D|风格)\s*:|(?:3D)?(?:动漫|国漫|漫剧)(?:风格)?|超精细建模|PBR材质渲染|非?真人摄影/gi, '')
    .replace(/(\d+岁(?:男性|女性|女子|男子)?)(?=身高|身材|身形)/g, '$1，')
  const details = body.split(/[，,。；;、\n]/).map(s => s.trim()).filter(s => s &&
    !/全身|特写|视图|侧面|正面|背面|镜头|[左右][侧边]是|设定图|同图|三视|四视|拼图|权重|[%％]|真人|生成|前缀|禁止|无需|^单人$/.test(s))
  return [...new Set([name, ...details].filter(Boolean))]
}

const angles = {
  front: '正面全身，人物站立，脸、双肩和脚尖正对镜头',
  side: '90度纯侧面全身，人物向画面左侧站立，鼻尖、胸口与脚尖一致朝左，双肩重叠，只见一只眼睛',
  back: '180度背面全身，人物背对镜头站立，头部也背向观众，不回头，只见后脑、后背与鞋跟',
  portrait: '正面面部特写，平视镜头，双眼清晰，头顶至下巴占满画面，完整呈现脸部轮廓'
}

export function sheetPrompts(text, promptPrefix) {
  const source = clean(text)
  const prefix = clean(promptPrefix)
  // A stale prefix must never cut text from a changed or legacy prompt.
  const linked = prefix && source.startsWith(prefix) && /^(?:[ \t]*\r?\n|$)/.test(source.slice(prefix.length))
  const style = styleOf(source, linked ? prefix : '')
  const details = linked
    ? [...new Set([...prefixDetails(prefix, style), ...character(source.slice(prefix.length).trim())])]
    : character(source)
  const prompts = {}
  for (const [view, angle] of Object.entries(angles)) {
    const portrait = view === 'portrait'
    const framing = portrait ? '脸部居中' : '从头顶到鞋底完整入镜，人物居中，四周留白'
    const visible = details.filter(part => {
      if (linked) part = part.replace(/手绘|手工|手稿/g, '')
      if (portrait) return !/身高|身形|身材|肩宽|肩窄|双肩|手|臂|肘|腰间|及腰|腿|膝|脚|鞋|靴|裤|裙|上身|下身|袖|衣|外套|口袋|站立/.test(part)
      if (view === 'back') return !/眼|眉|鼻|唇|下巴|五官|脸|下颌|神情|目光|笑意|回头/.test(part)
      return true
    })
    prompts[view] = [angle, '单人，纯白背景，' + framing, style, visible.join('，'), '单一视角，画面干净无文字'].filter(Boolean).join('。') + '。'
  }
  return prompts
}
