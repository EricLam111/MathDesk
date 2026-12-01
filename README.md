# MathDesk｜高等数学学习与验证工作台

[![CI](https://github.com/EricLam111/MathDesk/actions/workflows/ci.yml/badge.svg)](https://github.com/EricLam111/MathDesk/actions/workflows/ci.yml)

《工科数学分析》数智实践大作业 **C4：数学分析学习工作台**。项目延续墨蓝、氧化青与数学图纸风格，将知识导航、交互实验、练习题库和错题／AI 纠错本整合为一个完全离线的单文件 Web 应用。

## 快速开始

```sh
git clone https://github.com/EricLam111/MathDesk.git
cd MathDesk
npm ci
npm run dev -- --port 4173
```

生产构建：

```sh
npm run build
```

构建结果为 **`dist/index.html`**。这是一个约 2.2 MB 的单文件应用，可直接双击打开；无需安装、账号、服务器或网络。根目录 `index.html` 只是 Vite 开发入口，不能替代离线构建。

## 功能

- **知识导航**：按教材十二章组织、共 72 张核心卡（每章 6 张）。每张卡先给「一句话理解」建立直观，再讲清结论、适用条件与为什么成立；章节索引悬停展开小节清单，知识卡停留约 2.4 秒后滑出「深入要点 / 例题示范 / 自测问答 / 考点提醒」。下一张卡随内容平滑下移，关闭后复位；点击按钮可固定展开，触屏与键盘同样可用。
- **数学实验**：ε–N 误差带、Taylor 逼近、Riemann 和、Euler 折线、向量投影、多元路径、极坐标扇形、圆周环量和 Fourier 部分和。每个实验区分数值观察与严格结论。
- **练习题库**：题目、选项、答案与解析支持本地创建、编辑、删除和 JSON 导入导出；含章节、难度与练习状态筛选。选择题逐项核对；数值、区间或固定文本类简答题可按规范化答案自动核对，证明与开放过程题由学习者自评。
- **原题与纠错本关联**：从一道题生成纠错记录，保存稳定的题目 ID；纠错本可返回原题，题库可打开关联记录。删除原题不会误删已有纠错记录。
- **纠错本**：普通错题与 AI 纠错、筛选、复习状态和备份导入导出。AI 记录保留 Prompt、原始回答、模型与对话日期；内置记录是普通学习示例，不是 AI 过程实录。

## 数据与隐私

数据保存在当前浏览器的 `localStorage`：

- 纠错本：`mathdesk.notebook.v1`
- 题库：`mathdesk.questions.v1`

应用不上传任何记录，也不核验用户录入的 AI 回答来源。直接打开本地文件时，浏览器可能按文件路径隔离存储；移动文件、更换浏览器或清除站点数据前，请分别导出题库与纠错本。导入按记录 ID 合并，未命中的原有记录保留。若存储中混入无法识别的单条记录，有效记录仍会加载，原始 JSON 会写入对应的 `.recovery` 备份键。

## 验证

环境：Node.js 22.18+、Python 3.10+、Chromium。

```sh
npm ci
npm run verify:math
npm run build

python -m pip install -r requirements-dev.txt
python -m playwright install chromium
npm run verify:release
npm run verify:questions
```

- `verify:math`：数学结果与知识内容断言。
- `verify:release`：离线加载、12 章知识卡、9 个交互实验、抽屉交互、四种视口、纠错本持久化及零外部请求。
- `verify:questions`：题库、自动判题、旧数据迁移及原题与纠错本双向关联。

GitHub Actions 会执行依赖安装、数学验证和生产构建，并上传单文件构建产物。

## 项目结构

```text
src/data/         十二章目录与 72 张知识卡
src/lib/          实验计算、题库、自动判分与本地存储
src/components/   知识导航、交互实验、题库与纠错本
scripts/          数学验证、浏览器回归、文档生成、录屏与打包
docs/             设计说明、数学验证记录与测试报告
.github/          GitHub Actions 工作流
```

## 交付与限制

课程交付材料（说明表、PDF、演示视频、源码 ZIP、贡献表模板和答辩 PPTX）由 `scripts/` 中的脚本在本机生成，不提交到仓库；生成后的文件位于被忽略的 `交付/` 目录。

工作台覆盖高数十二章的代表性主题，不是完整教材或通用符号求解器；不接入在线 AI 模型，图像和数值用于观察与验证，不替代证明。自动判题只承诺可规范化最终答案的数值或固定文本等价，不冒充任意证明或代数表达式判定。

## 技术栈

React 19、TypeScript、Vite、KaTeX、Lucide、React SVG、`vite-plugin-singlefile`。依赖许可证随本地交付包生成。
