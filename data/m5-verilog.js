/* 模块五：Verilog / SystemVerilog 语法与建模 */
window.QBANK = window.QBANK || [];
window.QBANK.push(

{ id: 'v01', m: 'verilog', t: 'single', d: 1, tag: '数据类型与语法',
  q: '在 Verilog 中，wire 与 reg 的主要区别是（）。',
  o: ['wire 用于连续赋值和连线，reg 可在过程块中被赋值', 'wire 只能表示时钟，reg 只能表示数据', 'reg 是硬件寄存器，wire 是软件变量', '两者完全等价'],
  a: 0,
  e: 'wire 是网络类型，由连续赋值或模块端口驱动；reg 是过程赋值的目标，可在 always/initial 中赋值。reg 不一定综合成寄存器，组合 always 中的 reg 可能只是连线。' },

{ id: 'v02', m: 'verilog', t: 'single', d: 1, tag: '数据类型与语法',
  q: 'SystemVerilog 中 logic 类型的特点是（）。',
  o: ['可替代大多数 wire/reg 场景，但不能被多个驱动源驱动', '只能用于时序逻辑', '只能用于组合逻辑', '与 bit 完全相同，没有四态'],
  a: 0,
  e: 'logic 是四态类型，可像 reg 一样在过程块赋值，也可像 wire 一样被单驱动源驱动；但它不支持多驱动（如三态总线），多驱动仍需 wire。' },

{ id: 'v03', m: 'verilog', t: 'single', d: 1, tag: '赋值与位宽',
  q: 'Verilog 中的阻塞赋值“=”的含义是（）。',
  o: ['顺序执行，赋值立即完成后再执行下一条语句', '所有赋值在时间步末同时更新', '只能用于时序逻辑', '赋值会被延迟一个时钟周期'],
  a: 0,
  e: '阻塞赋值按书写顺序立即更新，后面的语句能看到新值，适合描述组合逻辑；非阻塞赋值“<=”在时间步末统一更新，适合描述时序逻辑。' },

{ id: 'v04', m: 'verilog', t: 'single', d: 1, tag: '赋值与位宽',
  q: '非阻塞赋值“<=”的特点是（）。',
  o: ['立即更新目标变量', '在时间步结束时统一更新，不阻塞后续语句', '只能用于组合逻辑', '综合后一定生成锁存器'],
  a: 1,
  e: '非阻塞赋值先计算右值，在时间步末再更新左值，因此同一 always 块中多条非阻塞赋值等价于并行更新，可正确建模寄存器行为。' },

{ id: 'v05', m: 'verilog', t: 'single', d: 2, tag: '过程块与建模',
  q: '组合逻辑使用 <code>always @(*)</code> 的好处是（）。',
  o: ['敏感列表自动包含所有读取的信号，减少漏写', '自动生成时钟', '自动插入寄存器', '保证没有毛刺'],
  a: 0,
  e: '@(*) 由工具自动推断敏感信号，避免手写敏感列表遗漏导致仿真与综合不一致。SystemVerilog 中更推荐 always_comb，还会检查变量是否被多驱动。' },

{ id: 'v06', m: 'verilog', t: 'single', d: 2, tag: '过程块与建模',
  q: 'SystemVerilog 的 <code>always_ff</code> 块要求（）。',
  o: ['使用非阻塞赋值，并且只能在一个时钟沿触发', '使用阻塞赋值', '不能包含复位', '必须使用 generate'],
  a: 0,
  e: 'always_ff 明确表示触发器建模，工具会检查：只能有一个时钟事件、变量不能在其他地方被驱动、推荐使用非阻塞赋值。always_comb 用于组合逻辑，always_latch 用于锁存器。' },

{ id: 'v07', m: 'verilog', t: 'single', d: 2, tag: '赋值与位宽',
  q: '执行 <code>wire [4:0] b = 4\'b1010;</code> 后，b 的值是（）。',
  o: ['5\'b01010', '5\'b11010', '5\'b1010', '5\'b10100'],
  a: 0,
  e: '把 4 位无符号数赋给 5 位变量时高位补 0，得到 5\'b01010。只有有符号数才做符号扩展；无符号数一律零扩展。' },

{ id: 'v08', m: 'verilog', t: 'single', d: 2, tag: '赋值与位宽',
  q: '表达式 <code>3\'b101 + 4\'b0011</code> 的位宽和结果分别是（）。',
  o: ['3 位，3\'b000', '4 位，4\'b1000', '5 位，5\'b01000', '7 位，7\'b0001000'],
  a: 1,
  e: 'Verilog 表达式位宽取操作数中最大位宽，即 4 位；5+3=8，4 位可表示，结果为 4\'b1000。若赋给更宽的变量，再按赋值规则扩展。' },

{ id: 'v09', m: 'verilog', t: 'single', d: 2, tag: '赋值与位宽',
  q: '表达式 <code>{2{2\'b10}}</code> 的结果是（）。',
  o: ['2\'b10', '4\'b1010', '4\'b1000', '8\'b10101010'],
  a: 1,
  e: '复制拼接 {n{...}} 把内部位向量重复 n 次，{2{2\'b10}} = 1010，位宽为 2×2=4。拼接 {a,b} 的位宽是各操作数位宽之和。' },

{ id: 'v10', m: 'verilog', t: 'single', d: 2, tag: '数据类型与语法',
  q: 'parameter 与 localparam 的主要区别是（）。',
  o: ['parameter 可在实例化时被覆盖，localparam 不能被覆盖', 'localparam 可以在运行时修改', 'parameter 只能用于模块端口', '两者完全相同'],
  a: 0,
  e: 'parameter 可在例化或 defparam 时重定义，适合做成可配置位宽；localparam 是模块内部常量，不能被外部覆盖，常用于由 parameter 推导出的派生常量。' },

{ id: 'v11', m: 'verilog', t: 'single', d: 2, tag: '数据类型与语法',
  q: '使用 generate for 循环批量例化模块时，循环变量必须声明为（）。',
  o: ['integer', 'genvar', 'reg', 'wire'],
  a: 1,
  e: 'generate 循环变量用 genvar 声明，循环在 elaboration 阶段展开，生成多份并行硬件；它不同于 always 中的 for 循环（描述行为，不一定展开）。' },

{ id: 'v12', m: 'verilog', t: 'single', d: 2, tag: '数据类型与语法',
  q: 'Verilog 中 function 与 task 的主要区别是（）。',
  o: ['function 不能包含时序控制（如 #、@），task 可以', 'function 可以包含 # 延时', 'task 不能有返回值也不能有输出', '两者完全等价'],
  a: 0,
  e: 'function 是纯组合计算，必须有返回值、不能有时序控制；task 可包含延时、事件控制和多个输出，常用于 testbench。可综合代码中应避免在 function/task 中使用不可综合的时序控制。' },

{ id: 'v13', m: 'verilog', t: 'single', d: 1, tag: '数据类型与语法',
  q: '下列 Verilog 系统任务中，用于结束仿真的是（）。',
  o: ['$stop', '$finish', '$display', '$time'],
  a: 1,
  e: '$finish 结束仿真并退出；$stop 暂停仿真进入交互调试；$display 打印信息；$time 返回当前仿真时间。它们都以 $ 开头，属于系统任务/函数。' },

{ id: 'v14', m: 'verilog', t: 'single', d: 2, tag: '数据类型与语法',
  q: '下列选项中，不是 Verilog 标准系统函数/任务的是（）。',
  o: ['$finish', '$head', '$time', '$write'],
  a: 1,
  e: '$head 不是 Verilog/SystemVerilog 的标准系统任务，属于干扰项。常见系统任务还有 $monitor、$readmemh、$random、$fopen 等。' },

{ id: 'v15', m: 'verilog', t: 'single', d: 2, tag: 'SV 数组与随机',
  q: 'SystemVerilog 中，使用前必须先执行 new 操作分配空间的是（）。',
  o: ['动态数组（dynamic array）', '关联数组（associative array）', '压缩数组（packed array）', '固定大小多维数组'],
  a: 0,
  e: '动态数组声明为 int a[]，使用前需 a = new[10]；关联数组 int a[string] 声明后可直接用键访问；压缩数组和固定数组在声明时已确定大小。' },

{ id: 'v16', m: 'verilog', t: 'single', d: 2, tag: 'SV 数组与随机',
  q: 'SystemVerilog 关联数组（associative array）的特点是（）。',
  o: ['用任意类型作为索引，声明后可直接赋值，无需 new', '必须用连续整数索引', '大小固定且不能扩展', '只能存储 4 状态值'],
  a: 0,
  e: '关联数组是稀疏数组，索引可以是整数、字符串等，声明后即可使用，适合存储稀疏数据或查找表；动态数组才需要 new 指定大小。' },

{ id: 'v17', m: 'verilog', t: 'single', d: 2, tag: '数据类型与语法',
  q: '关于压缩数组（packed array）与非压缩数组（unpacked array），下列说法正确的是（）。',
  o: ['压缩数组的位是连续的，可以整体赋值和位选', '非压缩数组的元素在内存中一定连续', '压缩数组不能用于位宽声明', '两者完全等价'],
  a: 0,
  e: '压缩数组如 bit [3:0][7:0] 在内存中连续，可整体赋值、切片；非压缩数组如 int a[4] 元素之间独立，不能直接按位切片。打包结构体（packed struct）也按位连续。' },

{ id: 'v18', m: 'verilog', t: 'single', d: 3, tag: '数据类型与语法',
  q: 'SystemVerilog 中，packed struct 相比普通 struct 的优势是（）。',
  o: ['可以整体赋值、按位切片，并与向量互转', '只能包含类对象', '不需要声明成员类型', '自动分配动态内存'],
  a: 0,
  e: 'packed struct 的成员按位连续存放，可整体赋值、做位选和与位向量转换；普通 struct 默认是 unpacked，成员独立，不能直接按位操作。' },

{ id: 'v19', m: 'verilog', t: 'single', d: 2, tag: '并发与断言',
  q: '下列代码执行后，打印顺序是（）。<pre><code>fork\n  begin #20 $display("A"); end\n  begin #10 $display("B"); end\njoin_none\n#5 $display("C");</code></pre>',
  o: ['C B A', 'B C A', 'A B C', '只打印 C'],
  a: 0,
  e: 'fork…join_none 启动两个子线程后立即返回，主线程继续执行；5 个时间单位时打印 C，10 时打印 B，20 时打印 A，因此顺序是 C、B、A。join 会等待所有线程，join_any 等待任一线程。' },

{ id: 'v20', m: 'verilog', t: 'single', d: 3, tag: 'SV 数组与随机',
  q: '约束 <code>src dist {0 := 30, [1:3] := 90};</code> 中，src 取 0 的概率是（）。',
  o: ['0.2', '0.25', '0.1', '0.6'],
  a: 2,
  e: '“:=”表示范围内每个值都获得该权重：[1:3] 三个值各 90，总权重 30+90×3=300，P(0)=30/300=0.1。若用“:/”，则 90 会平均分给 3 个值，每个 30。' },

{ id: 'v21', m: 'verilog', t: 'single', d: 2, tag: 'SV 数组与随机',
  q: 'SystemVerilog 中 rand 与 randc 的区别是（）。',
  o: ['randc 在同一周期内不重复取值，rand 可以重复', 'rand 只能用于整数', 'randc 不能加约束', '两者完全相同'],
  a: 0,
  e: 'rand 每次随机独立；randc 在一个循环周期内取遍所有可能值后才会重复，适合需要遍历的地址、操作码等场景。randc 的周期长度等于取值空间大小。' },

{ id: 'v22', m: 'verilog', t: 'single', d: 3, tag: 'SV 数组与随机',
  q: '在随机约束中使用 <code>solve a before b</code> 的作用是（）。',
  o: ['先求解 a，再在 a 确定的前提下求解 b', '让 a 和 b 同时求解', '禁止 a 和 b 相关', '把 a 固定为 0'],
  a: 0,
  e: 'solve…before 指定变量求解顺序，用于引导求解器得到期望的分布，避免某些组合概率异常。它不改变约束的合法性，只影响求解次序与分布。' },

{ id: 'v23', m: 'verilog', t: 'single', d: 2, tag: '并发与断言',
  q: 'SystemVerilog 中，covergroup 主要用于（）。',
  o: ['收集功能覆盖率', '产生时钟', '驱动 DUT 输入', '替代 scoreboard'],
  a: 0,
  e: 'covergroup 定义覆盖点（coverpoint）和交叉覆盖（cross），在采样事件发生时统计功能覆盖情况，是验证收敛的重要依据；它不负责激励和比对。' },

{ id: 'v24', m: 'verilog', t: 'single', d: 2, tag: '并发与断言',
  q: '并发断言（concurrent assertion）的求值特点是（）。',
  o: ['在时钟事件采样，基于过去的时间窗口判断', '在过程块中立即求值', '只在仿真结束时求值', '只在综合时求值'],
  a: 0,
  e: '并发断言写在 module/interface/checker 中，依托时钟采样，可描述跨周期时序关系（如 |->、|=>、##）；立即断言（immediate assertion）则在过程块中按执行顺序立即求值。' },

{ id: 'v25', m: 'verilog', t: 'multi', d: 2, tag: '赋值与位宽',
  q: '关于阻塞赋值与非阻塞赋值，下列说法正确的有（）。',
  o: ['时序逻辑推荐使用非阻塞赋值', '组合逻辑推荐使用阻塞赋值', '同一个 always 块中混用两种赋值可能造成仿真与综合不一致', '阻塞赋值只能用于时序逻辑'],
  a: [0, 1, 2],
  e: '阻塞赋值用于组合逻辑、非阻塞用于时序逻辑是通行准则；混用会导致竞争和仿真/综合差异。阻塞赋值同样可用于组合逻辑，并非只能用于时序。' },

{ id: 'v26', m: 'verilog', t: 'multi', d: 2, tag: '赋值与位宽',
  q: '关于 Verilog 的位宽与拼接，下列说法正确的有（）。',
  o: ['拼接操作 {a,b} 的位宽等于 a、b 位宽之和', '复制操作 {n{x}} 把 x 重复 n 次', '无符号数赋给更宽变量时高位补 0', '有符号数赋给更宽变量时也一律补 0'],
  a: [0, 1, 2],
  e: '拼接位宽相加，复制重复 n 次；无符号数零扩展，有符号数才做符号扩展（高位补符号位）。混淆两者是位宽类 bug 的常见来源。' },

{ id: 'v27', m: 'verilog', t: 'multi', d: 2, tag: 'SV 数组与随机',
  q: '关于 SystemVerilog 数组，下列说法正确的有（）。',
  o: ['动态数组使用前需要 new 分配大小', '关联数组声明后可直接用键赋值', '队列可以用 push_back/pop_front 操作', '压缩数组使用前也需要 new'],
  a: [0, 1, 2],
  e: '动态数组需 new，关联数组无需 new，队列支持 push/pop；压缩数组是声明时确定大小的四态/二态向量，不需要 new。' },

{ id: 'v28', m: 'verilog', t: 'multi', d: 2, tag: '过程块与建模',
  q: '关于 SystemVerilog 的 always 系列过程块，下列说法正确的有（）。',
  o: ['always_comb 用于组合逻辑，工具会检查多驱动等问题', 'always_ff 用于触发器建模，要求单时钟沿', 'always_latch 用于显式建模锁存器', 'always @(posedge clk) 只能综合出组合逻辑'],
  a: [0, 1, 2],
  e: 'always_comb/always_ff/always_latch 分别表达组合、触发器、锁存器意图，并有额外检查；always @(posedge clk) 通常综合成触发器，不可能只能综合出组合逻辑。' }

);
