# MathDesk｜高等数学 / 数学分析学习工作台（C4）

**MathDesk** 是一款面向大学《高等数学》《工科数学分析》《数学分析》课程的 **100% 离线、可视化、可核查** 学习工作台，将 **海外名校直觉地球齿轮入口、96 个知识点海外名校逐点解码、12 章 2D/3D 概念动画、类 GeoGebra 自由绘图、9 大专题实验、96 题分步题库、混合本地优先 AI 助教、错题纠错本（含附录二导出）** 整合到同一个界面中。

---

## 核心模块一览（All in 高等数学）

1. **海外名校高数地球与齿轮导航（`src/earth/` + `src/data/universities.ts`）**
   - 纯 2D Canvas 正交矢量地球配合无滚动条、鼠标滚轮驱动的旋转齿轮（Gear Dial），将高等数学 12 章（同济体系）映射到全球分布均匀的 **10 所海外高校**（MIT、Oxford、UChicago、Melbourne、UBC、Stanford、ETH Zurich、NUS、SNU、UTokyo）与北极 **每日挑战站**。
   - 转动滚轮即可旋转齿轮与地球联动聚焦，点击中心项潜入工作台对应章节。
2. **国内严谨体系 × 96 知识点海外名校直觉解码 + 概念动画剧场（`Knowledge.tsx` + `overseasCardGuides.ts` + `ConceptStage.tsx`）**
   - **12 章 · 96 张结构化知识卡**：每张卡先用国内同济体系讲清形式化表述、使用前条件、高频易错点与分步例题，并**全部 96 卡 100% 配备海外名校通俗直觉解码**（MIT 18.01/18.02/18.03、Oxford、UChicago、Stanford、ETH、3Blue1Brown 等几何物理类比与英文术语）。
   - **海外名校教法专栏（`src/data/universityPedagogy.ts`）**：每章提供对应海外高校招牌课程视角、延伸直觉模型与课堂思考题。
   - **12 章概念动画剧场**：将文字定义转为与进度条同步高亮的可播放 2D 动画或可鼠标拖拽旋转的 3D 投影动画（涵盖 $\varepsilon\text{–}N$、割线变切线、中值扫描、原函数 $+C$ 平移、Riemann 细分、3D 旋转体扫掠、斜率场、3D 向量叉积、多元路径反例曲面、二重积分棱柱细分、3D 旋涡环量与 Fourier 谐波叠加）。
3. **数学实验（`src/components/Lab.tsx` + `src/components/labs/`）**
   - 9 个专题交互式 SVG 实验，严格区分“屏幕直观现象”与“形式化证明结论”。
4. **GeoDraw 类 GeoGebra 自由绘图沙盒（`src/components/GeoDraw.tsx` + `src/lib/exprEngine.ts`）**
   - 无 `eval` 纯 TypeScript 递归下降表达式引擎，支持显函数 $y=f(x)$、参数方程 $(x(t),y(t))$、极坐标 $r(\theta)$、动态参数滑块（$a, b, k$ 动画）、数值导数 $f'(x)$、切点切线、Simpson 定积分阴影与零点/极值自动标注。
   - 支持 **2D / 3D 曲面一键切换**，可自由输入二元曲面 $z=f(x,y)$ 拖拽旋转，支持 PNG 导出与一键记入纠错本。
5. **混合本地优先 AI 助教（`src/components/AiTutor.tsx` + `src/lib/aiTutor.ts`）**
   - **纯离线知识引擎（默认）**：断网双击 `index.html` 即可用，基于 96 张知识卡 + 96 道题库检索返回公式、条件、反例与关联跳转。
   - **可选本地大模型 RAG**：支持连接本机 **Ollama**（`http://127.0.0.1:11434/v1`）或 **LM Studio**，自动注入检索到的知识卡作为上下文，Electron 桌面端经主进程转发免除 CORS 限制。
   - **「找出 AI 的错」闭环**：每条 AI 回复下均提供 **「发现 AI 出错 → 一键记入纠错本（附录二）」** 按钮。
6. **练习题库与错题纠错本（`src/components/QuestionBank.tsx` + `src/components/Notebook.tsx`）**
   - 96 道覆盖 12 章、三档难度的题库，支持分步推导、题内函数图、与纠错本双向关联。
   - 错题本支持普通错题与 AI 纠错两种模式，支持 **一键导出 C4 附录二 CSV（Excel 兼容）与 Markdown 表格**。
7. **纯高数每日挑战（`src/daily/`）**
   - 按日期确定性抽取每日高数练习，支持章节筛选、手动/考试倒计时配额、连续打卡与 Electron 右侧悬浮抽屉。

---

## 本地运行与构建方式

无需联网，支持三种打开方式：

1. **最快捷（单文件离线浏览器版）**：直接双击根目录的 [MathDesk_双击直接打开.html](file:///d:/Documents/Learning%20Bank/MathDesk_双击直接打开.html) 或 [dist/index.html](file:///d:/Documents/Learning%20Bank/dist/index.html)。
2. **桌面端（Electron）**：直接双击 [启动MathDesk桌面版.bat](file:///d:/Documents/Learning%20Bank/启动MathDesk桌面版.bat)，或运行 `npm run desktop:run`。
3. **开发者模式**：

```powershell
npm ci
npm run dev          # 启动 Vite 本地开发服务器
npm run verify:math  # 运行全量高等数学内容、公式、表达式引擎与离线 AI 检索校验
npm run build        # 编译 TypeScript 并打包为单文件离线产物 dist/index.html
```

### 如需接入本地 Ollama 大模型（可选）
1. 本机启动 Ollama 并拉取数学/通用模型（如 `ollama pull qwen2.5:7b`）。
2. 在 MathDesk 左侧进入 **「AI 助教」→「连接 Ollama / 本地模型」**，确认 Base URL 为 `http://127.0.0.1:11434/v1` 并点击「测试本地连接」。
3. 若直接在纯浏览器打开单文件 `index.html` 连接 Ollama，请先设置环境变量 `OLLAMA_ORIGINS="*"` 后重启 Ollama；使用 Electron 桌面版则无需任何跨域配置。

---

## 仓库目录结构

```text
├── src/
│   ├── earth/               # 海外名校高数矢量地球与滚轮齿轮入口
│   ├── components/          # 知识导航、2D/3D 概念动画剧场、GeoDraw、实验台、题库、AI 助教、纠错本
│   ├── daily/               # 纯高等数学每日挑战与 Electron 悬浮抽屉
│   ├── data/                # 12 章大纲、96 张知识卡、96 张海外直觉解码、96 题库、海外名校教法档案
│   └── lib/                 # 无 eval 表达式引擎、3D 投影、实验数值核心、AI 检索与本地存储
├── electron/                # Electron 桌面壳、本地存储同步与免 CORS 本地大模型代理
├── scripts/                 # 自动化校验脚本（verify-math.mjs 等）
├── docs/                    # 设计文档（设计文档.md）与架构决策记录（adr/）
├── GLOSSARY.md              # MathDesk 领域核心词汇表
├── dist/index.html          # 编译产出的 100% 离线单文件应用
└── MathDesk_双击直接打开.html # 根目录离线单文件快捷入口
```
