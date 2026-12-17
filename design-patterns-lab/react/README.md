# Pattern Lab · 影院选座 React 版

用 React 19 运行同一套影院选座练习。六关共 18 个行为用例和 22 个手动操作步骤。订单、票源和出票均在本地模拟。

## 在本地启动

使用 Node.js 20 或更高版本。在 Demo 仓库根目录执行以下命令。

```bash
cd design-patterns-lab/react
npm ci
npm run dev
```

打开 <http://127.0.0.1:5173/>。保存练习文件后，开发服务器会重新构建并刷新页面，订单也会回到初始状态。端口被占用时可设置环境变量 `PORT`。

在同一目录运行 `npm run build` 会生成可双击打开的 **`dist/index.html`**。这一个文件包含 React、样式、海报和练习代码，离线也能用。修改源码后需要重新构建才会更新离线版。

## 先试一关

1. 展开「命令模式」，点「开始跟练」。每次跟练都从自营票源、标准票、D5 和 D6 开始，合计 ¥96。
2. 点橙框里的「清空」。合计应变为 ¥0，「锁定座位」禁用，「撤销」可用。
3. 点「下一步」，再点橙框里的「撤销」。两座应一起恢复。打开「选座记录」，应看到清空和恢复两次变更。
4. 点「返回任务」和「验证本关」，查看 3 项验收结果。「运行全部」会重新运行六关。

跟练中的「上一步」「下一步」只切换说明，实际操作由你完成。「从头开始」重置当前订单并回到第一步。页面上的完成数根据代码验收结果计算。

仓库里的六关已有实现。想从头练习，可以在单独的副本中使用[最初的六个练习模板](https://github.com/mulezi1029/Demo/tree/c363bbe239c8024f371c4ce0c301803164079568/design-patterns-lab/practice)。起步版有 13 项待完成，全部验收和浏览器测试会在实现相应功能后通过。

## 从 React 组件追到设计模式

两版直接共用 [practice/](../practice/) 中的六个文件。改动会在两版生效。业务规则、输入示例与各关要求见[原版练习说明](../README.md#六个需求)。

| 想观察的行为 | React 入口 | 对应练习 |
| --- | --- | --- |
| 选双人票，D5、D6 从 ¥96 变为 ¥84 | [Checkout](src/Cinema.jsx) 的票种下拉框 | [策略模式](../practice/01-strategy.js) |
| 换到合作票源，A2 变为已售 | [useBooking](src/useBooking.js) 中的 `newOrder` | [适配器模式](../practice/02-adapter.js) |
| 一次选座同时更新计数和记录 | [useBooking](src/useBooking.js) 中的两个订阅 | [观察者模式](../practice/03-observer.js) |
| 一次撤销整次清空 | [Toolbar](src/Cinema.jsx) 中的撤销与重做 | [命令模式](../practice/04-command.js) |
| D5 锁定时给出提示，解锁后可取消 | [SeatMap](src/Cinema.jsx) 的座位按钮 | [状态模式](../practice/05-state.js) |
| 超时保留选座，出票后结束订单 | [Checkout](src/Cinema.jsx) 发出的订单事件 | [有限状态机](../practice/06-fsm.js) |

### 为什么既有快照又有订阅？

[createTheater](../src/theater.js) 持有当前订单。选座、计价和锁座都先调用它的方法，执行结束后 `useBooking` 获取新的界面快照。这样 React 能读取更新后的命令栈，也能显示单独切换票种或订单阶段的结果。

订单的 `subscribe` 仅在已选座位发生变化时通知。计数和记录在 `useEffect` 中各自订阅，换票源、重置或卸载时注销。试试切换会员票再锁座，合计和按钮会改变，变更次数仍然保持为零。

[Exercises.jsx](src/Exercises.jsx) 调用与命令行相同的 [runChecks](../tests/cases.js)。[lessons.js](src/lessons.js) 把[图解中的每一步](../guide/chapters.js)关联到对应控件或座号。只想调整界面时，可以只改 `react/src/`。

## 验收

在 `design-patterns-lab/react/` 目录执行。

```bash
npm test                          # 18 项行为验收和 5 项基础测试
node ../check.js 4                # 单独跑第 4 关
npx playwright install chromium   # 首次运行浏览器测试时安装
npm run test:e2e                  # 构建后检查六关跟练、订阅、弹窗与离线版
```

浏览器测试会自行启动本地测试服务，使用端口 4173。如已安装 Chromium，可用环境变量 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指定可执行文件路径。
