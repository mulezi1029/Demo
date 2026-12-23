# Pattern Lab · 影院选座 React 版

用 React 19 运行同一套影院选座练习。八关共 24 个行为用例和 38 个手动操作步骤。订单、票源和出票均在本地模拟。

## 在本地启动

使用 Node.js 20 或更高版本。在 Demo 仓库根目录执行以下命令。

```bash
cd design-patterns-lab/react
npm ci
npm run dev
```

打开 <http://127.0.0.1:5173/>。保存练习文件后，开发服务器会重新构建并刷新页面，订单也会回到初始状态。端口被占用时可设置环境变量 `PORT`。

在同一目录运行 `npm run build` 会生成可双击打开的 **`dist/index.html`**。这一个文件包含 React、样式、海报和练习代码，离线也能用。修改源码后需要重新构建才会更新离线版。

## 第 8 关 · 异步责任链

1. 展开「异步责任链」并点「开始跟练」。在锁座预检区点「模拟全部异常」，再点旁边的「异步锁座」。上方的「锁定座位」仍走第 7 关。
2. 留意「请求中」和已发请求数。起步版同时发出 3 个请求，最终提示「请先登录」。目标是只发出 1 个请求，场次和座位都显示「未发出」。
3. 依次取消「未登录」「场次停售」「座位被占」，每次再点「异步锁座」。目标请求数依次为 2、3、3。同一时刻只有一个接口在等待响应，全部通过才锁座。
4. 只改 [practice/08-async-chain.js](../practice/08-async-chain.js)。保存后点「验证本关」，或在本目录运行 `node ../check.js 8`。验收还会模拟接口抛错。

## 第 7 关 · 责任链模式

1. 展开「责任链模式」，点「开始跟练」。初始订单为自营票源、标准票、D5 和 D6，合计 ¥96。
2. 在「锁座预检」点「模拟全部异常」，再按橙框提示点「锁定座位」。起步版会执行全部检查，提示「座位已被占用」。目标是只提示「请先登录」，后两项均为「未执行」。
3. 依次取消「未登录」「场次停售」「座位被占」，每取消一项就再试一次锁座。完成后应该先看到场次停售，再看到座位被占，最后全部通过并锁座。
4. 修改 [practice/07-chain.js](../practice/07-chain.js)，保存后点「验证本关」。三个用例全部通过后，再走一遍 8 步跟练，核对实际调用顺序。

跟练中的「上一步」「下一步」只切换说明，实际操作由你完成。「从头开始」重置当前订单并回到第一步。页面上的完成数根据代码验收结果计算。

这个分支保留了前七关的实现，第 8 关留给你完成。想从头练习，可以在单独的副本中用[最初的六个练习模板](https://github.com/mulezi1029/Demo/tree/c363bbe239c8024f371c4ce0c301803164079568/design-patterns-lab/practice)替换前六个文件，保留 `07-chain.js` 和 `08-async-chain.js`。

## 从 React 组件追到设计模式

两版共用 [practice/](../practice/) 中的八个文件。改动会在两版生效。业务规则、输入示例与各关要求见[原版练习说明](../README.md#八个需求)。

| 想观察的行为 | React 入口 | 对应练习 |
| --- | --- | --- |
| 选双人票，D5、D6 从 ¥96 变为 ¥84 | [Checkout](src/Cinema.jsx) 的票种下拉框 | [策略模式](../practice/01-strategy.js) |
| 换到合作票源，A2 变为已售 | [useBooking](src/useBooking.js) 中的 `newOrder` | [适配器模式](../practice/02-adapter.js) |
| 一次选座同时更新计数和记录 | [useBooking](src/useBooking.js) 中的两个订阅 | [观察者模式](../practice/03-observer.js) |
| 一次撤销整次清空 | [Toolbar](src/Cinema.jsx) 中的撤销与重做 | [命令模式](../practice/04-command.js) |
| D5 锁定时给出提示，解锁后可取消 | [SeatMap](src/Cinema.jsx) 的座位按钮 | [状态模式](../practice/05-state.js) |
| 超时保留选座，出票后结束订单 | [Checkout](src/Cinema.jsx) 发出的订单事件 | [有限状态机](../practice/06-fsm.js) |
| 遇到第一项异常就停止，后续规则显示未执行 | [Preflight](src/Cinema.jsx) 展示的预检记录 | [责任链模式](../practice/07-chain.js) |
| 登录接口失败后，场次和座位接口都不发出 | [useBooking](src/useBooking.js) 的 `lockAsync` 与预检记录 | [异步责任链](../practice/08-async-chain.js) |

### 为什么既有快照又有订阅？

[createTheater](../src/theater.js) 持有当前订单。选座、计价和锁座都先调用它的方法，执行结束后 `useBooking` 获取新的界面快照。这样 React 能读取更新后的命令栈，也能显示单独切换票种或订单阶段的结果。

订单的 `subscribe` 仅在已选座位发生变化时通知。计数和记录在 `useEffect` 中各自订阅，换票源、重置或卸载时注销。试试切换会员票再锁座，合计和按钮会改变，变更次数仍然保持为零。

[Exercises.jsx](src/Exercises.jsx) 调用与命令行相同的 [runChecks](../tests/cases.js)。[lessons.js](src/lessons.js) 把[图解中的每一步](../guide/chapters.js)关联到对应控件或座号。只想调整界面时，可以只改 `react/src/`。

## 验收

在 `design-patterns-lab/react/` 目录执行。

```bash
npm test                          # 检查共享订单的 10 项回归测试和八关的 24 个行为用例
node ../check.js 8                # 仅验收异步责任链，检查请求顺序和失败重试
npx playwright install chromium   # 首次运行页面测试前准备 Chromium 浏览器
npm run test:e2e                  # 构建离线页后，检查跟练、订阅、弹窗和手机离线操作
```

第 8 关起步时有 3 项行为验收待完成，`npm test` 会返回退出码 1。浏览器测试覆盖起步版和完成版的交互，会自行启动本地测试服务，使用端口 4173。如已安装 Chromium，可用环境变量 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指定可执行文件路径。

## 文件上传实战（第 6、8 课）

在 design-patterns-lab/react 下运行 `npm ci` 和 `npm run dev`，打开 http://127.0.0.1:5173/，在「选座记录」下方选择文件并点击「开始上传」。可用浏览器 Network 限速观察暂停与恢复。单文件上限 20 MiB，每片 512 KiB。开发服务仅在默认本机地址启用，离线 HTML 无法单独接收文件。

```jsx
import FileUpload from './src/upload/FileUpload';

<FileUpload
  checks={[file => file.type === 'application/pdf' ? null : '请选择 PDF']}
  onComplete={({ file, uploadId }) => console.log(file.name, uploadId)}
/>
```

- 第 8 课的 createAsyncChain 先检查空文件、大小，再按顺序执行 checks。每项接收 (file, signal)，返回 null 放行，返回提示字符串拦截，支持 Promise。业务端仍需在服务端校验文件。
- 第 6 课的 upload-machine.ts 与原验收脚本共享。Task 为每次选择创建状态机，用 can 和 preview 决定按钮。暂停中止当前请求，恢复生成新请求 ID，网络失败最多手动重试两次。
- transfer.mjs 使用同一 uploadId 请求 HEAD /uploads/{id}，读取 Upload-Offset（新文件为 0），再 PUT 原始分片，携带 Upload-Offset 和 Upload-Length，响应头返回已写入的下一字节位置。进度只用于展示。替换协议可传 transport({ file, uploadId, endpoint, signal, progress })，成功时 resolve，失败时 reject，永久错误标记 permanent 为 true。
- 文件以 UUID 保存在 react/.uploads/，已忽略 Git 跟踪。取消、换文件或刷新会丢弃前端会话，磁盘上的分片需自行清理。开发服务不提供用户鉴权、过期清理或跨页面续传，请勿公开部署。
- npm test 覆盖真实分片写入、中止、恢复与字节比对。npm run test:e2e 包含浏览器断网重试用例。
