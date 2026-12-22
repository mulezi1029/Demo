// 文件上传 FSM 综合练习 · Node 24 · node upload-fsm.practice.ts
// 只替换 createUpload 的占位实现，可自由添加类型、函数及转换表。
// 自己设计完整转换表。至少一组状态和事件有多条候选规则，分离 Guard、上下文计算与 Effect。
// read 返回当前快照。can 返回是否可执行。preview 返回新快照或 undefined。
// can 和 preview 不提交、不调用业务函数。dispatch 对有效事件先提交再调用业务函数。
// 没有明确允许的事件一律忽略，保留快照引用，不触发副作用。
//
// 初始 idle，进度和重试次数为 0，其他字段 null。调用方保证每次启动都传入全新 ID。
// idle / completed / cancelled 收 START，清空上轮数据，进入 uploading，调用 start(id,0)。
// uploading 接受匹配当前 ID 的回调。PROGRESS 只接受严格递增的 1~99 整数，保留 ID。
// COMPLETE 进入 completed，进度 100。FAIL 进入 failed，记录错误。两者均不调用业务函数。
// uploading 收 PAUSE 暂停为 paused，调用 abort(旧ID)。paused 收 RESUME 从原进度用新 ID 启动。
// failed 收 RETRY，network 且 retryCount < 2 时增加次数，清错并从原进度启动。
// network 已重试 2 次或错误为 denied 时，RETRY 进入 blocked，调用 notify(错误)，保留错误。
// uploading / paused / failed / blocked 收 CANCEL 进入 cancelled，清空进度、次数和错误。
// 仅从 uploading 取消时调用 abort(旧ID)。所有离开 uploading 的转换清除当前 ID。
// 未提及的字段保持不变。通过显式事件模拟异步回调，无需计时器或网络。
import assert from 'node:assert/strict'

type Failure = 'network' | 'denied'
type Input =
  | {type:'START'|'RESUME'|'RETRY', id:string}
  | {type:'PAUSE'|'CANCEL'}
  | {type:'PROGRESS', id:string, percent:number}
  | {type:'COMPLETE', id:string}
  | {type:'FAIL', id:string, error:Failure}

type View = Readonly<{
  state:'idle'|'uploading'|'paused'|'failed'|'blocked'|'cancelled'|'completed'
  id:string|null
  percent:number
  retryCount:number
  error:Failure|null
}>
interface Effects {
  start(id:string, offset:number):void
  abort(id:string):void
  notify(error:Failure):void
}
interface Upload {
  read():View
  can(event:Input):boolean
  preview(event:Input):View|undefined
  dispatch(event:Input):void
}

function createUpload(effects:Effects):Upload {
  // TODO 自行组织内部数据和转换逻辑。View 仅约定对外可观察的字段。
  throw new Error('待实现 createUpload')
}

// 验收区。每一步都检查查询纯度、转换结果、提交顺序与调用次数。
const base:View = {state:'idle',id:null,percent:0,retryCount:0,error:null}
function scenario(){
  const log:unknown[] = []
  const api:Upload = createUpload({
    start:(id,offset)=>log.push(['start',id,offset,api.read()]),
    abort:id=>log.push(['abort',id,api.read()]),
    notify:error=>log.push(['notify',error,api.read()])
  })
  assert.deepEqual(api.read(),base)
  function step(event:Input, patch?:Partial<View>, call?:unknown[]){
    const before = Object.freeze(api.read())
    const expected = patch && {...before,...patch}
    const label = before.state+' '+JSON.stringify(event)
    assert.equal(api.can(event),!!patch,label)
    assert.deepEqual(api.preview(event),expected,label)
    assert.equal(api.read(),before,label)
    assert.deepEqual(log,[],label)
    api.dispatch(event)
    assert.deepEqual(api.read(),expected ?? before,label)
    if (!patch) assert.equal(api.read(),before,label)
    assert.deepEqual(log.splice(0),call ? [[...call,expected]] : [],label)
  }
  return step
}
const a = scenario()
a({type:'PAUSE'})
a({type:'START',id:'A'},{state:'uploading',id:'A'},['start','A',0])
a({type:'START',id:'duplicate'})
a({type:'PROGRESS',id:'A',percent:35},{percent:35})
for(const percent of [-1,0,20,35,36.5,100,101]) a({type:'PROGRESS',id:'A',percent})
a({type:'PAUSE'},{state:'paused',id:null},['abort','A'])
a({type:'COMPLETE',id:'A'})
a({type:'RESUME',id:'B'},{state:'uploading',id:'B'},['start','B',35])
a({type:'FAIL',id:'A',error:'network'})
a({type:'PROGRESS',id:'A',percent:90})
a({type:'COMPLETE',id:'A'})
a({type:'COMPLETE',id:'B'},{state:'completed',id:null,percent:100})
a({type:'COMPLETE',id:'B'})
a({type:'START',id:'C'},{...base,state:'uploading',id:'C'},['start','C',0])
a({type:'CANCEL'},{...base,state:'cancelled'},['abort','C'])
a({type:'START',id:'D'},{state:'uploading',id:'D'},['start','D',0])
a({type:'PAUSE'},{state:'paused',id:null},['abort','D'])
a({type:'CANCEL'},{state:'cancelled'})
for(const error of ['network','denied'] as const){
  const b = scenario()
  b({type:'START',id:'0'},{state:'uploading',id:'0'},['start','0',0])
  b({type:'PROGRESS',id:'0',percent:42},{percent:42})
  const limit = error==='network'?2:0
  for(let i=0;i<=limit;i++){
    b({type:'FAIL',id:String(i),error},{state:'failed',id:null,error})
    const id=String(i+1)
    if(i<limit){
      b({type:'RETRY',id},{state:'uploading',id,retryCount:i+1,error:null},['start',id,42])
      b({type:'COMPLETE',id:String(i)})
    }else{
      b({type:'RETRY',id},{state:'blocked'},['notify',error])
    }
  }
  b({type:'RETRY',id:'x'})
  b({type:'CANCEL'},{...base,state:'cancelled'})
}
console.log('PASS · 上传、暂停恢复、过期回调、重试限制、取消与副作用顺序')
