# MathDesk｜高等数学学习与验证工作台

[![CI](https://github.com/EricLam111/MathDesk/actions/workflows/ci.yml/badge.svg)](https://github.com/EricLam111/MathDesk/actions/workflows/ci.yml)

《工科数学分析》数智实践大作业 **C4：数学分析学习工作台**。项目以墨蓝、氧化青与数学网格纸为视觉基调，将**知识导航、交互数学实验、练习题库、错题与 AI 纠错本**四大模块整合为完全离线的单文件 Web 应用。

## 老师／审阅者如何直接打开使用

无需安装 Node.js、无需联网或配置任何环境：**直接双击打开打包好的离线网页文件即可**（`dist/index.html` 或交付目录中的 `MathDesk_双击直接打开.html`）。

> 注意：仓库根目录的 `index.html` 仅为 Vite 开发源码入口，浏览器无法直接双击运行；离线单文件产物位于 `dist/index.html`（约 2.6 MB，内置全部代码、SVG 实验与 KaTeX 字体）。

## 本地开发与构建（开发者）

环境要求：Node.js 22.18+（运行 Playwright 回归还需 Python 3.10+ 与 Chromium）。

```sh
npm ci
npm run dev          # 启动本地开发服务器
npm run verify:math  # 运行数学公式与内容校验（8404 项断言）
npm run build        # 编译生成单文件离线产物 dist/index.html
```

自动化浏览器回归测试：

```sh
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
npm run verify:release    # 4 种视口、9 个交互实验、96 张知识卡与纠错本全回归
npm run verify:questions  # 题库、96 道选择题、快捷作答与纠错联动 31 项专项回归
```

## 核心功能模块

1. **全课程知识导航**：12 章、**96 张**精讲知识卡（每章 8 张），先给「一句话理解」建立直观，再列清条件、易错点、深入要点、3 步例题、自测问答与考场提醒；支持 1 秒悬停/固定抽屉、章内快速定位条、复习打卡与一键前往实验台／题库。
2. **交互数学实验**：**9 个** SVG 交互实验均支持多模型切换（包含 Taylor 逼近的 `sin/cos/eˣ/ln(1+x)/tan x/(1+x)^α/(1+a)ˣ/arctan x` 与收敛边界、Riemann 和 6 类积分、Fourier 三角波/方波/锯齿波、ε–N 三类数列、Euler 三类 ODE、向量双方向投影、极坐标扇形/外半环、光滑与奇点环量场），支持图面拖拽观察 `x`。
3. **练习题库**：12 章专题入口 + **96 道**内置选择题，支持「随机 10 题自测」「只刷待复习」、键盘快捷键（`A–D` / `Enter` / `←→`）、自定义新增编辑及 JSON 导入导出。
4. **错题与 AI 纠错本**：支持普通错题与 AI 纠错（记录完整 Prompt 与 AI 原始输出）、KaTeX 公式渲染与实时预览，支持夜间深色模式切换与打印速查排版。

## 仓库目录结构

```text
src/              前端源码（components / data / lib / App.tsx / styles.css）
scripts/          自动化校验脚本（verify-math.mjs / verify-release.py / verify-questions.py）
docs/             项目设计文档（设计文档.md）
交付/             可直接交付的离线工作台、源码压缩包与设计文档 PDF
```
