/* 模块六：验证方法学与 UVM */
window.QBANK = window.QBANK || [];
window.QBANK.push(

{ id: 'u01', m: 'verify', t: 'single', d: 1, tag: 'UVM 组件',
  q: 'UVM 中，属于 uvm_component 派生类、会构成树形层次结构的是（）。',
  o: ['uvm_sequence_item', 'uvm_driver', 'uvm_transaction', 'uvm_object'],
  a: 1,
  e: 'uvm_component 派生类（driver、monitor、sequencer、agent、env、test 等）挂在 UVM 树上，有 parent 和层次路径；uvm_object 派生类（sequence_item、sequence 等）不构成树。' },

{ id: 'u02', m: 'verify', t: 'single', d: 1, tag: 'UVM 组件',
  q: 'UVM 中 driver 的主要职责是（）。',
  o: ['从 sequencer 获取 transaction，并转换为 DUT 的引脚时序', '收集覆盖率', '比对期望值与实际值', '生成时钟和复位'],
  a: 0,
  e: 'driver 通过 seq_item_port 从 sequencer 取 item，按协议驱动 DUT 端口；monitor 观察总线并重建 transaction；scoreboard 负责比对。' },

{ id: 'u03', m: 'verify', t: 'single', d: 1, tag: 'UVM 组件',
  q: 'UVM 中，sequence 的作用是（）。',
  o: ['产生并发送 transaction/item，控制激励场景', '直接驱动 DUT 引脚', '收集功能覆盖率', '管理寄存器模型'],
  a: 0,
  e: 'sequence 描述激励序列，通过 sequencer 把 item 发给 driver；sequence 可复用、可嵌套，virtual sequence 还能协调多个 agent。' },

{ id: 'u04', m: 'verify', t: 'single', d: 2, tag: 'UVM 组件',
  q: 'UVM factory 机制的主要用途是（）。',
  o: ['在不修改原有代码的情况下替换组件或 transaction 的类型', '自动生成时钟', '编译 C 代码', '替代 UVM phase'],
  a: 0,
  e: 'factory 允许按类型名创建对象，并可通过 override（按类型或实例路径）把原类型替换为子类，实现可配置、可复用的验证环境。' },

{ id: 'u05', m: 'verify', t: 'single', d: 2, tag: 'UVM 组件',
  q: 'UVM 中 config_db 的典型用途是（）。',
  o: ['在组件之间传递配置参数、虚拟接口和对象句柄', '存储覆盖率数据', '生成随机种子', '编译 RTL'],
  a: 0,
  e: 'config_db 以层次路径为键传递配置，常见用法是在 test 中 set 虚拟接口、超时时间、是否带覆盖率等，在 build_phase 中 get。它替代了早期的 set_config_* 系列。' },

{ id: 'u06', m: 'verify', t: 'single', d: 2, tag: 'phase 与机制',
  q: 'UVM 的 build_phase 与 connect_phase 的执行顺序通常是（）。',
  o: ['build 自顶向下，connect 自底向上', 'build 自底向上，connect 自顶向下', '两者都自顶向下', '两者都自底向上'],
  a: 0,
  e: 'build_phase 需要父组件先创建子组件，因此自顶向下；connect_phase 需要子组件已存在，通常自底向上连接。run_phase 中各组件并行执行。' },

{ id: 'u07', m: 'verify', t: 'single', d: 2, tag: 'phase 与机制',
  q: 'UVM 中 objection 机制的作用是（）。',
  o: ['阻止 run_phase 提前结束，直到所有 objection 被撤销', '锁定随机种子', '禁止 factory override', '控制复位'],
  a: 0,
  e: '组件在开始工作时 raise_objection，结束时 drop_objection；只有所有 objection 都撤销后，run_phase 才会结束。它用于控制仿真时长，避免测试提前退出。' },

{ id: 'u08', m: 'verify', t: 'single', d: 2, tag: 'phase 与机制',
  q: 'virtual sequence 的主要作用是（）。',
  o: ['协调多个 agent 的 sequence，实现跨接口的场景', '替代 driver 驱动引脚', '收集代码覆盖率', '生成时钟'],
  a: 0,
  e: 'virtual sequence 不直接绑定某个 sequencer，而是持有多个 sequencer 的句柄，按场景调度不同 agent 的 sequence，适合 SoC 级多接口协同验证。' },

{ id: 'u09', m: 'verify', t: 'single', d: 2, tag: 'UVM 组件',
  q: 'UVM scoreboard 的主要功能是（）。',
  o: ['把 DUT 的实际输出与参考模型的期望值进行比对', '产生激励', '驱动时钟', '统计代码行覆盖率'],
  a: 0,
  e: 'scoreboard 通常通过 analysis port 接收 monitor 采集的 transaction，与参考模型/期望队列比对，发现功能错误。它是自检（self-checking）环境的核心。' },

{ id: 'u10', m: 'verify', t: 'single', d: 2, tag: 'UVM 组件',
  q: 'UVM agent 工作在 passive 模式时（）。',
  o: ['只包含 monitor，不驱动 DUT', '只包含 driver，不包含 monitor', '不产生任何事务', '必须关闭覆盖率'],
  a: 0,
  e: 'passive agent 只观察总线、收集覆盖率或供 scoreboard 使用，不驱动信号；active agent 才包含 driver/sequencer。通过 is_active 配置。' },

{ id: 'u11', m: 'verify', t: 'single', d: 2, tag: 'UVM 组件',
  q: 'UVM 寄存器模型（RAL）的主要作用是（）。',
  o: ['对 DUT 寄存器进行抽象读写、前门/后门访问和镜像检查', '替代 DUT 的存储器', '生成时钟树', '做时序分析'],
  a: 0,
  e: 'RAL 用 uvm_reg_block/uvm_reg 描述寄存器，支持前门（走总线）和后门（直接层次引用）访问，可自动预测镜像值、检查复位值，并支持寄存器覆盖率。' },

{ id: 'u12', m: 'verify', t: 'single', d: 1, tag: '覆盖率',
  q: '功能覆盖率主要衡量（）。',
  o: ['设计功能点是否被激励覆盖到', '代码行是否被执行', '触发器是否翻转', '时钟频率是否达标'],
  a: 0,
  e: '功能覆盖率从规格出发定义覆盖点（如状态、边界值、交叉组合），衡量激励是否覆盖了关心的功能场景；代码覆盖率只说明 RTL 结构是否被执行。' },

{ id: 'u13', m: 'verify', t: 'single', d: 2, tag: '覆盖率',
  q: 'SystemVerilog 中，covergroup 里的 bins 用于（）。',
  o: ['定义需要统计的取值区间或特定值', '定义时钟', '定义随机约束', '定义断言'],
  a: 0,
  e: 'bins 把 coverpoint 的取值划分成统计区间，如 bins low = {[0:3]}；还可定义 ignore_bins、illegal_bins。cross 用于统计多个 coverpoint 的交叉组合。' },

{ id: 'u14', m: 'verify', t: 'single', d: 2, tag: '覆盖率',
  q: '代码覆盖率达到 100%，下列说法正确的是（）。',
  o: ['不代表功能一定被完整验证，仍需功能覆盖率佐证', '说明设计没有 bug', '说明所有时序路径都满足', '可以替代回归测试'],
  a: 0,
  e: '代码覆盖率只说明 RTL 语句/分支/状态机等被执行过，不能证明功能正确；未覆盖的功能场景、边界条件仍可能漏测。功能覆盖率与代码覆盖率应结合看。' },

{ id: 'u15', m: 'verify', t: 'single', d: 2, tag: 'SVA',
  q: '立即断言（immediate assertion）的特点是（）。',
  o: ['在过程块中按执行顺序立即求值', '在时钟沿采样求值', '只能描述跨周期关系', '只在形式验证中使用'],
  a: 0,
  e: '立即断言写在 initial/always/task/function 中，执行到该语句时立即判断，类似软件 assert；并发断言才依托时钟采样、可描述跨周期时序。' },

{ id: 'u16', m: 'verify', t: 'single', d: 2, tag: 'SVA',
  q: 'SVA 中 <code>|-></code> 与 <code>|=></code> 的区别是（）。',
  o: ['|-> 表示同一周期内满足，|=> 表示下一周期满足', '两者完全等价', '|-> 只能用于复位', '|=> 表示前一周期满足'],
  a: 0,
  e: '|-> 是重叠蕴含：前提成立时，后果在同一采样周期成立；|=> 是非重叠蕴含：后果在下一个周期成立，等价于 |-> ##1。' },

{ id: 'u17', m: 'verify', t: 'single', d: 3, tag: 'SVA',
  q: '并发断言在哪个时间区域对信号采样？（）',
  o: ['preponed 区域，采时钟沿前的稳定值', 'observed 区域，采时钟沿后的值', 'reactive 区域，采过程赋值后的值', 'postponed 区域，采仿真结束值'],
  a: 0,
  e: 'SVA 在 preponed 区域采样，即采样时钟沿到来之前的值，避免与时钟沿同时变化的竞争。这也是为什么测试平台驱动最好在时钟沿后稳定再采样。' },

{ id: 'u18', m: 'verify', t: 'single', d: 2, tag: '验证流程',
  q: '形式验证（formal verification）相比仿真验证的主要特点是（）。',
  o: ['不需要构造激励，通过数学方法穷举或证明性质', '只能验证小规模组合逻辑', '必须跑门级网表', '不能发现任何 bug'],
  a: 0,
  e: '形式验证对状态空间做数学分析，可证明断言在所有输入下成立或给出反例，不需要激励；但受状态空间和建模限制，通常与仿真互补。' },

{ id: 'u19', m: 'verify', t: 'single', d: 2, tag: '验证流程',
  q: '回归测试（regression）的主要目的是（）。',
  o: ['在每次修改后重复运行测试集，确认没有引入新的回归缺陷', '只测一次新功能', '替代代码审查', '生成时钟'],
  a: 0,
  e: '回归把已有测试用例批量重跑，结合随机种子和覆盖率统计，快速发现修改引入的退化。通常会按优先级分层，并在夜间跑全量。' },

{ id: 'u20', m: 'verify', t: 'single', d: 2, tag: '验证流程',
  q: '门级后仿（gate-level simulation）通常需要（）来反映真实延时。',
  o: ['SDF 反标文件', 'UVM 寄存器模型', '功能覆盖率', '随机种子'],
  a: 0,
  e: '综合/布局布线后生成网表和 SDF（Standard Delay Format）延时文件，后仿把延时反标到门级网表，可检查时序相关的功能问题和复位/上电行为。' },

{ id: 'u21', m: 'verify', t: 'single', d: 2, tag: '验证流程',
  q: '验证计划（verification plan）的核心内容是（）。',
  o: ['把规格拆成可验证的功能点、激励场景、检查方法和覆盖率目标', '只列出要用的 EDA 工具', '只记录 bug 数量', '只定义时钟频率'],
  a: 0,
  e: '验证计划从设计规格出发，列出功能点、边界条件、接口协议、异常场景、检查手段（scoreboard/断言）和覆盖率目标，是验证工作的主线。' },

{ id: 'u22', m: 'verify', t: 'single', d: 2, tag: '覆盖率',
  q: '覆盖率收敛（coverage closure）通常指（）。',
  o: ['所有覆盖点达到目标，未覆盖项已分析并确认合理', '代码行覆盖率达到 100%', '仿真时间达到上限', '用例数量达到 1000'],
  a: 0,
  e: '收敛不是单纯追求数字 100%，而是逐项分析未覆盖 bin：补充激励、调整约束、确认不可达或冗余，并记录理由。功能覆盖与代码覆盖都要评估。' },

{ id: 'u23', m: 'verify', t: 'single', d: 2, tag: '验证流程',
  q: '随机验证中，改变随机种子的主要目的是（）。',
  o: ['产生不同的激励组合，扩大覆盖范围', '提高仿真速度', '固定测试结果', '改变时钟频率'],
  a: 0,
  e: '同一测试在不同种子下会生成不同激励，有助于发现边界和罕见组合。回归中通常跑多个种子，并记录失败种子以便复现。' },

{ id: 'u24', m: 'verify', t: 'single', d: 2, tag: '验证流程',
  q: '黑盒验证与白盒验证的主要区别是（）。',
  o: ['黑盒只通过接口观察，白盒可观察内部信号与结构', '黑盒必须用形式验证', '白盒不需要激励', '两者完全等价'],
  a: 0,
  e: '黑盒验证只依赖外部接口和规格，贴近用户视角；白盒验证可访问内部信号、覆盖内部状态，便于定位问题。工程上常结合使用。' },

{ id: 'u25', m: 'verify', t: 'multi', d: 2, tag: 'phase 与机制',
  q: '关于 UVM phase，下列说法正确的有（）。',
  o: ['build_phase 用于创建和配置组件', 'connect_phase 用于连接各组件端口', 'run_phase 中组件并行执行', 'run_phase 在 build_phase 之前执行'],
  a: [0, 1, 2],
  e: 'UVM 先执行 build、connect 等 function phase，再进入 run_phase；run_phase 中各组件并行运行，由 objection 控制结束。run 不可能在 build 之前。' },

{ id: 'u26', m: 'verify', t: 'multi', d: 2, tag: '覆盖率',
  q: '关于验证覆盖率，下列说法正确的有（）。',
  o: ['功能覆盖率从规格定义覆盖点', '代码覆盖率包括行、分支、状态机等', '断言覆盖率可统计断言被触发的次数', '代码覆盖率达到 100% 就证明设计没有 bug'],
  a: [0, 1, 2],
  e: '功能覆盖、代码覆盖、断言覆盖各有侧重；代码覆盖 100% 只说明结构被执行，不能证明功能正确，仍需功能覆盖和检查机制。' },

{ id: 'u27', m: 'verify', t: 'multi', d: 2, tag: 'UVM 组件',
  q: '下列属于 uvm_component 派生类的有（）。',
  o: ['uvm_driver', 'uvm_monitor', 'uvm_sequencer', 'uvm_sequence'],
  a: [0, 1, 2],
  e: 'driver、monitor、sequencer、agent、env、test 都是 uvm_component，会挂到 UVM 树上；uvm_sequence 和 uvm_sequence_item 是 uvm_object，不构成树形层次。' }

);
