export interface OverseasCardGuide {
  course: string;
  englishTerm: string;
  analogy: string;
}

export const overseasGuidesPart1: Record<string, OverseasCardGuide> = {
  // ==================== Ch.1 函数、极限与连续 (8 cards) ====================
  'function-basics': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Domain & Composite Function',
    analogy: '把函数想成一台“只吃合法原料的加工机器”：定义域是原料入口的安全安检门，复合函数 $f(g(x))$ 就是两台机器串联——第一台吐出的成品必须刚好能塞进第二台的入口。',
  },
  'limit-epsilon-n': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Sequence Limit (ε–N Game)',
    analogy: '想象一场“挑战者—防守者”游戏：对手先喊出任意窄的容差带 $\\varepsilon$（比如 $0.001$），你只要交出一个门槛步数 $N$，保证之后所有项都老老实实待在带内，你就赢了。',
  },
  'limit-epsilon-delta': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Epsilon-Delta Definition',
    analogy: '就像射箭瞄准靶心 $L$：别人规定靶圈半径 $\\varepsilon$，你只要能把脚下站位区间限制在 $x_0$ 周围 $\\delta$ 内（且不用踩在 $x_0$ 本身上），箭就一定能落进靶圈。',
  },
  'equivalent-infinitesimal': {
    course: '3Blue1Brown / Stanford 视觉直觉',
    englishTerm: 'Asymptotic Equivalence',
    analogy: '放大到 $x=0$ 附近时，$\\sin x$ 和 $\\tan x$ 都贴紧斜线 $y=x$；做乘除法比的是“主斜率”，所以能直接替换；但做减法 $\\tan x - \\sin x$ 时主部 $x$ 互相抵消，必须看清更高阶的弯曲差 $\\frac{1}{2}x^3$。',
  },
  'two-limits': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Squeeze Theorem & Euler\'s e',
    analogy: '夹逼定理像两个保镖左右夹着醉汉走向同一扇门；而 $(1+1/n)^n\\to e$ 则是银行“复利拆分到每一微秒”的极限——利息越拆越碎，总收益却稳稳停在 $e\\approx 2.718$。',
  },
  'continuity': {
    course: 'Oxford Mathematics 1st-Year Lectures',
    englishTerm: 'Continuity & Discontinuity Types',
    analogy: '在显微镜下看图像：连续函数是一条不断裂的线；可去间断点像“被针扎掉一个像素的洞”；跳跃间断点像“突然换乘到另一层楼”；振荡间断点则是无限加密的条形码。',
  },
  'monotone-bounded': {
    course: 'Caltech Ma 1a · Apostol Analysis',
    englishTerm: 'Monotone Convergence Theorem',
    analogy: '如果一个人一直往前走（单调递增），前方又有一堵永远撞不穿的墙（有上界），那他虽然未必能碰到墙，但脚步最终一定会在墙前某处彻底停稳（极限必存在）。',
  },
  'closed-interval-continuity': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Intermediate & Extreme Value Theorem',
    analogy: '从山脚（负海拔）不间断地爬到山顶（正海拔），路上至少有一次海拔恰好等于零（零点定理）；而且全程连绵不断，必然存在一个最高峰和最低谷（最值定理）。',
  },

  // ==================== Ch.2 导数与微分 (8 cards) ====================
  'derivative-definition': {
    course: '3Blue1Brown · Essence of Calculus',
    englishTerm: 'Derivative & Local Slope',
    analogy: '汽车仪表盘上的瞬时速度，就是把“平均速度的时间窗口 $\\Delta t$”不断缩到无限小；遇到 $|x|$ 这种急转弯尖点时，左右两边的速度表读数突然跳变，因此不可导。',
  },
  'derivative-not-continuous': {
    course: 'Oxford Mathematics 1st-Year Lectures',
    englishTerm: 'Differentiable with Discontinuous Derivative',
    analogy: '把 $x^2\\sin(1/x)$ 想成被 $\\pm x^2$ 喇叭口夹住的弹簧：喇叭口在原点捏成了水平线（所以 $f\'(0)=0$），但弹簧越靠近原点震得越密，导致瞬时斜率在 $[-1,1]$ 间疯狂晃动。',
  },
  'chain-implicit': {
    course: '3Blue1Brown · Essence of Calculus',
    englishTerm: 'Chain Rule & Implicit Differentiation',
    analogy: '链式法则就像三连齿轮组：踏板转 $1$ 圈带动中轴转 $3$ 圈、后轮再转 $2$ 圈，总传动比就是 $3\\times 2=6$；隐函数求导则是直接对整条约束方程求变化率，不用费力先解出 $y$。',
  },
  'higher-derivative': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Higher-Order Derivatives & Leibniz Rule',
    analogy: '如果一阶导数是速度、二阶导数是踩油门的加速度，高阶导数就是“加速度的变化率”；Leibniz 公式则像二项式展开一样，把求导次数分配给乘积的两个因子。',
  },
  'differential-linearization': {
    course: '3Blue1Brown / MIT 18.01',
    englishTerm: 'Differential & Linear Approximation',
    analogy: '把任何光滑曲线在切点附近用超高倍放大镜放大，它都会拉直成一条直线！微分 $dy=f\'(x_0)dx$ 就是直接用这条“局部拉直的切线”来估算微小步长后的高度变化。',
  },
  'log-derivative': {
    course: 'Gilbert Strang · Calculus',
    englishTerm: 'Logarithmic Differentiation',
    analogy: '遇到连乘、连除或幂指函数 $x^x$ 时，直接求导会纠缠成一团；先取对数 $\\ln y$ 就像把“乘法/乘方机器”瞬间降维成“加法/乘法机器”，算完再乘回 $y$ 即可。',
  },
  'basic-derivative-rules': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Product, Quotient & Inverse Rule',
    analogy: '乘积求导公式 $(uv)\'=u\'v+uv\'$ 可以想成一张长方形面积随长和宽同时长胖时的增量：只增加两条窄长条的面积，角落里 $du\\cdot dv$ 小到可以忽略不计。',
  },
  'related-rates-tangent': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Related Rates & Tangent Line',
    analogy: '斜靠在墙上的梯子往下滑时，梯顶下滑速度与梯脚外滑速度被勾股定理 $x^2+y^2=L^2$ 锁死在一起；相关变化率就是把几何约束方程两边同时对时间 $t$ 求导。',
  },

  // ==================== Ch.3 微分中值定理与导数应用 (8 cards) ====================
  'lagrange-mvt': {
    course: 'Oxford Mathematics 1st-Year Lectures',
    englishTerm: 'Mean Value Theorem (MVT)',
    analogy: '高速区间测速抓拍原理：如果两小时开了 $240$ 公里（平均时速 $120$），那么途中至少有某一个瞬间，你的瞬时车速表指针绝对指向过 $120$。',
  },
  'lhopital': {
    course: 'Oxford Mathematics 1st-Year Lectures',
    englishTerm: 'L\'Hôpital\'s Rule',
    analogy: '当两个函数同时在终点归零（$\\frac{0}{0}$），直接比身高比不出结果，那就改比它们出发那一刻的“冲刺速度之比”$f\'/g\'$；但若冲刺速度比本身都在震荡，规则就自动失效。',
  },
  'taylor-remainder': {
    course: '3Blue1Brown · Essence of Calculus',
    englishTerm: 'Taylor Polynomial & Remainder',
    analogy: '想象坐在黑暗中的过山车上：如果你知道当前位置、斜率（一阶导）、弯曲度（二阶导）以及弯曲变化率，就能用多项式精准预测前方一小段轨道；余项就是预测误差的安全上限。',
  },
  'stationary-points': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Critical Points & Extrema',
    analogy: '爬山找最高峰与最低谷：可能的候选点只有三类——坡度平了的地方（驻点）、尖锐的山脊尖角（不可导点）、以及地图的边界端点。',
  },
  'concavity-asymptote': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Concavity, Inflection & Asymptotes',
    analogy: '二阶导数 $f\'\'>0$ 像碗口朝上能接水（凹函数），$f\'\'<0$ 像伞面朝下会漏水（凸函数）；拐点就是方向盘从向左打死切换到向右打死的那一瞬间。',
  },
  'curvature': {
    course: 'Harvard Math 21a · Oliver Knill',
    englishTerm: 'Curvature & Osculating Circle',
    analogy: '开车过弯时方向盘打得越急，弯道曲率越大；曲率半径 $R=1/\\kappa$ 就是贴合当前弯道的那枚“吻切圆”的半径——直路相当于半径无穷大的圆。',
  },
  'cauchy-mvt-aux': {
    course: 'UChicago Honors Calculus (Spivak)',
    englishTerm: 'Cauchy MVT & Auxiliary Function',
    analogy: 'Cauchy 中值定理相当于参数曲线 $(g(t), f(t))$ 的拉格朗日中值定理：在参数运动的某个时刻，曲线切线斜率 $f\'(\\xi)/g\'(\\xi)$ 恰好平行于起点到终点的总连线。',
  },
  'inequality-roots-mvt': {
    course: 'Oxford Mathematics 1st-Year Lectures',
    englishTerm: 'Monotonicity & Root Counting',
    analogy: '证明 $f(x)>g(x)$ 就像赛跑：只要起跑线 $f(0)\\ge g(0)$，并且全程 $f$ 的跑速始终快于 $g$（即 $(f-g)\'>0$），那 $f$ 必然一直领先；找根个数则是看曲线单调段穿越 $x$ 轴的次数。',
  },

  // ==================== Ch.4 不定积分 (8 cards) ====================
  'primitive-function': {
    course: 'UChicago Honors Calculus (Spivak)',
    englishTerm: 'Antiderivative & Constant +C',
    analogy: '已知每一秒的车速反推里程表读数：只能算出你跑了多少“增量”，但无法知道出发前里程表原本的底数（这就是常数 $+C$ 的自由度）。',
  },
  'substitution-first': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'u-Substitution',
    analogy: '第一类换元是把链式求导倒着放录像：看到被积函数里同时藏着某个内层函数 $u=g(x)$ 和它的导数 $g\'(x)dx$，就把它们打包合并成单一变量 $du$。',
  },
  'substitution-trig': {
    course: 'UBC Open CLP Calculus',
    englishTerm: 'Trigonometric Substitution',
    analogy: '看到 $\\sqrt{a^2-x^2}$ 就立刻画一个斜边为 $a$、直角边为 $x$ 的直角三角形：用角度 $\\theta$ 替换直角边 $x=a\\sin\\theta$，讨厌的平方根号会利用 $\\cos^2\\theta+\\sin^2\\theta=1$ 自动消失。',
  },
  'integration-parts': {
    course: '3Blue1Brown / MIT 18.01',
    englishTerm: 'Integration by Parts',
    analogy: '分部积分就是把乘积求导公式 $(uv)\'=u\'v+uv\'$ 移项：当你发现直接积分很难，但把求导和积分的角色互换（按“反对幂指三”把好消掉的放进 $u$）就会柳暗花明。',
  },
  'rational-integral': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Partial Fraction Decomposition',
    analogy: '部分分式分解就像把已经通分混在一起的一碗杂烩汤，逆向拆回几碟简单清淡的原味分式 $\\frac{A}{x-a}$——每碟都能直接口算积出对数或反正切。',
  },
  'non-elementary': {
    course: 'UChicago Honors Calculus (Spivak)',
    englishTerm: 'Non-Elementary Antiderivatives',
    analogy: '不是所有连续函数都能用“初等积木”拼出原函数：$e^{-x^2}$ 下方的面积实实在在存在（正态分布概率），只是我们的字母表不够用，需要专门命名一个新函数 $\\text{erf}(x)$ 来表示它。',
  },
  'trig-rational-integral': {
    course: 'UBC Open CLP Calculus',
    englishTerm: 'Weierstrass Substitution (t = tan(x/2))',
    analogy: '万能代换 $t=\\tan(x/2)$ 是一把几何万能钥匙：它用单位圆的有理参数化，把所有三角分式通通翻译成普通的代数有理函数积分。',
  },
  'irrational-integral': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Rationalizing Substitution',
    analogy: '面对带 $\\sqrt[n]{ax+b}$ 的无理函数，直接令整个根号等于 $t$（即 $t^n=ax+b$），就像戴上一副去掉根号的眼镜，整道题瞬间变成小学生都能处理的多项式除法。',
  },

  // ==================== Ch.5 定积分 (8 cards) ====================
  'riemann-definition': {
    course: '3Blue1Brown · Essence of Calculus',
    englishTerm: 'Riemann Sum & Integrability',
    analogy: '用越来越窄的矩形纸条拼出曲边图形的面积：当纸条宽度趋于零，锯齿误差被挤没，矩形面积和的极限就是定积分；求极限遇到 $\\frac{1}{n}\\sum f(k/n)$ 就是它的离散暗号。',
  },
  'newton-leibniz': {
    course: '3Blue1Brown · Essence of Calculus',
    englishTerm: 'Fundamental Theorem of Calculus',
    analogy: '每向右多涂抹一小条面积，面积增长的快慢（导数）恰好就等于曲线当前的高度 $f(x)$！这就把“无穷个矩形求和”和“找原函数相减”这两座孤岛用大桥连了起来。',
  },
  'definite-substitution': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Definite Integral Substitution',
    analogy: '定积分换元相当于换一把新的刻度尺量长度：只要把原本区间两端点同步换算成新尺子上的刻度 $u(a), u(b)$，算完直接相减，再也不用辛辛苦苦换回 $x$ 了。',
  },
  'improper-integral': {
    course: 'Oxford Mathematics 1st-Year Lectures',
    englishTerm: 'Improper Integrals',
    analogy: '把无限长的尾巴或冲向无穷高的尖刺（瑕点）涂上面积：就像吃无限长却越来越薄的蛋糕，只有当切到无限远处剩余厚度萎缩得足够快，总热量才是有限数（收敛）。',
  },
  'principal-value': {
    course: 'UChicago Honors Calculus (Spivak)',
    englishTerm: 'Cauchy Principal Value',
    analogy: '两口子在原点左右两边一正一负疯狂对骂（$\\pm\\infty$）：普通反常积分要求两边各自冷静下来才算收敛；Cauchy 主值则是用完全对称的速度从两边同时逼近，强行让正负抵消。',
  },
  'integral-symmetry': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Symmetry & Periodicity in Integrals',
    analogy: '对称区间上奇函数左右面积一正一负刚好抵消归零；周期函数在任意一个完整周期窗口上平移取积分，就像不管从哪一秒开始录像，完整一圈的帧画面积完全一样。',
  },
  'integral-mvt-inequality': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Mean Value Theorem for Integrals',
    analogy: '把装满水波起伏的水箱摇匀变成水平面：水面的平均高度 $f(\\xi)=\\frac{1}{b-a}\\int_a^b f(x)dx$ 一定介于原先波峰与波谷之间，且在连续曲线上至少被实际达到过一次。',
  },
  'wallis-king-property': {
    course: 'Harvard / MIT Integration Bee Tricks',
    englishTerm: 'King\'s Property & Wallis Formula',
    analogy: '区间再现公式 $\\int_a^b f(x)dx = \\int_a^b f(a+b-x)dx$ 就像把图像左右照镜子翻过来再与原图叠在一起，分子分母常会神奇地互相抵消成常数！',
  },

  // ==================== Ch.6 定积分的应用 (8 cards) ====================
  'element-method': {
    course: 'Melbourne MAST10006 · Slice Method',
    englishTerm: 'Method of Slices (Infinitesimal Element)',
    analogy: '别背十几个几何与物理公式！想象把弯曲物体切成无数片薄如蝉翼的“微元面包片”，每片近似成规则长方体或圆柱体写出微元 $dQ$，再一路积分累加起来。',
  },
  'polar-area': {
    course: 'Melbourne MAST10006 Calculus 2',
    englishTerm: 'Polar Area Sector Element',
    analogy: '直角坐标是用垂直竖条涂色，极坐标则是像切比萨一样从原点切出细长小扇形：每片小扇形的面积是 $\\frac{1}{2}r^2 d\\theta$，千万别漏掉前面的 $\\frac{1}{2}$。',
  },
  'solid-revolution': {
    course: 'Melbourne MAST10006 · Disks & Shells',
    englishTerm: 'Solids of Revolution (Disk & Surface Area)',
    analogy: '计算旋转体体积像叠起一枚枚水平硬币（$\\pi y^2 dx$）；但算侧面刷油漆的面积时，油漆必须顺着斜坡刷，因此高度因子必须用真实斜边弧微元 $ds=\\sqrt{1+y\'^2}dx$。',
  },
  'arc-length': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Arc Length & Arc Differential ds',
    analogy: '把弯曲的公路放大到极小一段，它就是直角边为 $dx$ 和 $dy$ 的小直角三角形斜边——弧长微元 $ds=\\sqrt{dx^2+dy^2}$ 本质上就是微缩版的勾股定理。',
  },
  'work-pressure': {
    course: 'Gilbert Strang · Calculus Applications',
    englishTerm: 'Work, Hydrostatic Pressure & Center of Mass',
    analogy: '抽干一个漏斗形水池的水，顶层水只需要提很短高度、底层水却要提很高；微元法就是给每一薄层水单独算“重力 $\\times$ 提升高度”，再全部积分加总。',
  },
  'improper-convergence': {
    course: 'Caltech Ma 1a · Comparison Tests',
    englishTerm: 'Comparison Test for Improper Integrals',
    analogy: '不用算出具体数值也能判敛：只要在无穷远处比已知收敛的“标准参照尺” $\\frac{1}{x^p}$（$p>1$）更贴近零，它就肯定收敛；比发散的调和尺子还胖，就肯定发散。',
  },
  'parametric-area-volume': {
    course: 'UBC Open CLP Calculus',
    englishTerm: 'Parametric Area & Volume',
    analogy: '参数方程 $(x(t),y(t))$ 就像追踪蜜蜂的飞行轨迹：只要把积分里的 $dx$ 顺手替换成 $x\'(t)dt$，并确保参数 $t$ 沿边界正向走过一圈，面积和体积都能直接算出来。',
  },
  'shell-method-cross-section': {
    course: 'Melbourne MAST10006 · Cylindrical Shells',
    englishTerm: 'Cylindrical Shell Method',
    analogy: '柱壳法就像剥洋葱（或展开卫生纸筒）：绕 $y$ 轴旋转时，每一层薄圆筒剪开摊平就是一个宽 $2\\pi x$、高 $y$、厚 $dx$ 的长方体薄片，免去了反解 $x(y)$ 的痛苦。',
  },
};
