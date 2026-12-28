import test from 'node:test'
import assert from 'node:assert/strict'
import {referenceIssues, redrawPrompt} from '../web/mentions.mjs'

const teahouse = {id:'scene', name:'茶馆', path:'teahouse.png'}
const guest = {id:'guest', name:'客人', path:'guest.png'}
const actor = {id:'actor', path:'人物/林辰.png'}
const refs = [teahouse, guest, actor]

test('a mistyped alias is located in prose and a second binding repairs it without rewriting the text',()=>{
  const text='场景@茶馆\n\n@客人迎接@林辰。@林晨的桌上放着茶杯。门口还有一位@客人。'
  const bindings=[{id:actor.id,label:'林辰'}]
  const issues=referenceIssues(text,refs,bindings)
  assert.equal(issues.length,1)
  const [issue]=issues
  assert.equal(issue.start,text.indexOf('@林晨'))
  assert.ok(issue.end>issue.start && issue.end<=text.lastIndexOf('@客人'))
  assert.equal(issue.line,3)
  assert.match(issue.message,/[@＠].*林晨/)

  bindings.push({id:actor.id,label:'林晨'})
  assert.deepEqual(referenceIssues(text,refs,bindings),[])
  const render=images=>redrawPrompt(text,images,bindings,'qwen21')
  assert.equal(render(refs),'场景<image1>\n\n<image2>迎接<image3>。<image3>的桌上放着茶杯。门口还有一位<image2>。')
  assert.equal(render([actor,teahouse,guest]),'场景<image2>\n\n<image3>迎接<image1>。<image1>的桌上放着茶杯。门口还有一位<image3>。')
})

test('report every invalid occurrence in source order, including full-width and bare markers',()=>{
  const text='🎬 ＠未连接，@客人\r\n@未连接\n@'
  const issues=referenceIssues(text,refs)
  assert.deepEqual(issues.map(i=>[i.start,i.line]),[
    [text.indexOf('＠'),1],[text.indexOf('@未连接'),2],[text.length-1,3]
  ])
  for(const {start,end,message} of issues){
    assert.ok(start<end && end<=text.length)
    assert.match(message,/[@＠]/)
  }
})

test('same-name pictures require an explicit binding that follows the chosen card',()=>{
  const other={...guest,id:'second',path:'another.png'}
  const both=[guest,other]
  const text='@客人'
  const bindings=[{id:other.id,label:guest.name}]
  const [ambiguous]=referenceIssues(text,both)
  assert.match(ambiguous.message,/同名|重名|多张/)
  assert.deepEqual(referenceIssues(text,both,bindings),[])
  const [disconnected]=referenceIssues(text,[guest],bindings)
  assert.match(disconnected.message,/断开|连接|移除/)
  assert.deepEqual(referenceIssues(text,[other],bindings),[])
})

test('an empty picture slot is invalid until the file is supplied',()=>{
  const slot={id:'slot',name:'夜景',kind:'slot'}
  const text='@夜景'
  const issues=referenceIssues(text,[slot])
  assert.equal(issues.length,1)
  assert.match(issues[0].message,/夜景/)
  assert.deepEqual(referenceIssues(text,[{...slot,kind:'image',path:'night.png'}]),[])
})

test('email addresses, repeated valid mentions and overlapping names do not raise warnings',()=>{
  const text='联系 crew+art@example.org，＠客人站在@客人甲旁，@客人回头。'
  const images=[guest,{id:'leader',name:'客人甲',path:'leader.png'}]
  assert.deepEqual(referenceIssues(text,images),[])
  assert.equal(redrawPrompt(text,images,[],'qwen21'),
    '联系 crew+art@example.org，<image1>站在<image2>旁，<image1>回头。')
})
