import type { OverseasCardGuide } from './overseasGuidesPart1.ts';

export const overseasGuidesPart2: Record<string, OverseasCardGuide> = {
  // ==================== Ch.7 常微分方程 (8 cards) ====================
  'ode-basics': {
    course: 'MIT 18.03 · Prof. Arthur Mattuck',
    englishTerm: 'ODE Order & General Solution',
    analogy: '自然界物理定律很少直接告诉你物体“在哪里”，而是告诉你它“变化得有多快”；$n$ 阶微分方程需要积分 $n$ 次才能复原轨迹，因此通解里必须带有 $n$ 个独立的任意常数。',
  },
  'separable-lost-solution': {
    course: 'MIT 18.03 · Prof. Arthur Mattuck',
    englishTerm: 'Separable ODE & Equilibrium Solutions',
    analogy: '做分离变量除以 $g(y)$ 时，别忘了检查让速度恒为零的“静止平衡态” $g(y_0)=0$——就像球刚好停在山谷最底端不动，这条常数解常会被通解公式漏掉。',
  },
  'integrating-factor': {
    course: 'MIT 18.03 · Prof. Arthur Mattuck',
    englishTerm: 'Integrating Factor Method',
    analogy: '一阶线性方程左边 $y\'+P(x)y$ 看着不像完整导数；乘上“魔术修正因子” $\\mu(x)=e^{\\int P(x)dx}$ 后，左边会瞬间凑成乘法求导 $(\\mu y)\'$，两边直接积分即可解出。',
  },
  'euler-ode': {
    course: 'MIT 18.03 · Prof. Arthur Mattuck',
    englishTerm: 'Slope Field & Euler\'s Method',
    analogy: '把微分方程想成海面上的洋流速度场：Euler 数值法就是从起点出发，顺着当前箭头方向直走一小步 $h$，停下来重新看一眼新位置的箭头方向再走下一步。',
  },
  'characteristic-ode': {
    course: 'MIT 18.03 · Prof. Arthur Mattuck',
    englishTerm: 'Characteristic Roots & Real Solutions',
    analogy: '指数函数 $e^{rx}$ 是求导运算的“本征态”（求导后只多乘常数 $r$）：特征根为实数对应指数增长/衰减（过阻尼）；共轭复根对应弹簧来回震荡（欠阻尼）；重根则多乘 $x$ 补足维度。',
  },
  'nonhomogeneous-ode': {
    course: 'MIT 18.03 · Prof. Arthur Mattuck',
    englishTerm: 'Undetermined Coefficients & Resonance',
    analogy: '推秋千原理：如果外力驱动频率 $\\lambda$ 恰好撞上系统固有特征根，普通试探解会被系统吸收消零，必须给特解乘上 $x^k$ 来体现振幅不断放大的“共振效应”。',
  },
  'homogeneous-bernoulli-ode': {
    course: 'UBC Open CLP Calculus',
    englishTerm: 'Homogeneous & Bernoulli Equations',
    analogy: '齐次方程只关心比值 $u=y/x$ 的方向；Bernoulli 方程则是被非线性项 $y^n$ 稍微扭弯了一下的线性方程，做个幂次换元 $z=y^{1-n}$ 就能把它重新掰直成一阶线性方程。',
  },
  'euler-cauchy-ode': {
    course: 'MIT 18.03 · Prof. Arthur Mattuck',
    englishTerm: 'Euler–Cauchy Equidimensional Equation',
    analogy: '当系数 $x^2 y\'\' + axy\' + by = 0$ 的幂次与求导阶数同步时，说明方程具有“尺度伸缩不变性”；只要做对数换元 $x=e^t$，它就立刻变回普通的常系数线性微分方程。',
  },

  // ==================== Ch.8 向量代数与空间解析几何 (8 cards) ====================
  'vector-algebra': {
    course: 'Stanford MATH 51 · Vector Geometry',
    englishTerm: 'Cross Product & Scalar Triple Product',
    analogy: '向量积 $\\mathbf{a}\\times\\mathbf{b}$ 遵循右手定则，长度等于两向量张成的平行四边形面积；再和第三个向量 $\\mathbf{c}$ 做点积，得到的混合积绝对值就是三向量搭成的平行六面体体积。',
  },
  'dot-projection': {
    course: '3Blue1Brown · Essence of Linear Algebra',
    englishTerm: 'Dot Product & Signed Projection',
    analogy: '想象正午太阳从垂直于 $\\mathbf{b}$ 的方向照下来，点积除以 $|\\mathbf{b}|$ 就是 $\\mathbf{a}$ 投在 $\\mathbf{b}$ 方向上的影子长度；负号表示影子落在了反方向。',
  },
  'line-plane-angle': {
    course: 'Stanford MATH 51 · Vector Geometry',
    englishTerm: 'Line–Plane Angle & Normal Vector',
    analogy: '平面是由它的“垂直天线”（法向量 $\\mathbf{n}$）唯一朝向定死的；因为天线垂直于地面，所以直线与地面的夹角 $\\theta$ 跟直线与天线的夹角互余，公式里必须用 $\\sin\\theta$。',
  },
  'point-plane-distance': {
    course: 'Stanford MATH 51 · Vector Geometry',
    englishTerm: 'Point-to-Plane Distance',
    analogy: '求高空一点 $P$ 到斜屋顶的最短垂直距离：随便找屋顶上一点 $P_0$ 连过去形成斜向量 $\\overrightarrow{P_0P}$，再把它往屋顶垂直天线（单位法向量）上做一次投影即可。',
  },
  'quadric-surfaces': {
    course: 'Harvard Math 21a · Oliver Knill',
    englishTerm: 'Cylinders & Quadric Surfaces',
    analogy: '三维方程里少了哪个字母，图形就沿那根坐标轴自由拉伸成“柱面”；认不出复杂二次曲面时，用 $z=c$ 水平切几刀看截面是椭圆还是双曲线，形状立刻原形毕露。',
  },
  'space-curve': {
    course: 'Stanford MATH 51 · Parametric Curves',
    englishTerm: 'Space Curve & Coordinate Projection',
    analogy: '空间曲线是两张曲面的交线；只消去变量 $z$ 得到的是垂直往下打出的“围墙柱面”（投影柱面），必须补上一句 $z=0$ 才能把图形按平在 $xOy$ 地板上。',
  },
  'plane-line-equations': {
    course: 'Stanford MATH 51 · Vector Geometry',
    englishTerm: 'Pencil of Planes & Line Representations',
    analogy: '过同一条直线的无数个平面就像合页上翻动的书页，用参数 $\\lambda$ 把两个基础平面线性组合就能挑出任意一页（平面束），非常适合求过交线的特定平面。',
  },
  'skew-lines-distance': {
    course: 'Stanford MATH 51 · Vector Geometry',
    englishTerm: 'Skew Lines & Common Perpendicular',
    analogy: '两座立交桥上的车道既不平行也不相交（异面直线）：它们的最短距离就是沿着同时垂直于两条车道方向的“公垂线向量” $\\mathbf{s}_1\\times\\mathbf{s}_2$ 量出的垂直层高。',
  },

  // ==================== Ch.9 多元函数微分法及其应用 (8 cards) ====================
  'multivariable-path': {
    course: 'ETH Zurich Analysis II & MIT 18.02',
    englishTerm: 'Multivariable Limit & Path Counterexamples',
    analogy: '一元极限只有左右两条路；二维平面却有无数条直线、抛物线都能爬向原点！十字脊曲面 $xy/(x^2+y^2)$ 沿坐标轴走始终贴地（$0$），沿对角线走却在半空（$0.5$），故极限不存在。',
  },
  'limit-iterated': {
    course: 'ETH Zurich Analysis II',
    englishTerm: 'Double Limit vs Iterated Limits',
    analogy: '重极限要求所有方向四面八方同时聚拢到中心；累次极限只是“先沿横排走到头、再沿竖列走”。先横后竖和先竖后横都走到 0，并不保证斜着抄近路也能走到 0。',
  },
  'total-differential': {
    course: 'MIT 18.02 · Prof. Denis Auroux',
    englishTerm: 'Total Differential & Differentiability',
    analogy: '两个偏导存在只说明“东西、南北两条十字路口有坡度”；真正的可微意味着曲面在该点光滑得能贴上一块严丝合缝的“平木板”（切平面），所有方向都贴合这块板。',
  },
  'gradient-directional': {
    course: 'MIT 18.02 · Prof. Denis Auroux',
    englishTerm: 'Gradient Vector & Directional Derivative',
    analogy: '在浓雾笼罩的山坡上找路：梯度 $\\nabla f$ 是脚下指向“最陡上坡方向”的指南针，它永远垂直于你脚下的等高线；沿任何方向走的方向导数就是梯度在该单位方向上的投影。',
  },
  'implicit-multivariable': {
    course: 'ETH Zurich Analysis II',
    englishTerm: 'Implicit Function Theorem',
    analogy: '在地形图的一条等高线 $F(x,y)=0$ 上局部能否把 $y$ 写成 $x$ 的函数，关键看切线有没有彻底竖直——只要偏导 $F_y\\ne 0$，就能安全求导得出 $\\frac{dy}{dx}=-\\frac{F_x}{F_y}$。',
  },
  'hessian-test': {
    course: 'Harvard Math 21a · Oliver Knill',
    englishTerm: 'Hessian Matrix & Lagrange Multipliers',
    analogy: '驻点处可能是碗底（极小）、山顶（极大）或马鞍（鞍点），用二阶偏导组成的 Hessian 判别式就能看清凹凸性；带约束找极值时，最优点必发生在目标等高线与约束线“相切”（梯度平行）处。',
  },
  'multivariable-chain-rule': {
    course: 'MIT 18.02 · Prof. Denis Auroux',
    englishTerm: 'Multivariable Chain Rule & Mixed Partials',
    analogy: '画一棵变量依赖树：从顶层函数走到目标自变量有几条分叉路径，就把每条路径上的偏导乘起来再全部相加（绝不能只算一条路！）。',
  },
  'tangent-plane-normal': {
    course: 'MIT 18.02 · Prof. Denis Auroux',
    englishTerm: 'Tangent Plane & Surface Normal',
    analogy: '曲面 $F(x,y,z)=0$ 上任意一点的梯度向量 $(F_x, F_y, F_z)$ 就是该点垂直刺出曲面的法向量；有了这个固定方向，切平面方程和法线方程都能直接一步写出。',
  },

  // ==================== Ch.10 重积分 (8 cards) ====================
  'double-region': {
    course: 'NUS MA2104 · Multivariable Calculus',
    englishTerm: 'Double Integral & Region Projection',
    analogy: '确定二重积分上下限就像用探照灯扫描平面区域 $D$：先确定外层区间 $[a,b]$，再想象一条垂直光线穿过 $D$，记下光线“刺入的下边界”和“穿出的上边界”。',
  },
  'fubini-warning': {
    course: 'ETH Zurich Analysis II',
    englishTerm: 'Fubini\'s Theorem & Order Swapping',
    analogy: '先按行切还是先按列切面包，通常总体积一样；但换序时必须重新画区域草图改定限，而且若函数内部存在无穷大奇点导致不绝对可积，两种切法甚至会算出一正一负两个结果！',
  },
  'integral-jacobian': {
    course: '3Blue1Brown / NUS MA2104',
    englishTerm: 'Change of Variables & Jacobian Factor',
    analogy: '极坐标微元里多出来的 $r$ 绝不是硬背的符号：离圆心越远，相同张角 $d\\theta$ 扫出的圆弧越长（$r\\,d\\theta$），Jacobian 行列式 $|\\det J|$ 测量的正是弯曲网格被拉伸的面积倍率。',
  },
  'triple-spherical': {
    course: 'MIT 18.02 · Prof. Denis Auroux',
    englishTerm: 'Triple Integral in Spherical Coordinates',
    analogy: '球坐标体积微元 $\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$ 就是地球仪上一小块立体的网格块：径向厚 $d\\rho$、经线方向长 $\\rho\\,d\\varphi$、纬线方向因靠近两极会收窄成 $\\rho\\sin\\varphi\\,d\\theta$。',
  },
  'centroid-moment': {
    course: 'NUS MA2104 · Multivariable Calculus',
    englishTerm: 'Center of Mass & Moment of Inertia',
    analogy: '质心是密度不均匀平板唯一能用一根手指顶住保持平衡的支点；转动惯量 $\\iint r^2\\rho\\,d\\sigma$ 则衡量“把质量分布得离转轴越远，转起来越费劲”的惯性阻力。',
  },
  'param-integral': {
    course: 'UTokyo Mathematical Analysis',
    englishTerm: 'Leibniz Integral Rule (Differentiation Under the Integral)',
    analogy: '把积分号里的参数 $\\alpha$ 当作调节旋钮：只要被积函数连续光滑，拧动旋钮看总积分怎么变（求导），可以直接钻进积分号里面只对 $\\alpha$ 求偏导，是 Feynman 最爱用的计算神器！',
  },
  'double-symmetry-wheel': {
    course: 'NUS MA2104 · Multivariable Calculus',
    englishTerm: 'Parity & Cyclic Symmetry in Multiple Integrals',
    analogy: '如果积分区域像正方形或圆盘一样把 $x$ 和 $y$ 对调后完全重合，那么 $\\iint x^2 d\\sigma$ 与 $\\iint y^2 d\\sigma$ 必然相等——动笔前先照照镜子，常能省去一半积分计算。',
  },
  'triple-cylindrical-slice': {
    course: 'MIT 18.02 · Prof. Denis Auroux',
    englishTerm: 'Cylindrical Coordinates & Slicing Method',
    analogy: '遇到旋转对称立体（圆柱、圆锥、旋转抛物面），先用柱坐标沿 $z$ 轴定好上下盖子，再把水平切片投影成圆形用极坐标算，就像“先穿线后画圆”（先一后二法）。',
  },

  // ==================== Ch.11 曲线积分与曲面积分 (8 cards) ====================
  'arc-integral': {
    course: 'Harvard Math 21a · Oliver Knill',
    englishTerm: 'Scalar Line Integral (First Kind)',
    analogy: '第一型曲线积分就像称量一根粗细不均的弯曲铁丝的总质量：不管你从铁丝的左端称到右端，还是从右端称到左端，总质量永远一样（与方向无关）。',
  },
  'green-theorem': {
    course: 'MIT 18.02 · Prof. Denis Auroux',
    englishTerm: 'Green\'s Theorem & Circulation',
    analogy: '把平面区域切满无数逆时针转的小网格：内部相邻网格边界上流向相反、彼此抵消，最后只剩下最外圈边界上的净环流——前提是内部必须干干净净，没有撕裂奇点。',
  },
  'curl-zero-not-conservative': {
    course: 'MIT 18.02 · Prof. Denis Auroux',
    englishTerm: 'Vortex Singularity & Non-Conservative Field',
    analogy: '想象水槽中心有一个正在拔掉塞子的排水口奇点 $(0,0)$：除排水口外水流看似局部不旋转（旋度为零），但只要你绕着排水口划船走完一圈，水流对船做的总功依然不为零！',
  },
  'surface-first': {
    course: 'SNU Vector Calculus · Surface Area',
    englishTerm: 'Scalar Surface Integral',
    analogy: '给起伏不平的帐篷顶表面涂金粉：每一小块倾斜曲面投影到地面阴影面积是 $dxdy$，因为坡度越陡展开实际面积越大，必须乘以倾斜放大因子 $\\sqrt{1+z_x^2+z_y^2}$。',
  },
  'gauss-flux': {
    course: '3Blue1Brown / MIT 18.02',
    englishTerm: 'Divergence Theorem (Gauss\'s Law)',
    analogy: '散度是“水龙头/排水口探测器”：把一个闭曲面罩在空间里，每秒钟净流出曲面的总水量（通量），必然精确等于内部所有小水龙头的产水散度之和。',
  },
  'stokes-curl': {
    course: '3Blue1Brown / Harvard Math 21a',
    englishTerm: 'Stokes\' Theorem & Curl Paddlewheel',
    analogy: '旋度是放进水流里的“微型水车叶轮”：Stokes 定理说明，把一张渔网盖在环形边界 $C$ 上，边界一圈的总环流等于穿过整张渔网内部所有小水车旋涡强度的总和。',
  },
  'second-surface-integral': {
    course: 'MIT 18.02 · Prof. Denis Auroux',
    englishTerm: 'Vector Surface Flux & Unified Projection',
    analogy: '风吹过斜放的风筝：只有垂直穿过风筝面的风速分量才算有效通量！合一投影法就是算出曲面的单位法向量，直接把三维向量通量压成地面上的二重积分。',
  },
  'potential-function': {
    course: 'MIT 18.02 · Prof. Denis Auroux',
    englishTerm: 'Conservative Field & Potential Function',
    analogy: '保守场就像重力场：把石头从山脚搬到山顶，无论走盘山公路还是直线攀岩，克服重力做的功只取决于终起点高度差 $\\varphi(B)-\\varphi(A)$，与具体路径完全无关。',
  },

  // ==================== Ch.12 无穷级数 (8 cards) ====================
  'series-necessary': {
    course: 'Caltech Ma 1a · Apostol Analysis',
    englishTerm: 'n-th Term Test for Divergence',
    analogy: '通项 $a_n\\to 0$ 只是进门安检的最低门槛：加数如果不趋于零肯定发散；但就算通项趋于零，如果缩得不够快（比如调和级数 $\\sum 1/n$），无穷多项加起来依然能堆成无穷大。',
  },
  'positive-series-tests': {
    course: 'UTokyo Mathematical Analysis',
    englishTerm: 'Ratio, Root & Comparison Tests',
    analogy: '正项级数就像只进不出的存钱罐，和要么有限收敛、要么冲向无穷；比值法与根值法本质上是拿你的通项跟收敛极快的“等比数列”比衰减速度。',
  },
  'absolute-conditional': {
    course: 'Caltech Ma 1a · Apostol Analysis',
    englishTerm: 'Absolute vs Conditional Convergence',
    analogy: '绝对收敛像“账本里正负笔笔加绝对值都不超支”，怎么打乱重排顺序总和都不变；条件收敛则是靠正负互相抵消才勉强平衡，一旦重新排队（Riemann 重排定理）居然能凑出任意总和！',
  },
  'power-series-endpoints': {
    course: 'UTokyo Mathematical Analysis',
    englishTerm: 'Radius & Interval of Convergence',
    analogy: '求幂级数收敛半径就像划出安全舒适区 $(-R, R)$：区里面一定安全收敛、区外面肯定爆炸发散，唯独左右两道大门 $x=\\pm R$ 处比值法失灵，必须逐一敲门实地核查。',
  },
  'fourier-jump': {
    course: '3Blue1Brown / Caltech Ma 1a',
    englishTerm: 'Fourier Series & Dirichlet Theorem',
    analogy: 'Fourier 级数就像把复杂的钢琴混响拆回纯正弦音符；面对突然断崖跳变的方波信号时，连续正弦波会在断崖正中央非常民主地收敛到左右极限的“平均值”。',
  },
  'uniform-convergence': {
    course: 'Caltech Ma 1a · Apostol Analysis',
    englishTerm: 'Uniform Convergence (Weierstrass M-Test)',
    analogy: '普通收敛允许曲线在不同位置磨磨蹭蹭；一致收敛则像铺设一条全路段统一宽度的安全管道，保证函数列齐步贴近极限，因此极限与积分/求导可以安全互换顺序。',
  },
  'maclaurin-expansion-ops': {
    course: 'MIT 18.01 · Prof. David Jerison',
    englishTerm: 'Maclaurin Expansions & Indirect Method',
    analogy: '不要傻傻地算十阶导数来求 Maclaurin 展开！背牢 $e^x, \\sin x, \\cos x, \\frac{1}{1-x}, \\ln(1+x)$ 这五块基础乐高积木，通过代换、乘除和逐项求导积分就能秒搭出各种新级数。',
  },
  'power-series-sum': {
    course: 'UTokyo Mathematical Analysis',
    englishTerm: 'Summing Power Series via Termwise Calculus',
    analogy: '看到 $\\sum n x^{n-1}$ 或 $\\sum \\frac{x^n}{n}$ 求和时，先对它逐项积分或逐项求导把它还原成熟悉的等比级数 $\\frac{1}{1-x}$，算出解析式后再求导或积分还原回来！',
  },
};
