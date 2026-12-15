import assert from 'node:assert/strict';
import katex from 'katex';
import { chapters } from '../src/data/chapters.ts';
import { knowledgeCards } from '../src/data/knowledge.ts';
import { createBuiltinQuestions } from '../src/data/questions.ts';
import { getUniversityByChapterId, UNIVERSITY_NODES } from '../src/data/universities.ts';
import { overseasCardGuides } from '../src/data/overseasCardGuides.ts';
import { pedagogyByChapter } from '../src/data/universityPedagogy.ts';
import {
  pathFunctionValue, pathLimit, pathPoint,
  riemannFunctions, riemannSum,
  taylorApprox, fourierPartial,
} from '../src/lib/experiments.ts';
import { polarFieldValue } from '../src/lib/math.ts';
import { isAnswerCorrect } from '../src/lib/answerCheck.ts';
import {
  compileExpression,
  evaluateExpression,
  findExtremaInRange,
  findRootsInRange,
  numericalDerivative,
  simpsonIntegral,
} from '../src/lib/exprEngine.ts';
import { generateOfflineTutorReply, retrieveMathContext } from '../src/lib/aiTutor.ts';
import {
  analyzeAndRewriteQuery,
  getBuiltinCorpusChunks,
  tokenizeMathQuery,
} from '../src/lib/ragEngine.ts';

let checks = 0;
const close = (actual, expected, tolerance = 1e-10, message = '') => {
  assert.ok(Number.isFinite(actual), `${message}：结果不是有限数（${actual}）`);
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}：期望 ${expected}，得到 ${actual}`);
  checks += 1;
};
const equal = (actual, expected, message = '') => { assert.equal(actual, expected, message); checks += 1; };

// 1. 内容结构：十二章（同济教材体系）每章八张卡，且不存在重复 ID。
equal(chapters.length, 12, '章节数');
equal(knowledgeCards.length, 96, '知识卡数');
equal(new Set(knowledgeCards.map((card) => card.id)).size, knowledgeCards.length, '知识卡 ID 唯一');
for (const chapter of chapters) {
  const cards = knowledgeCards.filter((card) => card.chapterId === chapter.id);
  equal(cards.length, 8, `${chapter.title}应有八张核心卡`);
  equal(chapter.topics.length >= 8, true, `${chapter.title}应有八项小节清单`);
  for (const card of cards) {
    assert.ok(card.formula && card.statement && card.explanation && card.pitfall && card.reference);
    assert.ok(card.conditions.length >= 3);
    assert.ok(card.subtopics.length >= 3, `${card.id} 缺小节`);
    assert.ok(card.deepDive.length >= 2 && card.deepDive.every((b) => b.heading && b.items.length >= 2), `${card.id} 深入要点不足`);
    assert.ok(card.example.prompt && card.example.steps.length >= 2 && card.example.conclusion, `${card.id} 例题不完整`);
    assert.ok(card.examTips.length >= 2, `${card.id} 考点提醒不足`);
    assert.ok(card.intuition && card.intuition.length >= 10, `${card.id} 缺一句话理解`);
    assert.ok(card.selfCheck && card.selfCheck.question && card.selfCheck.answer, `${card.id} 缺自测问答`);
    assert.ok(!/[^\\]exists/.test(card.statement), `${card.id} 行内公式丢失反斜杠`);
    checks += 9;
  }
}

// 2. 海外名校地球映射完整性：10 所海外名校覆盖全部 12 章，无遗漏无重复且无国内高校混入
equal(UNIVERSITY_NODES.length, 10, '海外名校地球节点数量');
equal(new Set(UNIVERSITY_NODES.map((n) => n.id)).size, 10, '名校节点 ID 唯一');
equal(new Set(UNIVERSITY_NODES.map((n) => n.code)).size, 10, '名校代码唯一');
for (const node of UNIVERSITY_NODES) {
  assert.ok(!/清华|北大|北京|上海|复旦/.test(node.university + node.city), `${node.id} 应为海外高校`);
  assert.ok(Array.isArray(node.labIds) && node.labIds.length >= 1, `${node.id} 必须配置至少 1 个专属实验`);
  checks += 2;
}
const mappedChapterIds = UNIVERSITY_NODES.flatMap((n) => n.chapterIds);
equal(mappedChapterIds.length, 12, '名校节点映射章节总数应为 12');
equal(new Set(mappedChapterIds).size, 12, '名校节点映射章节无重复');
for (const ch of chapters) {
  assert.ok(mappedChapterIds.includes(ch.id), `章节 ${ch.id} 必须映射到某个海外名校节点`);
  assert.ok(getUniversityByChapterId(ch.id).chapterIds.includes(ch.id), `getUniversityByChapterId(${ch.id}) 应反查到对应名校`);
  checks += 2;
}

// 3. 专题实验数学引擎校验
for (const kind of ['linear', 'parabola']) {
  for (const k of [-1.5, 0, 0.5, 1, 2]) {
    for (const x of [-0.7, -0.1, 0.1, 0.7]) {
      const [px, py] = pathPoint(kind, k, x);
      close(pathFunctionValue(kind, k, x), polarFieldValue(px, py), 1e-10, `${kind} 路径代入`);
    }
    close(pathLimit(kind, k), kind === 'linear' ? k / (1 + k * k) : 0, 1e-12, `${kind} 路径极限`);
  }
}
close(pathLimit('linear', 0), 0, 0, '坐标轴路径');
close(pathLimit('linear', 1), 0.5, 0, 'y=x 路径');
assert.notEqual(pathLimit('linear', 0), pathLimit('linear', 1), '两条路径必须给出不同结果以证伪重极限');
checks += 1;

close(riemannSum('square', 'left', 1), 0, 0, 'x² 左端点 n=1');
close(riemannSum('square', 'right', 1), 1, 0, 'x² 右端点 n=1');
close(riemannSum('square', 'midpoint', 1), 0.25, 0, 'x² 中点 n=1');
close(riemannSum('square', 'trapezoid', 1), 0.5, 0, 'x² 梯形 n=1');
close(riemannSum('square', 'left', 2), 0.125, 0, 'x² 左端点 n=2');
close(riemannSum('square', 'right', 2), 0.625, 0, 'x² 右端点 n=2');
close(riemannSum('square', 'midpoint', 2), 0.3125, 0, 'x² 中点 n=2');
close(riemannSum('square', 'trapezoid', 2), 0.375, 0, 'x² 梯形 n=2');
for (const id of ['square', 'sine', 'exp', 'ln1p', 'inv1p', 'sqrt']) {
  for (const method of ['left', 'right', 'midpoint', 'trapezoid']) {
    const exact = riemannFunctions[id].exact;
    const coarseError = Math.abs(riemannSum(id, method, 8) - exact);
    const fineError = Math.abs(riemannSum(id, method, 128) - exact);
    assert.ok(fineError < coarseError, `${id}/${method} 加密后误差应下降`);
    assert.ok(fineError < 0.01, `${id}/${method} n=128 时应达到误差阈值 0.01`);
    checks += 2;
  }
}

close(taylorApprox('sin', 0.7, 1), 0.7, 0, 'sin 一阶展开');
close(taylorApprox('sin', 0.7, 3), 0.7 - 0.7 ** 3 / 6, 0, 'sin 三阶展开');
close(taylorApprox('cos', 0.7, 2), 1 - 0.7 ** 2 / 2, 0, 'cos 二阶展开');
close(taylorApprox('exp', 0.7, 3), 1 + 0.7 + 0.7 ** 2 / 2 + 0.7 ** 3 / 6, 0, 'exp 三阶展开');
close(taylorApprox('sin', -0.8, 9), -taylorApprox('sin', 0.8, 9), 1e-14, 'sin Taylor 多项式为奇函数');
close(taylorApprox('cos', -0.8, 10), taylorApprox('cos', 0.8, 10), 1e-14, 'cos Taylor 多项式为偶函数');
close(taylorApprox('sin', 0.5, 15), Math.sin(0.5), 1e-14, 'sin 高阶展开');
close(taylorApprox('cos', 0.5, 14), Math.cos(0.5), 1e-14, 'cos 高阶展开');
close(taylorApprox('exp', 1, 15), Math.E, 1e-12, 'exp 高阶展开');
close(taylorApprox('ln1p', 0.4, 3), 0.4 - 0.4 ** 2 / 2 + 0.4 ** 3 / 3, 1e-14, 'ln(1+x) 三阶展开');
close(taylorApprox('ln1p', 0.5, 15), Math.log(1.5), 1e-5, 'ln(1+x) 收敛区间内逼近');
close(taylorApprox('tan', 0.3, 5), 0.3 + 0.3 ** 3 / 3 + (2 / 15) * 0.3 ** 5, 1e-14, 'tan 五阶展开');
close(taylorApprox('tan', 0.5, 15), Math.tan(0.5), 1e-6, 'tan 收敛区间内逼近');
close(taylorApprox('binomial', 0.5, 15, 0.5), Math.sqrt(1.5), 1e-5, '(1+x)^0.5 收敛区间内逼近');
close(taylorApprox('binomial', 0.4, 4, -1), 1 - 0.4 + 0.4 ** 2 - 0.4 ** 3 + 0.4 ** 4, 1e-14, '(1+x)^-1 等比展开');
close(taylorApprox('binomial', 1.7, 2, 2), (1 + 1.7) ** 2, 1e-14, '(1+x)^2 二阶即精确');
close(taylorApprox('powerBase', 0.8, 15, 1), 2 ** 0.8, 1e-10, '(1+a)^x a=1 高阶展开');
close(taylorApprox('powerBase', 1.2, 15, Math.E - 1), Math.exp(1.2), 1e-10, '(1+a)^x 退化为 e^x');
close(taylorApprox('arctan', 0.5, 5), 0.5 - 0.5 ** 3 / 3 + 0.5 ** 5 / 5, 1e-14, 'arctan 五阶展开');
close(taylorApprox('arctan', 0.5, 15), Math.atan(0.5), 1e-6, 'arctan 收敛区间内逼近');

for (const wave of ['square', 'sawtooth']) {
  close(fourierPartial(wave, 0, 31), 0, 0, `${wave} 在 0 的正弦级数`);
  close(fourierPartial(wave, Math.PI, 31), 0, 1e-12, `${wave} 在 π 的正弦级数`);
}
close(fourierPartial('square', Math.PI / 2, 1), 4 / Math.PI, 1e-12, '方波首项');
close(fourierPartial('square', Math.PI / 2, 1999), 1, 0.002, '方波连续点收敛');
close(fourierPartial('sawtooth', Math.PI / 2, 2000), Math.PI / 2, 0.002, '锯齿波连续点收敛');
close(fourierPartial('triangle', Math.PI / 2, 31), Math.PI / 2, 1e-12, '三角波在 π/2 精确对称点');
close(fourierPartial('triangle', 0, 199), 0, 0.005, '三角波在尖角 0 收敛');
close(fourierPartial('triangle', Math.PI, 199), Math.PI, 0.005, '三角波在端点 π 收敛');

const extra = await import('../src/lib/chapterExperiments.ts');
equal(extra.epsilonThreshold(2, .25), 8, '严格阈值');
close(extra.sequenceTerm(2, 8), .25, 0, '边缘不进入严格误差带');
assert.ok(extra.sequenceTerm(2, 9) < .25); checks += 1;
close(extra.eulerValue(1, 1, 2), 2.25, 0, 'Euler 两步');
close(extra.eulerValue(-2, 1, 2), 0, 0, 'Euler 步因子为零');
close(extra.exactOde(1, 1, 1), Math.E, 1e-14, 'ODE 精确值');
close(extra.vectorProjection(2, 60), 1, 1e-12, '有符号投影');
close(extra.vectorProjection(2, 120), -1, 1e-12, '反向投影');
close(extra.sectorArea(2, Math.PI), 2 * Math.PI, 1e-12, '半圆面积');
close(extra.circulation(2, -1, false), -8 * Math.PI, 1e-12, '顺时针环量');
close(extra.circulation(2, 1, false), 8 * Math.PI, 1e-12, '逆时针环量');
close(extra.circulation(3, 1, true), 2 * Math.PI, 1e-12, '奇点场环量与半径无关');

equal(isAnswerCorrect('0.5', '$\\frac12$'), true, '小数与 LaTeX 分数等价');
equal(isAnswerCorrect('1/2', '\\frac{1}{2}'), true, '普通分数与 LaTeX 分数等价');
equal(isAnswerCorrect('-1,1', '(-1,1)'), false, '开区间括号不能被抹掉');
equal(isAnswerCorrect('(-1,1)', '(-1,1)'), true, '相同区间判对');
equal(isAnswerCorrect('sin2', 'sin(2)'), false, '函数括号不能直接抹掉');
equal(isAnswerCorrect('x^2', 'x^{2}'), true, '简单花括号差异可归一');
equal(isAnswerCorrect('√2', '\\sqrt{2}'), true, '根号与 LaTeX 命令等价');

// 4. 全量 KaTeX 渲染：知识卡 + 名校教法 + 题库
const renderTex = (tex, displayMode, where) => {
  try {
    katex.renderToString(tex, { throwOnError: true, displayMode, strict: 'ignore', output: 'html' });
  } catch (err) {
    assert.fail(`${where} KaTeX 渲染失败：${err.message}`);
  }
  checks += 1;
};
const scanInline = (text, where) => {
  if (typeof text !== 'string') return;
  const re = /\$([^$]+)\$/g;
  let match;
  while ((match = re.exec(text)) !== null) renderTex(match[1], false, where);
};
for (const card of knowledgeCards) {
  renderTex(card.formula, true, `${card.id} 主公式`);
  const texts = [
    card.statement, card.intuition, card.explanation, card.pitfall,
    card.selfCheck.question, card.selfCheck.answer,
    ...card.conditions, ...card.subtopics, ...card.related,
    ...card.deepDive.flatMap((block) => [block.heading, ...block.items]),
    card.example.prompt, ...card.example.steps, card.example.conclusion,
    ...card.examTips, card.reference,
  ];
  for (const text of texts) scanInline(text, card.id);
}

// 海外名校教法档案 & 全部 96 张知识卡海外直觉解码完整性与 KaTeX 校验
for (const chapter of chapters) {
  const ped = pedagogyByChapter[chapter.id];
  assert.ok(ped, `缺少章节 ${chapter.id} 的海外名校教法档案`);
  assert.ok(ped.university && ped.flagshipCourse && ped.howTheyTeach, `${chapter.id} 名校档案字段不足`);
  assert.ok(!/清华|北大|复旦|交大|北邮/.test(ped.university), `${chapter.id} 教法应为海外名校`);
  assert.ok(ped.extraInsights.length >= 2, `${chapter.id} 延伸直觉条数应 >= 2`);
  assert.ok(ped.seminarQuestion.prompt && ped.seminarQuestion.takeaway, `${chapter.id} 缺课堂思考题`);
  scanInline(ped.tagline, `pedagogy-${chapter.id}`);
  scanInline(ped.howTheyTeach, `pedagogy-${chapter.id}`);
  for (const ins of ped.extraInsights) scanInline(ins.body, `pedagogy-${chapter.id}`);
  scanInline(ped.seminarQuestion.prompt, `pedagogy-${chapter.id}`);
  scanInline(ped.seminarQuestion.takeaway, `pedagogy-${chapter.id}`);
  checks += 4;
}
equal(Object.keys(overseasCardGuides).length, 96, '全部 96 张知识卡均须配备海外名校通俗直觉解码');
for (const card of knowledgeCards) {
  const guide = overseasCardGuides[card.id];
  assert.ok(guide, `缺少卡片 ${card.id} 的海外名校直觉解码`);
  assert.ok(guide.course && guide.englishTerm && guide.analogy.length >= 25, `${card.id} 海外直觉解码内容不完整`);
  scanInline(guide.analogy, `overseas-guide-${card.id}`);
  checks += 2;
}

// 5. 内置题库校验
const builtinQuestions = createBuiltinQuestions();
equal(builtinQuestions.length, 96, '内置题库应有 96 题');
equal(new Set(builtinQuestions.map((q) => q.id)).size, 96, '内置题目 ID 唯一');
for (const chapter of chapters) {
  const chapterQuestions = builtinQuestions.filter((q) => q.chapterId === chapter.id);
  equal(chapterQuestions.length, 8, `${chapter.title}应有 8 道内置题`);
  for (const level of ['基础', '中等', '提高']) {
    assert.ok(chapterQuestions.some((q) => q.difficulty === level), `${chapter.title}应覆盖“${level}”难度`);
    checks += 1;
  }
}
for (const q of builtinQuestions) {
  assert.ok(q.title && q.stem && q.answer && q.explanation && q.hint, `${q.id} 缺少必要字段`);
  equal(q.type, 'choice', `${q.id} 内置题应统一为选择题`);
  assert.ok(q.options.length === 4 && /^[A-D]$/.test(q.answer), `${q.id} 选择题格式不正确`);
  const qTexts = [q.title, q.stem, q.answer, q.explanation, q.hint, ...q.options];
  for (const text of qTexts) scanInline(text, q.id);
  checks += 1;
}

// 6. GeoDraw 无 eval 表达式引擎与微积分数值计算校验
const c1 = compileExpression('2x + a*sin(k*x)');
equal(c1.ok, true, '隐式乘法与参数解析');
if (c1.ok) {
  close(evaluateExpression(c1.expr, { x: Math.PI / 2, a: 3, k: 1 }), Math.PI + 3, 1e-12, '表达式求值');
}
const cCube = compileExpression('x^3 - 3x');
assert.ok(cCube.ok);
if (cCube.ok) {
  close(numericalDerivative(cCube.expr, 2, {}), 9, 1e-6, 'x^3-3x 在 x=2 的数值导数');
  const extrema = findExtremaInRange(cCube.expr, -2.5, 2.5, {});
  equal(extrema.length, 2, 'x^3-3x 应找到 2 个极值点');
  close(extrema[0].x, -1, 1e-3, '极大值点 x=-1');
  close(extrema[1].x, 1, 1e-3, '极小值点 x=1');
}
const cSq = compileExpression('x^2');
assert.ok(cSq.ok);
if (cSq.ok) {
  close(simpsonIntegral(cSq.expr, 0, 3, {}), 9, 1e-8, 'Simpson 积分 ∫₀³ x² dx = 9');
}
const cRoot = compileExpression('x^2 - 2');
assert.ok(cRoot.ok);
if (cRoot.ok) {
  const roots = findRootsInRange(cRoot.expr, -2, 2, {});
  equal(roots.length, 2, 'x^2-2 应找到 ±√2');
  close(roots[0], -Math.SQRT2, 1e-5, '负根 -√2');
  close(roots[1], Math.SQRT2, 1e-5, '正根 √2');
}
const cPole = compileExpression('1/x');
assert.ok(cPole.ok);
if (cPole.ok) {
  const poleRoots = findRootsInRange(cPole.expr, -2, 2, {});
  equal(poleRoots.length, 0, '1/x 在 x=0 为无穷间断点而非零点');
}
for (const bad of ['', 'process.exit(1)', 'window.alert(1)', 'sin(']) {
  equal(compileExpression(bad).ok, false, `非法或危险表达式应被拒绝: ${bad}`);
}

// 7. 纯离线 AI 助教检索与回答校验（含名校单章隔离）
for (const query of ['洛必达法则什么时候失效', '多元极限路径反例', '幂级数端点收敛域', 'Fourier 间断点']) {
  const ctx = retrieveMathContext(query);
  assert.ok(ctx.cards.length >= 1, `离线检索应命中知识卡: ${query}`);
  const reply = generateOfflineTutorReply(query);
  assert.ok(reply.content.length > 40 && reply.references.length >= 1, `离线助教应生成有效解析: ${query}`);
  checks += 2;
}
const scopedCtx = retrieveMathContext('Fourier 间断点', undefined, ['limits']);
assert.ok(scopedCtx.cards.length >= 1 && scopedCtx.cards.every((c) => c.chapterId === 'limits'), '限定 limits 时离线检索只能返回第1章知识卡');
checks += 1;

// 8. RAG 2.0 细粒度分块、数学分词、意图识别、多轮改写、低置信度拒答、个人错题预警与条件自检校验
const allRagChunks = getBuiltinCorpusChunks();
assert.ok(allRagChunks.length >= 600, 'RAG 2.0 细粒度语料分块数量应 >= 600');
for (const kind of ['formula', 'condition', 'pitfall', 'mechanism', 'example', 'overseas', 'pedagogy', 'question']) {
  assert.ok(allRagChunks.some((c) => c.kind === kind), `RAG 2.0 语料必须包含类型: ${kind}`);
  checks += 1;
}
for (const ch of chapters) {
  assert.ok(allRagChunks.some((c) => c.chapterId === ch.id), `RAG 2.0 语料必须覆盖章节: ${ch.id}`);
  checks += 1;
}

const mathTokens = tokenizeMathQuery('用 \\varepsilon-N 定义证明 \\lim 怎么判断');
assert.ok(mathTokens.includes('epsilon') && mathTokens.includes('极限'), 'LaTeX 公式感知分词应归一化 epsilon 与极限');
assert.ok(!mathTokens.includes('怎么'), '应过滤通用疑问停用词 bigram');
checks += 2;

equal(analyzeAndRewriteQuery('使用洛必达法则需要满足哪些条件？').intent, 'condition', '条件意图识别');
equal(analyzeAndRewriteQuery('等价无穷小替换有什么常见反例和陷阱？').intent, 'pitfall', '反例意图识别');
equal(analyzeAndRewriteQuery('请给一道夹逼准则的分步例题').intent, 'example', '例题意图识别');
equal(analyzeAndRewriteQuery('怎样用海外名校直觉理解全微分？').intent, 'intuition', '直觉意图识别');

const rewritten = analyzeAndRewriteQuery('再举个反例', [
  {
    id: 'a1',
    role: 'assistant',
    content: '关于导数与可微的关系',
    createdAt: new Date().toISOString(),
    mode: 'offline',
    references: [{ cardId: 'continuous-vs-differentiable', title: '连续与可导的关系', chapterId: 'derivative' }],
  },
]);
assert.ok(rewritten.rewrittenQuery.includes('连续与可导的关系'), '多轮追问应自动补全指代主题');
checks += 1;

// MIT 第1章下问第12章 Fourier 级数：必须触发低置信度拒答，且提示东京大学第12章
const abstainedReply = generateOfflineTutorReply('Fourier 级数在间断点收敛到哪？', 'limits', ['limits']);
equal(abstainedReply.ragTrace.abstained, true, 'MIT 第1章问 Fourier 级数应触发低置信度拒答');
equal(abstainedReply.ragTrace.verification.status, 'abstained', '核验状态应为 abstained');
equal(abstainedReply.ragTrace.verification.suggestedChapterId, 'series', '应推荐第12章 series');
assert.ok(abstainedReply.ragTrace.verification.suggestedUniversity?.includes('UTokyo'), '应提示归属东京大学');
equal(abstainedReply.references.length, 0, '拒答时不应输出跨章参考链接');
checks += 1;

// MIT 第1章内提问：正常召回 + [E1] 引用 + 条件自检通过 + 个人错题预警
const inScopeReply = generateOfflineTutorReply(
  '等价无穷小为什么在加减法里不能直接替换？',
  'limits',
  ['limits'],
  [
    {
      id: 'm-limit-1',
      kind: 'mistake',
      title: '加减法误用等价无穷小替换',
      chapterId: 'limits',
      question: '求 (tan x - sin x)/x^3 极限时直接将 tan x 和 sin x 替换为 x',
      error: '在减法中直接替换导致主项抵消为 0',
      discovery: '改用 Taylor 展开到 x^3 项后发现真实极限为 1/2',
      correction: '加减法中分子分母出现抵消时必须展开到更高阶无穷小',
      reference: '同济第1章',
      prompt: '',
      rawResponse: '',
      status: 'review',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
);
equal(inScopeReply.ragTrace.abstained, false, 'MIT 章内提问不应拒答');
assert.ok(inScopeReply.ragTrace.chunks.length >= 1 && inScopeReply.ragTrace.chunks[0].label === 'E1', '应生成 E1 证据块');
assert.ok(inScopeReply.content.includes('[E1]'), '离线合成回复应包含 [E1] 引用标注');
assert.ok(inScopeReply.ragTrace.mistakeAlertCount >= 1 && inScopeReply.content.includes('历史错题预警'), '应触发个人错题预警');
assert.notEqual(inScopeReply.ragTrace.verification.status, 'caution', '内置合规离线回复应通过条件覆盖自检');
checks += 4;

console.log(`MathDesk（C4 纯高等数学工作台）全量校验通过：${checks} 项断言。`);
