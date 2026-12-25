import test from 'node:test'
import assert from 'node:assert/strict'
import {boardCleaner} from '../web/clear-board.mjs'
import {queuePanel} from '../web/queue.mjs'

// Exercise only the controls and callbacks used by the dialogs. No browser,
// ComfyUI server, saved boards, file operations or network access are needed.
function controls() {
  const elements = [], fixed = new Map()
  const get = selector => {
    const match = elements.find(el=>el.id && '#'+el.id===selector)
    if (match) return match
    if (!fixed.has(selector)) fixed.set(selector,doc.createElement())
    return fixed.get(selector)
  }
  const doc = {
    createElement(tag) {
      const el = {
        ownerDocument:doc,tag,children:[],dataset:{},value:'',style:{removeProperty(){},setProperty(){}},
        querySelector:get, closest:get, classList:{remove(){}},
        append(...items){this.children.push(...items)},
        replaceChildren(...items){this.children=items},
        get childElementCount(){return this.children.length},
        showModal(){this.open=true},
        close(){this.open=false;this.onclose?.()},
        setAttribute(){}, before(){}, focus(){}, remove(){}
      }
      elements.push(el)
      return el
    }
  }
  return {doc,get,elements,root:doc.createElement('div')}
}

function cleanerFixture(t) {
  const {doc,root,get} = controls()
  const original = Object.getOwnPropertyDescriptor(globalThis,'document')
  globalThis.document = doc
  t.after(()=>{
    if (original) Object.defineProperty(globalThis,'document',original)
    else delete globalThis.document
  })
  const a={id:'A',title:'First'}, b={id:'B',title:'Second'}
  const state={boards:[a,b],active:'A',revision:'r1',finished:[{boardId:'A'},{boardId:'B'}]}
  const calls=[], applied=[]
  let busyBoard
  const cleaner = boardCleaner({
    root, current:()=>({state,board:a}), flush:async()=>{}, notify:()=>{},
    ready:()=>true, changed:()=>false, busy:board=>board===busyBoard,
    applied:(...args)=>applied.push(args),
    async request(_,options) {
      const data=JSON.parse(options.body)
      calls.push(data)
      if(data.action==='preview')return {stamp:'approved-plan',cards:2,files:1,history:1}
      return {state:{boards:[{id:'A'}],active:'A',revision:'r2'}}
    }
  })
  return {state,a,b,get,cleaner,calls,applied,busy:board=>{busyBoard=board}}
}

test('clear starts with a preview, keeps the board by default and blocks stale approvals', async t=>{
  const {state,get,cleaner,calls,applied}=cleanerFixture(t)
  await cleaner.show()
  assert.deepEqual(calls,[{action:'preview',boardId:'A',revision:'r1'}])
  assert.equal(get('input').checked,false)
  state.revision='new-revision'
  await get('#clearConfirm').onclick()
  assert.equal(calls.length,1)
  assert.equal(applied.length,0)
})

test('deleting an inactive board respects its own busy state and keeps live objects from the active board', async t=>{
  const {state,a,b,get,cleaner,calls,applied,busy}=cleanerFixture(t)
  busy(b)
  await cleaner.show(b)
  assert.equal(calls.length,0)
  busy(a)
  await cleaner.show(b)
  assert.equal(get('input').checked,true)
  assert.equal(get('label').hidden,true)
  assert.equal(calls.length,1)
  await get('#clearConfirm').onclick()
  assert.deepEqual(calls[1],{action:'confirm',boardId:'B',revision:'r1',stamp:'approved-plan',remove:true})
  assert.equal(state.boards[0],a)
  assert.equal(applied[0][0],a)
  assert.deepEqual(state.finished,[{boardId:'A'}])
})

function queueFixture(t,results=[]) {
  const {root,get,elements}=controls()
  const writes=[]
  let queue
  const panel=queuePanel({
    root, active:()=>true, notify:()=>{}, find:id=>({label:id}), getCompleted:()=>results,
    request:async()=>queue,
    api:{async fetchApi(path,opts){
      const data=JSON.parse(opts.body)
      writes.push([path,opts.method,data])
      queue.queue_pending=queue.queue_pending.filter(row=>!data.delete.includes(row[1]))
      return {ok:true}
    }}
  })
  t.after(()=>panel.hide())
  function set(pending,running=[]) {
    const rows=ids=>ids.map((id,i)=>[i,id,{}])
    queue={queue_running:rows(running),queue_pending:rows(pending)}
  }
  return {get,elements,writes,panel,set,display:()=>panel.display(queue)}
}

test('clearing pending jobs skips jobs that started or arrived during confirmation', async t=>{
  const {get,writes,panel,set,display}=queueFixture(t)
  set(['starting','remove'])
  display()
  get('#clearPending').onclick()
  assert.equal(panel.confirming,true)
  assert.equal(writes.length,0)
  set(['remove','new'],['starting'])
  await get('#confirmDequeue').onclick()
  assert.deepEqual(writes,[['/queue','POST',{delete:['remove']}]])
  assert.equal(panel.takeRemoved('remove'),true)
  assert.equal(panel.takeRemoved('remove'),false)
  assert.equal(panel.takeRemoved('starting'),false)
  assert.equal(panel.takeRemoved('new'),false)
  assert.equal(panel.confirming,false)
})

test('completed tab hides pending deletion and searches saved results across boards, newest first', t=>{
  const results=[
    {id:'1',title:'Workshop',summary:'Blue sky',board:'First',created:1},
    {id:'2',title:'Garden',summary:'Twilight',board:'Second',created:2}
  ]
  const {elements,get,writes}=queueFixture(t,results)
  elements.find(e=>e.tag==='button'&&e.textContent==='已完成').onclick()
  assert.equal(get('#clearPending').hidden,true)
  const titles=()=>get('#queueRows').children.map(el=>el.children[1].children[0].textContent)
  assert.deepEqual(titles(),['Garden','Workshop'])
  const search=get('#completedFilter')
  search.value='FIRST sky'
  search.oninput()
  assert.deepEqual(titles(),['Workshop'])
  assert.equal(writes.length,0)
})
