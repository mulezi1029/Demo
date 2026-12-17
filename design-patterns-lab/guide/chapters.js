// 每个步骤的 rect 表示橙框相对于截图的左边距、上边距、宽度和高度（百分比）。
const chapters = [
  {
    name: '策略模式', file: '01-strategy',
    title: '换一种票，怎么算钱？',
    goal: '保持同一批座位，切换计价规则。双人票每两张减 12 元，剩下一张按原价。',
    steps: [
      {
        action: '左下角「标准票」选「双人票」',
        before: '提示缺少计价规则，票种回到标准票，合计仍是 ¥96。',
        after: '下拉框保留双人票，D5、D6 仍选中，¥96 变为 ¥84。',
        rect: [6.417, 78.887, 7.333, 4.733],
        images: { start: '01-1-start.jpg', before: '01-1-before.jpg', after: '01-1-after.jpg' },
      },
      {
        action: '点 A1，增加第三张票',
        before: '标准票按三张原价计费，合计 ¥144。',
        after: '三张只优惠一次，合计 ¥132。',
        rect: [11.645, 36.893, 2.85, 3.842],
        images: { start: '01-1-after.jpg', before: '01-2-before.jpg', after: '01-2-after.jpg' },
      },
      {
        action: '再点 A2，增加第四张票',
        before: '四张原价合计 ¥192。',
        after: '两对各减 ¥12，合计 ¥168。',
        rect: [15.345, 36.893, 2.852, 3.844],
        images: { start: '01-2-after.jpg', before: '01-3-before.jpg', after: '01-3-after.jpg' },
      },
    ],
  },
  {
    name: '适配器模式', file: '02-adapter',
    title: '换票源后，价格和库存对吗？',
    goal: '从左上角切换票源。看每座单价和 A2 的售出标记，底部保持标准票。',
    steps: [
      {
        action: '「自营票源」选「合作票源」',
        before: '提示暂不支持，回到自营票源。每座 ¥48，合计 ¥96。',
        after: '合作票源每座 ¥42.50，两座合计 ¥85。A2 变成灰色叉号。',
        rect: [6.417, 26.001, 8.083, 3.823],
        images: { start: '02-1-start.jpg', before: '02-1-before.jpg', after: '02-1-after.jpg' },
      },
      {
        action: '点座位图第一排的 A2',
        before: '仍是自营票源，A2 可以选中，三座合计 ¥144。',
        after: 'A2 提示「该座位已售」，座位数仍是 2，合计 ¥85。',
        rect: [15.345, 36.893, 2.852, 3.844],
        images: { start: '02-2-start.jpg', before: '02-2-before.jpg', after: '02-2-after.jpg' },
      },
    ],
  },
  {
    name: '观察者模式', file: '03-observer',
    title: '计数和记录能一起更新吗？',
    goal: '看练习任务下方的「选座记录」。同一个选座动作应同时更新次数和记录。',
    steps: [
      {
        action: '点 A1，增加一个座位',
        before: '座位已选中，右下方仍显示「变更 0 次」。',
        after: '已选 D5、D6、A1，右下方显示「变更 1 次」。',
        rect: [11.645, 36.893, 2.85, 3.842],
        images: { start: '03-1-start.jpg', before: '03-1-before.jpg', after: '03-1-after.jpg' },
      },
      {
        action: '再点一次 A1，取消选择',
        before: '已回到两个座位，计数还是 0。',
        after: '计数变为 2。虽然座位与初始相同，两次操作都应被记录。',
        rect: [11.645, 36.893, 2.85, 3.842],
        images: { start: '03-1-after.jpg', before: '03-2-before.jpg', after: '03-2-after.jpg' },
      },
      {
        action: '打开「选座记录」',
        before: '弹窗已有两行记录，标题却显示变更 0 次。',
        after: '标题为变更 2 次。第 1 行 D5、D6、A1，第 2 行 D5、D6。',
        rect: [61.909, 79.936, 34.091, 6.796],
        images: { start: '03-2-after.jpg', before: '03-3-before.jpg', after: '03-3-after.jpg' },
      },
    ],
  },
  {
    name: '命令模式', file: '04-command',
    title: '能一步撤销整次清空吗？',
    goal: '看座位图右上方的两个箭头。刚重置时它们都应置灰，先制造一条历史记录。',
    steps: [
      {
        action: '点已选座位右边的「清空」',
        before: '座位清空、合计 ¥0，但「撤销」仍是灰色，无法恢复。',
        after: '座位清空、合计 ¥0。「撤销」亮起，「重做」保持灰色。',
        rect: [55.324, 74.124, 2.168, 2.367],
        images: { start: '04-1-start.jpg', before: '04-1-before.jpg', after: '04-1-after.jpg' },
      },
      {
        action: '点座位图右上方「撤销」',
        before: '按钮不可点，停在空座位状态。',
        after: '一次恢复 D5、D6 两座，合计 ¥96。「重做」亮起。',
        rect: [47.656, 25.971, 4.168, 3.883],
        images: { start: '04-1-after.jpg', after: '04-2-after.jpg' },
      },
      {
        action: '点「重做」',
        before: '没有可重做的历史，仍停在清空后的画面。',
        after: '再次清空两座，合计 ¥0。「撤销」再次亮起。',
        rect: [53.324, 25.971, 4.168, 3.883],
        images: { start: '04-2-after.jpg', after: '04-3-after.jpg' },
      },
      {
        action: '再点「撤销」',
        before: '起步版无法走到这一步。',
        after: 'D5、D6 一起回到座位图，合计 ¥96，暂时还能重做清空。',
        rect: [47.656, 25.971, 4.168, 3.883],
        images: { start: '04-3-after.jpg', after: '04-4-after.jpg' },
      },
      {
        action: '点 A1，尝试重做旧操作',
        before: '起步版缺少撤销历史，不能验证这个分支。',
        after: '三座合计 ¥144，「重做」变灰。新操作应丢弃刚才撤销的清空命令。',
        rect: [11.645, 36.893, 2.85, 3.842],
        images: { start: '04-4-after.jpg', after: '04-5-after.jpg' },
      },
    ],
  },
  {
    name: '状态模式', file: '05-state',
    title: '为什么同一个 D5 会有不同反应？',
    goal: '观察座位本身。D5 在 D 排左起第 5 个，锁定后请点座位图上的锁图标。',
    steps: [
      {
        action: '点右下角「锁定座位」',
        before: '已经能看到锁图标。悬停 D5 时，座位标签为「不可选」。',
        after: '同样显示锁图标。悬停 D5 时，标签是「已锁定」。手机上看下一步的点击提示。',
        rect: [46.826, 78.584, 10.667, 5.34],
        images: { start: '05-1-start.jpg', before: '05-1-before.jpg', after: '05-1-after.jpg' },
      },
      {
        action: '点座位图中的 D5 小锁',
        before: '提示「当前座位不可操作」，没有说明原因。',
        after: '提示「该座位已锁定」。D5 不会被取消，合计仍为 ¥96。',
        rect: [28.678, 51.701, 2.85, 3.842],
        images: { start: '05-1-after.jpg', before: '05-2-before.jpg', after: '05-2-after.jpg' },
      },
      {
        action: '点订单右下角「解锁」',
        before: '可正常解锁，座位恢复为勾选状态。',
        after: 'D5、D6 保留选中，锁图标变回对勾。',
        rect: [55.159, 85.865, 2.333, 2.549],
        images: { start: '05-1-after.jpg', before: '05-3-before.jpg', after: '05-3-after.jpg' },
      },
      {
        action: '再点座位图中的 D5',
        before: '解锁后原本就能取消。',
        after: 'D5 取消，剩下 D6，合计 ¥48。与锁定时点击 D5 的效果对比。',
        rect: [28.678, 51.701, 2.85, 3.842],
        images: { start: '05-3-after.jpg', before: '05-4-before.jpg', after: '05-4-after.jpg' },
      },
    ],
  },
  {
    name: '有限状态机', file: '06-fsm',
    title: '订单何时能解锁或出票？',
    goal: '观察订单底部的按钮和状态。先走超时路径，再走出票路径，超时需要手动触发。',
    steps: [
      {
        action: '点「锁定座位」',
        before: '进入锁定，能看到「模拟超时」「解锁」和「确认出票」。',
        after: '订单显示「座位已锁定」，座位和票价暂时不能修改。',
        rect: [46.826, 78.584, 10.667, 5.34],
        images: { start: '06-1-start.jpg', before: '06-1-before.jpg', after: '06-1-after.jpg' },
      },
      {
        action: '点「模拟超时」',
        before: '提示「第 6 关 · 请补齐此状态迁移」，仍然锁定。',
        after: '回到可选座状态，D5、D6 保留，合计 ¥96，可以继续编辑。',
        rect: [49.326, 85.865, 4.667, 2.549],
        images: { start: '06-1-after.jpg', before: '06-2-before.jpg', after: '06-1-start.jpg' },
      },
      {
        action: '重新点「锁定座位」',
        before: '若上一步仍在锁定中，先手动点「解锁」再锁定，或直接测试出票。',
        after: '重新进入锁定状态，准备测试另一条路径。',
        rect: [46.826, 78.584, 10.667, 5.34],
        images: { start: '06-1-start.jpg', before: '06-1-before.jpg', after: '06-1-after.jpg' },
      },
      {
        action: '点「确认出票」',
        before: '提示需要补齐状态迁移，订单仍然锁定。',
        after: '显示「模拟出票成功」和「重新选座」，不能再解锁或编辑这张订单。',
        rect: [48.826, 78.584, 8.667, 5.34],
        images: { start: '06-1-after.jpg', before: '06-2-before.jpg', after: '06-4-after.jpg' },
      },
      {
        action: '点「重新选座」',
        before: '未出票，起步版不会出现这个按钮。',
        after: '新订单从 D5、D6 和 ¥96 开始，重新允许编辑。',
        rect: [48.826, 78.584, 8.667, 5.34],
        images: { start: '06-4-after.jpg', after: '06-1-start.jpg' },
      },
    ],
  },
];

// React 版复用每一步的操作、起步版现象和完成后的预期。
if (typeof module !== 'undefined') module.exports = chapters;
