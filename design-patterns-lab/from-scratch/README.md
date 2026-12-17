# 从朴素实现到设计模式

从一张 100 元的会员票开始，把一个能工作的 `if` 分支逐步改成可替换的算法，最后亲手写出座位图的水平移动策略。每章都给出需求演变、能运行的代码、一次调用追踪和一项独立手写任务。最后把多个模式用在同一次拖拽上。

**[从第 1 章开始](lessons/01-strategy/README.md)** · [一维拖拽到二维编辑器](lessons/22-seat-editor/README.md) · [回到影院选座练习场](../README.md)

## 先跑第一章

推荐用 Node.js 24，演示和手写验收只用 Node 内置能力，直接读取 TypeScript。已有 Demo 仓库时先切换到 `feat/design-patterns-lab` 分支。在仓库根目录执行以下命令。

```bash
cd design-patterns-lab/from-scratch
node lab.mjs guide
```

打开生成的 **`guide.html`**。可以用左右方向键切换步骤，手机上方可切换章节。第 2～4 步先在草稿区试写，再展开代码或运行结果。草稿只保留在当前页面，刷新即清空。讲义显示生成时的代码和演示结果，编辑源码后重新生成即可。练习代码在本地编辑器里运行，浏览器不执行草稿。

也可以只用命令行。下面的数字依次表示章号和可选的步骤号。

```bash
node lab.mjs learn 1       # 阅读第一章和实际运行结果
node lab.mjs learn 1 3     # 单看需求变化
node lab.mjs learn 1 4     # 逐步重构，回放同一批输入
node lab.mjs learn 1 8     # 只看独立题、当前作答及复盘问题
node lab.mjs check 1       # 验收第一章的手写代码
```

第一章只需改 [practice.ts](lessons/01-strategy/practice.ts) 里 `horizontalMove` 的函数体。将整段 TODO 和占位异常换成你的实现。从 (10,20) 拖到 (37,54)，检查返回值，也检查调用后的两个输入。学完可以直接提交函数和两道思考题的回答做 Code Review。

## 每章怎么练

| 步骤 | 动手做什么 | 观察结果 |
| --- | --- | --- |
| 1　原始需求 | 列出用户动作、输入与期望 | 什么必须保持不变 |
| 2　朴素实现 | 先写最短的可工作版本 | 旧需求能否跑通 |
| 3　需求变化 | 加一个约束或让第二个调用方接入 | 找到第一个错误或重复修改点 |
| 4　逐步重构 | 先提取职责，再引入契约或对象 | 新旧输入都能解释 |
| 5　代码拆解 | 从一次调用追到返回值与副作用 | 谁选择、谁持有、谁执行 |
| 6　实现对比 | 对照函数、对象或邻近模式 | 何时保留简单写法 |
| 7　项目应用 | 追踪一次实际交互和边界 | 从哪里调用，由谁清理 |
| 8　独立编码 | 改一处练习，运行指定章验收 | 两级提示和两道复盘问题 |

每章的 `README.md` 可直接在 GitHub 阅读。`steps.ts` 按步骤保留各版本，`show(步骤, 说明, 实际, 期望)` 会断言每个例子的观察结果。旧版中的反例有意保留错误现象，便于比较修复前后。第 5 步回看第 4 步的代码。`practice.ts` 是你的作答文件，`cases.mjs` 是可阅读的黑盒检查。各章独立，可以跳过或重练。练习中金额、库存和接口都为本地模拟。

## 课程目录

1～8 章对应原练习场的八关，保留同步和异步两种责任链。第 6 章的 FSM 是状态建模方法。9～15 章扩展之前讲过的模式。16～21 章收录对比或知识地图里出现过的主题，可按需选学。第 22 章综合应用，无需完成所有选学章。

### 主线一 · 从计价到异步锁座

| 章节 | 贯穿案例 | 手写任务 | 验收 |
| --- | --- | --- | --- |
| [01　策略模式 Strategy](lessons/01-strategy/README.md) | 票价算法 → 座位移动 | [horizontalMove](lessons/01-strategy/practice.ts) | [共 4 项](lessons/01-strategy/cases.mjs) |
| [02　适配器模式 Adapter](lessons/02-adapter/README.md) | 合作票源 → 内部座位 | [toSeat](lessons/02-adapter/practice.ts) | [共 3 项](lessons/02-adapter/cases.mjs) |
| [03　观察者模式 Observer](lessons/03-observer/README.md) | 选座通知 → 独立退订 | [createFeed](lessons/03-observer/practice.ts) | [共 3 项](lessons/03-observer/cases.mjs) |
| [04　命令模式 Command](lessons/04-command/README.md) | 连续拖拽 → 一次撤销 | [createHistory](lessons/04-command/practice.ts) | [共 3 项](lessons/04-command/cases.mjs) |
| [05　状态模式 State](lessons/05-state/README.md) | 座位点击 → 工具行为 | [createTool](lessons/05-state/practice.ts) | [共 3 项](lessons/05-state/cases.mjs) |
| [06　有限状态机 FSM](lessons/06-fsm/README.md) | 订单流转 → 异步竞态 | [reduce](lessons/06-fsm/practice.ts) | [共 3 项](lessons/06-fsm/cases.mjs) |
| [07　责任链 Chain of Responsibility](lessons/07-chain/README.md) | 锁座 → 同步短路 | [createCheck](lessons/07-chain/practice.ts) | [共 3 项](lessons/07-chain/cases.mjs) |
| [08　异步责任链 Async Chain](lessons/08-async-chain/README.md) | 锁座 → 请求次序与重试 | [createGate](lessons/08-async-chain/practice.ts) | [共 3 项](lessons/08-async-chain/cases.mjs) |

### 主线二 · 创建、扩展与协作

| 章节 | 贯穿案例 | 手写任务 | 验收 |
| --- | --- | --- | --- |
| [09　门面模式 Facade](lessons/09-facade/README.md) | 分散的购票步骤 → 统一入口 | [createSave](lessons/09-facade/practice.ts) | [共 3 项](lessons/09-facade/cases.mjs) |
| [10　工厂与工厂方法 Factory Method](lessons/10-factory/README.md) | 工具初始化 → 可替换创建步骤 | [createSelection](lessons/10-factory/practice.ts) | [共 3 项](lessons/10-factory/cases.mjs) |
| [11　装饰器模式 Decorator](lessons/11-decorator/README.md) | 渲染座位 → 组合标记 | [withAudit](lessons/11-decorator/practice.ts) | [共 3 项](lessons/11-decorator/cases.mjs) |
| [12　代理模式 Proxy](lessons/12-proxy/README.md) | 座位详情 → 按需访问 | [guard](lessons/12-proxy/practice.ts) | [共 3 项](lessons/12-proxy/cases.mjs) |
| [13　中介者模式 Mediator](lessons/13-mediator/README.md) | 画布与列表 → 跨组件协作 | [connect](lessons/13-mediator/practice.ts) | [共 3 项](lessons/13-mediator/cases.mjs) |
| [14　组合模式 Composite](lessons/14-composite/README.md) | 座位与分区 → 递归统计 | [availableIds](lessons/14-composite/practice.ts) | [共 3 项](lessons/14-composite/cases.mjs) |
| [15　单例模式 Singleton](lessons/15-singleton/README.md) | 共享资源 → 明确作用域 | [oncePerEditor](lessons/15-singleton/practice.ts) | [共 3 项](lessons/15-singleton/cases.mjs) |

### 选学 · 对比与迁移

| 章节 | 贯穿案例 | 手写任务 | 验收 |
| --- | --- | --- | --- |
| [16　发布订阅 Pub/Sub](lessons/16-pubsub/README.md) | 直接通知 → 按事件名分发 | [createBus](lessons/16-pubsub/practice.ts) | [共 3 项](lessons/16-pubsub/cases.mjs) |
| [17　备忘录模式 Memento](lessons/17-memento/README.md) | 撤销操作 → 恢复快照 | [snapshot](lessons/17-memento/practice.ts) | [共 3 项](lessons/17-memento/cases.mjs) |
| [18　模板方法 Template Method](lessons/18-template-method/README.md) | 导出流程 → 固定顺序与可变步骤 | [ImportFlow.run](lessons/18-template-method/practice.ts) | [共 3 项](lessons/18-template-method/cases.mjs) |
| [19　享元模式 Flyweight](lessons/19-flyweight/README.md) | 海量座位 → 共享只读样式 | [makePool](lessons/19-flyweight/practice.ts) | [共 3 项](lessons/19-flyweight/cases.mjs) |
| [20　建造者模式 Builder](lessons/20-builder/README.md) | 座位排配置 → 分步构建 | [createBuilder](lessons/20-builder/practice.ts) | [共 3 项](lessons/20-builder/cases.mjs) |
| [21　原型模式 Prototype](lessons/21-prototype/README.md) | 已有排布 → 复制新区 | [duplicate](lessons/21-prototype/practice.ts) | [共 3 项](lessons/21-prototype/cases.mjs) |

### 综合 · 场馆座位图编辑器

| 章节 | 贯穿案例 | 手写任务 | 验收 |
| --- | --- | --- | --- |
| [22　综合实战 Seat Editor](lessons/22-seat-editor/README.md) | 拖拽、预检、撤销与通知 | [createDrag](lessons/22-seat-editor/practice.ts) | [共 5 项](lessons/22-seat-editor/cases.mjs) |

## 从代码回到前端交互

前八章和既有的 [React 版](../react/README.md) 对应，可以在同一仓库对照。两个项目的代码彼此独立，不会把新题的空白模板带入原应用。

| 学完 | 在原项目做一次操作 | 从这里追调用 |
| --- | --- | --- |
| 01、02 | 切票种、换票源，观察金额与库存 | [计价](../practice/01-strategy.js) 和 [适配](../practice/02-adapter.js) |
| 03、04 | 选择两座、清空、撤销，观察记录次数 | [useBooking.js](../react/src/useBooking.js) 和 [theater.js](../src/theater.js) |
| 05、06 | 锁座后点击座位，超时后再试 | [Cinema.jsx](../react/src/Cinema.jsx) 和 [转换函数](../practice/06-fsm.js) |
| 07、08 | 同时模拟三个异常，比较同步和异步检查 | [同步预检](../practice/07-chain.js) 和 [请求顺序](../practice/08-async-chain.js) |

**综合实战**　先读 [演示里的会话和命令](lessons/22-seat-editor/steps.ts)，再实现 [二维拖拽](lessons/22-seat-editor/practice.ts)。按下建立会话，连续移动只产生预览，松手先校验再提交，取消时不提交。用 `node lab.mjs check 22` 检查 100 次移动、取消、越界、重复松手和跨会话撤销。重点解释一次操作和一次指针事件的区别。

## 怎样判断真正学会了

演示通过说明给出的例子可复现。手写题通过说明代码满足已列出的行为，还需要你能解释契约、职责和适用边界。可以把下面这段话和你的代码一起交给学习助手。

> 请只评审我当前这一题。按行为正确性、TypeScript 契约、职责与副作用、设计模式理解四方面，结合我的代码和一个边界输入逐项说明。先给最小提示，留给我修正。通过后换一个场景，只增加一个难点。

## 检查项目

```bash
node lab.mjs test       # 全部演示与章节结构，不运行手写作答
node lab.mjs check 8    # 示例，单独检查异步责任链
npm ci                  # 仅在需要类型检查时安装开发依赖
npm run typecheck       # TypeScript 严格检查
```

`check` 显示各用例结果。退出码 0 表示本题通过，2 表示全部待作答，1 表示有失败或参数无效。Node 直接运行 TypeScript 会移除类型标注，检查类型请单独运行 `npm run typecheck`。

本目录不依赖父目录的运行时代码，可以单独复制练习。上面的 React 对照链接需要保留父目录。生成的讲义包含本地作答文件的内容，默认由 Git 忽略。
