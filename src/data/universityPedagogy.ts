export interface PedagogyInsight {
  title: string;
  body: string;
}

export interface UniversityPedagogy {
  chapterId: string;
  universityId: string;
  university: string;
  flagshipCourse: string;
  tagline: string;
  howTheyTeach: string;
  extraInsights: PedagogyInsight[];
  seminarQuestion: {
    prompt: string;
    takeaway: string;
  };
}

export const pedagogyByChapter: Record<string, UniversityPedagogy> = {
  limits: {
    chapterId: 'limits',
    universityId: 'mit',
    university: '麻省理工学院 MIT',
    flagshipCourse: 'MIT 18.01 Single Variable Calculus (Prof. David Jerison)',
    tagline: '先用「放大镜与误差博弈」看懂极限，再写 $\\varepsilon\\text{–}N$ 证明',
    howTheyTeach:
      'MIT 18.01 不把极限讲成冰冷的符号背诵，而是讲成“挑战者—防守者”博弈：对手先给出任意小的容差 $\\varepsilon>0$（把目标水平带压窄），你必须交出一个门槛 $N$ 或 $\\delta$，保证从那之后所有点都落进带内。同时强调极限只看“趋近过程”，完全不关心该点本身有没有定义。',
    extraInsights: [
      {
        title: '局部线性化放大镜（Microscope View）',
        body: '把函数图像在目标点附近不断放大：连续函数会趋于一条水平线或斜线；可去间断点像“被针扎掉一个像素的直线”，而振荡间断点 $\\sin(1/x)$ 无论放大多少倍都会占满整个窗口。',
      },
      {
        title: '等价无穷小的“主部阶数”视角',
        body: '把 $\\sin x$ 看作 $x + O(x^3)$、$\\tan x$ 看作 $x + \\frac{1}{3}x^3 + O(x^5)$。做加减法时之所以不能随便替换，是因为一阶主部 $x$ 相消后，真正决定比值的是被隐藏的三阶差 $\\frac{1}{2}x^3$。',
      },
    ],
    seminarQuestion: {
      prompt: '如果把 $\\varepsilon\\text{–}N$ 定义中的“$\\forall \\varepsilon>0, \\exists N$”颠倒成“$\\exists N, \\forall \\varepsilon>0$”，这句话在数学上变成了什么意思？',
      takeaway: '顺序颠倒后变成“存在某个固定的 $N$，使得 $n>N$ 时 $|a_n-L|<\\varepsilon$ 对所有正数 $\\varepsilon$ 成立”，这等价于数列从第 $N+1$ 项起**恒等于常数 $L$**，把绝大多数收敛数列都排除了！',
    },
  },
  derivative: {
    chapterId: 'derivative',
    universityId: 'oxford',
    university: '牛津大学 Oxford',
    flagshipCourse: 'Oxford Mathematics 1st-Year Lectures',
    tagline: '导数是“最佳一次线性逼近”，而不只是斜率公式',
    howTheyTeach:
      '牛津大一分析与微积分课在导数伊始就把“几何斜率”和“最佳线性近似”绑在一起：$f$ 在 $x_0$ 可导，本质上是增量满足 $\\Delta y = A\\Delta x + o(\\Delta x)$，即放大到足够小尺度时曲线与直线不可区分。由此自然过渡到链式法则（线性映射复合）与微分误差估计。',
    extraInsights: [
      {
        title: '可导但导函数不连续的“高频摆动”直觉',
        body: '考察 $f(x)=x^2\\sin(1/x)$：包络线 $\\pm x^2$ 把曲线夹在原点处水平切线内（所以 $f\'(0)=0$），但波浪在接近原点时越挤越密，导致斜率本身在 $[-1,1]$ 之间疯狂震荡。',
      },
      {
        title: '高阶导数的对称性检验',
        body: '用 Leibniz 公式算高阶导数时，先看哪个因子是低次多项式（求导几次后归零），再检查求值点 $x_0=0$ 会把哪些含 $x$ 的交叉项直接清零。',
      },
    ],
    seminarQuestion: {
      prompt: '为什么参数方程求二阶导数 $\\frac{d^2y}{dx^2}$ 时，不能直接把 $y\'\'(t)$ 除以 $x\'\'(t)$？',
      takeaway: '因为一阶导数 $p(t)=\\frac{dy}{dx}$ 本身也是关于 $t$ 的函数，按链式法则 $\\frac{dp}{dx}=\\frac{dp/dt}{dx/dt}$，必须对商函数 $y\'(t)/x\'(t)$ 求导后再除以 $x\'(t)$，而不能分子分母各自求二阶导。',
    },
  },
  mvt: {
    chapterId: 'mvt',
    universityId: 'oxford',
    university: '牛津大学 Oxford',
    flagshipCourse: 'Oxford Mathematics 1st-Year Analysis',
    tagline: '用中值定理搭桥，用 Taylor 余项做严格误差预算',
    howTheyTeach:
      '牛津课堂把中值定理视作“局部导数控整体走势”的桥梁：平均速度一定在某个瞬间被瞬时速度追上。到 Taylor 公式时，重点不在背 8 个展开式，而在理解**Peano 余项（局部定阶算极限）**与**Lagrange 余项（区间定量算误差）**的分工。',
    extraInsights: [
      {
        title: '洛必达法则的“单向充分性”陷阱',
        body: '洛必达法则要求求导后的极限存在（或为 $\\infty$）才能反推原极限；一旦求导后出现 $\\cos x$ 这类震荡无极限项，只能说明洛必达“失灵”，绝不能宣称原极限不存在。',
      },
      {
        title: '工程误差预算思维',
        body: '用多项式近似 $\\sin x$ 时，Lagrange 余项 $\\frac{f^{(n+1)}(\\xi)}{(n+1)!}x^{n+1}$ 直接回答“在 $|x|\\le 0.5$ 上展开到第几项就能把误差控制在 $10^{-5}$ 以内”。',
      },
    ],
    seminarQuestion: {
      prompt: '若函数在 $[a,b]$ 上连续、$(a,b)$ 内可导，能否把 Lagrange 中值定理的 $\\xi$ 推到闭区间端点？',
      takeaway: '不能保证，如 $f(x)=x^2$ 在 $[0,1]$ 上 $\\xi=1/2$ 严格在开区间 $(0,1)$ 内；若端点不可导（例如 $\\sqrt{1-x^2}$ 在 $[-1,1]$），中值点仍只保证落在开区间内。',
    },
  },
  antiderivative: {
    chapterId: 'antiderivative',
    universityId: 'uchicago',
    university: '芝加哥大学 UChicago',
    flagshipCourse: 'UChicago Honors Calculus (Spivak Tradition)',
    tagline: '先识别被积函数的代数结构，再挑换元与分部武器',
    howTheyTeach:
      '芝加哥大学遵循 Spivak《Calculus》传统，刻意区分“原函数存在性”与“初等函数可积性”：连续函数必有原函数（由变上限积分保证），但像 $e^{-x^2}$ 或 $\\frac{\\sin x}{x}$ 的原函数无法写成有限个初等函数组合。解题训练强调“先看结构，再动手”。',
    extraInsights: [
      {
        title: '“+C” 代表一整族平行曲线',
        body: '同一斜率场里，把曲线沿着 $y$ 轴整体上下平移，每个横坐标处的斜率完全不变。在连通区间上，所有原函数之间只差一个常数 $C$；但若定义域被间断点拆成两段，两段上的常数可以不同！',
      },
      {
        title: '分部积分的“降阶与循环”策略',
        body: '遇到 $x^n e^x$ 选多项式降次；遇到 $e^x\\cos x$ 时两次分部积分必须保持同一方向（同把三角放进或同把指数放进 $dv$），才能解出循环方程 $I = \\dots - I$。',
      },
    ],
    seminarQuestion: {
      prompt: '分段函数若在区间内存在跳跃间断点，它还能拥有原函数吗？',
      takeaway: '不能！Darboux 定理指出导函数具有介值性（没有第一类间断点），因此含跳跃间断点的函数在包含该点的区间上一定不存在原函数。',
    },
  },
  integral: {
    chapterId: 'integral',
    universityId: 'uchicago',
    university: '芝加哥大学 UChicago',
    flagshipCourse: 'UChicago Honors Calculus (Spivak Tradition)',
    tagline: 'Riemann 和才是定义，Newton–Leibniz 只是满足条件时的捷径',
    howTheyTeach:
      'UChicago 坚持先立“分割、取样、求和、加密极限”的 Riemann 和与 Darboux 和定义，再用微积分基本定理把“求和难题”转化为“求原函数”。对反常积分，特别训练“先查瑕点位置，再拆段取极限”，避免把跨过奇点的发散积分错当成有界积分。',
    extraInsights: [
      {
        title: '跨奇点误用 Newton–Leibniz 的灾难',
        body: '若直接对 $\\int_{-1}^1 \\frac{1}{x^2}\\,dx$ 套用 $[-1/x]_{-1}^1 = -2$，会得出“正函数积分为负”的荒谬结论，根源是 $x=0$ 处存在无穷瑕点。',
      },
      {
        title: '反常积分收敛 vs Cauchy 主值',
        body: '对于 $\\int_{-1}^1 \\frac{1}{x}\\,dx$，左右两段必须各自独立趋于有限极限才算收敛（实际均发散）；而对称逼近的 Cauchy 主值为 $0$，二者概念严格不同。',
      },
    ],
    seminarQuestion: {
      prompt: '如何用定积分定义一眼看出 $\\lim_{n\\to\\infty}\\frac{1}{n}\\sum_{k=1}^n f\\!\\left(\\frac{k}{n}\\right)$ 等于什么？',
      takeaway: '把 $\\frac{1}{n}$ 认作等分区间 $[0,1]$ 的步长 $\\Delta x$，把 $\\frac{k}{n}$ 认作采样点 $x_k$，当 $f$ 在 $[0,1]$ 可积时，该极限就是 $\\int_0^1 f(x)\\,dx$。',
    },
  },
  'integral-app': {
    chapterId: 'integral-app',
    universityId: 'melbourne',
    university: '墨尔本大学 Melbourne',
    flagshipCourse: 'Melbourne MAST10006 Calculus 2',
    tagline: '微元法四步：切一片 → 近似成规则体 → 写出微元 → 积分求和',
    howTheyTeach:
      '墨尔本大学 MAST10006 从不鼓励死背十几个旋转体和物理公式，而是训练“切片建模（Slice–Approximate–Integrate）”通用动作：只要能在草图上画出第 $i$ 片的厚度（$dx$ 或 $ds$）与几何截面积，面积、体积、弧长、变力做功与水压力全是一套思想。',
    extraInsights: [
      {
        title: '旋转体体积用 $dx$，侧面积必须用 $ds$',
        body: '把一小段斜边绕轴旋转时，体积可以忽略斜边高阶小误差（圆盘厚 $dx$），但表面积必须贴合斜边真实长度 $ds=\\sqrt{1+y\'^2}\\,dx$，否则会把圆锥侧面积算成圆柱侧面积！',
      },
      {
        title: '量纲检查是最快的防错雷达',
        body: '写完积分表达式后立刻核对单位：长度 $\\times$ 长度 $=$ 面积，截面积 $\\times$ 厚度 $=$ 体积，压强 $\\times$ 面积微元 $=$ 力。量纲不对，微元必然漏项。',
      },
    ],
    seminarQuestion: {
      prompt: '绕 $y$ 轴旋转的立体，什么时候选柱壳法（Shell Method）比垫片法（Washer Method）明显省事？',
      takeaway: '当区域由 $y=f(x)$ 给出且反解 $x=g(y)$ 很困难（如 $y=\\sin x$ 或 $y=x-x^3$）时，柱壳法直接沿 $x$ 积分 $2\\pi\\int x f(x)\\,dx$，完全无需反解函数。',
    },
  },
  ode: {
    chapterId: 'ode',
    universityId: 'ubc',
    university: '英属哥伦比亚大学 UBC',
    flagshipCourse: 'UBC Open CLP Calculus & MIT 18.03 (Arthur Mattuck)',
    tagline: '先在斜率场里看清“平衡态与流线方向”，再做代数求解',
    howTheyTeach:
      'UBC 开源微积分与 MIT 18.03（Arthur Mattuck）都把微分方程当作连接物理规律（弹簧、电路、种群）的语言：在动笔积分之前，先画出斜率场（Direction Field）与相线，找到令 $y\'=0$ 的平衡解（Equilibria）并判断稳定性；再系统训练积分因子、特征根与共振特解构造。',
    extraInsights: [
      {
        title: '分离变量做除法时的“丢解警报”',
        body: '把 $y\'=f(x)g(y)$ 两边除以 $g(y)$ 前，必须单独验证使 $g(y_0)=0$ 的常数函数 $y\\equiv y_0$ 是否也是特解（平衡解），它常常无法被通解常数 $C$ 覆盖。',
      },
      {
        title: '为什么特征根重根或共振时要乘 $x$？',
        body: '以二阶线性方程为例，当右端驱动项 $e^{\\lambda x}$ 的指数 $\\lambda$ 恰好是特征方程的 $k$ 重根时，不乘 $x^k$ 的试探解会被微分算子直接“打成零”，乘上 $x^k$ 才能产生新的线性无关维度。',
      },
    ],
    seminarQuestion: {
      prompt: '初值问题 $y\'=y^2, y(0)=1$ 的解 $y=\\frac{1}{1-x}$ 为什么不能写定义域为 $\\mathbb{R}\\setminus\\{1\\}$？',
      takeaway: '微分方程初值问题的解必须在**包含初始点 $x_0=0$ 的单一连续区间**上可微，在 $x=1$ 处发生有限时间爆破（Blow-up），因此最大有效区间只能是 $(-\\infty, 1)$。',
    },
  },
  geometry: {
    chapterId: 'geometry',
    universityId: 'stanford',
    university: '斯坦福大学 Stanford',
    flagshipCourse: 'Stanford MATH 51 Linear & Vector Geometry',
    tagline: '数量积管“投影与夹角”，向量积管“面积与法向”',
    howTheyTeach:
      'Stanford MATH 51 用线性代数与几何直觉统一三维解析几何：所有的平面方程 $\\mathbf{n}\\cdot(\\mathbf{r}-\\mathbf{r}_0)=0$ 都是法向量正交条件；所有的点面距离都是差向量在单位法向量上的投影长度；所有缺变量的曲面方程都是沿缺席坐标轴拉伸的柱面。',
    extraInsights: [
      {
        title: '直线与平面夹角为什么是 $\\sin\\theta$？',
        body: '直线方向向量 $\\mathbf{s}$ 与平面法向量 $\\mathbf{n}$ 的夹角 $\\alpha$ 跟线面角 $\\theta$ 互余（$\\theta + \\alpha = 90^\\circ$），所以 $\\sin\\theta = |\\cos\\alpha| = \\frac{|\\mathbf{s}\\cdot\\mathbf{n}|}{|\\mathbf{s}||\\mathbf{n}|}$。',
      },
      {
        title: '空间曲线投影 ≠ 只消一个变量',
        body: '联立两曲面方程消去 $z$ 得到的是母线平行于 $z$ 轴的**投影柱面**；只有再补上坐标面方程 $z=0$，交线才是 $xOy$ 面上的投影曲线。',
      },
    ],
    seminarQuestion: {
      prompt: '已知向量 $\\mathbf{a}$ 与 $\\mathbf{b}$ 的有向标量投影为负数，这在几何上说明什么？',
      takeaway: '说明 $\\mathbf{a}$ 与 $\\mathbf{b}$ 的夹角为钝角（$>90^\\circ$），$\\mathbf{a}$ 在 $\\mathbf{b}$ 方向上的影子落在了 $\\mathbf{b}$ 的反方向上。',
    },
  },
  multivariable: {
    chapterId: 'multivariable',
    universityId: 'eth',
    university: '苏黎世联邦理工 ETH Zurich',
    flagshipCourse: 'ETH Zurich Analysis II & MIT 18.02 (Denis Auroux)',
    tagline: '高维空间有无穷多条路径；全微分就是高维的“切平面近似”',
    howTheyTeach:
      'ETH Zurich 的 Analysis II 与 MIT 18.02（Denis Auroux）强调“一维直觉到高维的跃迁”：一维只有左右两条路，二维平面却有直线、抛物线、螺旋线等无数路径。因此偏导数只代表沿坐标轴切片的斜率，只有**全微分（Total Differential）**才能保证任意方向上的切平面线性逼近都统一成立。',
    extraInsights: [
      {
        title: '偏导存在 → 不一定连续 → 更未必可微',
        body: '经典十字脊曲面 $f(x,y)=\\frac{xy}{x^2+y^2}$ 在两条坐标轴上高度恒为 $0$（故两偏导均为 $0$），但沿 $y=x$ 方向高度保持在 $0.5$，原点处撕裂不连续。',
      },
      {
        title: '梯度的几何双身份',
        body: '在等值面 $f(x,y,z)=c$ 上，梯度 $\\nabla f$ 既垂直于该点切平面，又像雾中登山时脚下最陡峭的上坡方向，这直接解释了 Lagrange 乘子法为什么要求 $\\nabla f = \\lambda \\nabla g$。',
      },
    ],
    seminarQuestion: {
      prompt: '为什么检验了所有直线路径 $y=kx$ 的极限都相等，仍然不能证明重极限存在？',
      takeaway: '因为点还能沿着曲线路径（如抛物线 $y=x^2$）靠近原点。例如 $f(x,y)=\\frac{x^2 y}{x^4+y^2}$ 沿任意直线 $y=kx$ 极限都是 $0$，但沿 $y=x^2$ 极限却是 $\\frac{1}{2}$！',
    },
  },
  'multiple-integral': {
    chapterId: 'multiple-integral',
    universityId: 'nus',
    university: '新加坡国立大学 NUS',
    flagshipCourse: 'NUS MA2104 Multivariable Calculus',
    tagline: '看清区域投影定限，记住坐标变换里的“网格伸缩因子 Jacobian”',
    howTheyTeach:
      'NUS MA2104 把重积分拆成两项独立技能：第一是几何定限（画出投影区域，用平行坐标轴的射线穿透边界）；第二是变量替换的伸缩几何：极坐标 $r\\,dr\\,d\\theta$ 与球坐标 $\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$ 多出来的因子，是弯曲网格微元真实的面积/体积缩放倍率。',
    extraInsights: [
      {
        title: '换序必须先画图，不要机械改上下限',
        body: '把 $\\int_0^1 dx \\int_x^1 f(x,y)\\,dy$ 换成先 $x$ 后 $y$ 时，只有画出三角形区域 $0\\le x\\le y\\le 1$，才不会把上限写反。',
      },
      {
        title: '先用对称性，再动笔算积分',
        body: '遇到积分区域关于 $y$ 轴（或 $x=y$）对称时，先核对被积函数的奇偶性或轮换对称性（把 $x,y$ 互换后区域不变，则 $\\iint x^2 d\\sigma = \\iint y^2 d\\sigma$），常能把计算量砍掉一半以上。',
      },
    ],
    seminarQuestion: {
      prompt: '极坐标微元为什么不是 $dr\\,d\\theta$，而一定要多乘一个 $r$？',
      takeaway: '离圆心越远，相同角度张角 $d\\theta$ 扫出的圆弧越长（弧长为 $r\\,d\\theta$），小扇环微元近似为长 $r\\,d\\theta$、宽 $dr$ 的小矩形，面积自然是 $r\\,dr\\,d\\theta$。',
    },
  },
  'field-integral': {
    chapterId: 'field-integral',
    universityId: 'snu',
    university: '首尔国立大学 SNU',
    flagshipCourse: 'SNU Vector Calculus & Harvard Math 21a (Oliver Knill)',
    tagline: '第一型积分算“质量”，第二型积分算“做功与通量”',
    howTheyTeach:
      'SNU 与 Harvard Math 21a（Oliver Knill）用物理探测器讲透场论：散度（Divergence）像水龙头或排水口探测器，旋度（Curl）像丢进水流里的微型叶轮。Green、Gauss、Stokes 三大定理本质上是同一句话：**边界上的宏观环流或通量 = 内部微观旋涡或源强的总和**。',
    extraInsights: [
      {
        title: '旋度为零的洞穴奇点反例',
        body: '向量场 $\\left(\\frac{-y}{x^2+y^2}, \\frac{x}{x^2+y^2}\\right)$ 除原点外处处旋度为零，但只要闭曲线绕过原点一圈，环量恒为 $2\\pi$，因为区域不再单连通，不能直接套 Green 公式。',
      },
      {
        title: '补面法与合一投影法实战口诀',
        body: '面对不封闭曲面算通量时，先检查 $\\text{div}\\,\\mathbf{F}$ 是否简洁；若极其简单，就补上一块平面盖子凑成闭曲面用 Gauss 公式，最后再减掉盖子的通量。',
      },
    ],
    seminarQuestion: {
      prompt: '对于有“内洞”的平面复连通区域，Green 公式的正向边界应该怎样定向？',
      takeaway: '永远遵循“人沿边界走时，区域始终保持在左手边”：外边界逆时针，而内洞边界必须顺时针！',
    },
  },
  series: {
    chapterId: 'series',
    universityId: 'utokyo',
    university: '东京大学 UTokyo',
    flagshipCourse: 'UTokyo Mathematical Analysis & Caltech Ma 1a (Apostol)',
    tagline: '小心“无穷多项的顺序陷阱”：端点与一致收敛必须逐一核验',
    howTheyTeach:
      '东京大学数理分析与 Caltech Apostol 体系最重视对“有限项直觉失效”的警觉：有限加法随便交换顺序，但条件收敛级数重排后居然能收敛到任意实数；幂级数算出收敛半径 $R$ 后，端点处比值法失灵，必须单独检验；Fourier 级数则像把复杂钢琴和弦拆回纯正弦音符。',
    extraInsights: [
      {
        title: '调和级数 $\\sum 1/n$：必要条件 ≠ 充分条件',
        body: '虽然通项 $1/n\\to 0$，但把项分组 $(1/3+1/4)>1/2$、$(1/5+\\dots+1/8)>1/2$ 可以凑出无穷多个 $1/2$，从而缓慢却坚定地发散到 $+\\infty$。',
      },
      {
        title: 'Gibbs 现象与傅里叶谐波逼近',
        body: '用连续的正弦波叠加去逼近方波的直角跳变时，虽然 $L^2$ 能量误差趋近于零，但跳变点两侧总会残留约 $9\\%$ 的过冲尖峰，不会随项数增加而消失。',
      },
    ],
    seminarQuestion: {
      prompt: '为什么对幂级数逐项求导或逐项积分时，收敛半径 $R$ 不变，但端点收敛性可能会改变？',
      takeaway: '求导会给通项多乘一个 $n$（可能让原先收敛的端点发散），积分会多除一个 $n+1$（可能让原先发散的端点变成收敛），但对指数级增长的区间内部 $|x|<R$ 完全不影响。',
    },
  },
};
