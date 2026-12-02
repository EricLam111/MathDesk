import assert from 'node:assert/strict';
import { chapters } from '../src/data/chapters.ts';
import { knowledgeCards } from '../src/data/knowledge.ts';
import { createBuiltinQuestions } from '../src/data/questions.ts';
import {
  pathFunctionValue, pathLimit, pathPoint,
  riemannFunctions, riemannSum,
  taylorApprox, fourierPartial,
} from '../src/lib/experiments.ts';
import { polarFieldValue } from '../src/lib/math.ts';
import { isAnswerCorrect } from '../src/lib/answerCheck.ts';
import katex from 'katex';

let checks = 0;
const close = (actual, expected, tolerance = 1e-10, message = '') => {
  assert.ok(Number.isFinite(actual), `${message}：结果不是有限数（${actual}）`);
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}：期望 ${expected}，得到 ${actual}`);
  checks += 1;
};
const equal = (actual, expected, message = '') => { assert.equal(actual, expected, message); checks += 1; };

// 内容结构：十二章（同济教材体系）每章八张卡，且不存在重复 ID。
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

// 路径反例：直接代入与原函数一致，直线结果与 x 无关，抛物线极限为 0。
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

// Riemann 和：用 x² 的小分割精确值验证四种方法，再检查误差随加密下降。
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
    assert.ok(fineError < 0.01, `${id}/${method} n=128 时应达到本组统一误差阈值 0.01`);
    checks += 2;
  }
}

// Taylor：低阶系数、奇偶性、收敛区内部误差与扩展初等函数。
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
const xForEquivalentCheck = 0.001;
const ratio = (Math.tan(xForEquivalentCheck) - Math.sin(xForEquivalentCheck)) / xForEquivalentCheck ** 3;
close(ratio, 0.5, 1e-6, 'tan x−sin x 的三阶主项');

// Fourier：间断点均为左右极限平均 0；连续三角波一致收敛；连续点随项数增加逼近目标。
for (const wave of ['square', 'sawtooth']) {
  close(fourierPartial(wave, 0, 31), 0, 0, `${wave} 在 0 的正弦级数`);
  close(fourierPartial(wave, Math.PI, 31), 0, 1e-12, `${wave} 在 π 的正弦级数（允许浮点误差）`);
}
close(fourierPartial('square', Math.PI / 2, 1), 4 / Math.PI, 1e-12, '方波首项');
close(fourierPartial('square', Math.PI / 2, 1999), 1, 0.002, '方波连续点收敛');
close(fourierPartial('sawtooth', Math.PI / 2, 2000), Math.PI / 2, 0.002, '锯齿波连续点收敛');
close(fourierPartial('triangle', Math.PI / 2, 31), Math.PI / 2, 1e-12, '三角波在 π/2 精确对称点');
close(fourierPartial('triangle', 0, 199), 0, 0.005, '三角波在尖角 0 收敛');
close(fourierPartial('triangle', Math.PI, 199), Math.PI, 0.005, '三角波在端点 π 收敛');

// Green 反例的参数方程独立复算：Pdx+Qdy=dt，因此单位圆正向积分为 2π。
let integral = 0;
const slices = 20000;
const h = 2 * Math.PI / slices;
for (let i = 0; i < slices; i += 1) {
  const t = (i + 0.5) * h;
  const x = Math.cos(t), y = Math.sin(t);
  const dx = -Math.sin(t), dy = Math.cos(t);
  const p = -y / (x * x + y * y), q = x / (x * x + y * y);
  integral += (p * dx + q * dy) * h;
}
close(integral, 2 * Math.PI, 1e-9, '旋度为零但闭路积分不为零');

const extra = await import('../src/lib/chapterExperiments.ts');
equal(extra.epsilonThreshold(2, .25), 8, '严格阈值');
close(extra.sequenceTerm(2, 8), .25, 0, '边缘不进入严格误差带');
assert.ok(extra.sequenceTerm(2, 9) < .25); checks += 1;
close(extra.eulerValue(1, 1, 2), 2.25, 0, 'Euler 两步');
close(extra.eulerValue(-2, 1, 2), 0, 0, 'Euler 步因子为零');
close(extra.exactOde(1, 1, 1), Math.E, 1e-14, 'ODE 精确值');
close(extra.vectorProjection(2, 60), 1, 1e-12, '有符号投影');
close(extra.vectorProjection(2, 120), -1, 1e-12, '反向投影');
close(extra.sectorArea(2, Math.PI), 2*Math.PI, 1e-12, '半圆面积');
close(extra.circulation(2, -1, false), -8*Math.PI, 1e-12, '顺时针环量');
close(extra.circulation(2, 1, false), 8*Math.PI, 1e-12, '逆时针环量');
close(extra.circulation(3, 1, true), 2*Math.PI, 1e-12, '奇点场环量与半径无关');
close(extra.sequenceTermByModel('alternating', 2, 3), -2/3, 1e-12, '交错数列项符号');
equal(extra.epsilonThresholdByModel('sqrt', 2, 0.25), 64, '1/√n 误差门槛平方增长');
const logisticSeries = extra.eulerStepSeries('logistic', 1, 20);
close(logisticSeries[20], extra.exactOdeByModel('logistic', 1, 1), 0.01, 'Logistic Euler 逼近精确解');
const gaussianSeries = extra.eulerStepSeries('gaussian', 1, 40);
close(gaussianSeries[40], extra.exactOdeByModel('gaussian', 1, 1), 0.015, '高斯衰减 Euler 逼近精确解');
close(extra.vectorProjectionByModel('diagonal', 5, 0), 3, 1e-12, '向斜方向 (3/5,4/5) 投影');
close(extra.polarRegionArea('annulus', 2, Math.PI), 0.75 * extra.sectorArea(2, Math.PI), 1e-12, '外半环占全扇形面积 75%');

equal(isAnswerCorrect('0.5', '$\\frac12$'), true, '小数与 LaTeX 分数等价');
equal(isAnswerCorrect('1/2', '\\frac{1}{2}'), true, '普通分数与 LaTeX 分数等价');
equal(isAnswerCorrect('-1,1', '(-1,1)'), false, '开区间括号不能被抹掉');
equal(isAnswerCorrect('(-1,1)', '(-1,1)'), true, '相同区间判对');
equal(isAnswerCorrect('sin2', 'sin(2)'), false, '函数括号不能直接抹掉');
equal(isAnswerCorrect('x^2', 'x^{2}'), true, '简单花括号差异可归一');
equal(isAnswerCorrect('1,2', '{1,2}'), false, '集合花括号不能被当成普通文本抹掉');
equal(isAnswerCorrect('√2', '\\sqrt{2}'), true, '根号与 LaTeX 命令等价');
equal(isAnswerCorrect('π', '\\pi'), true, 'π 与 LaTeX 命令等价');
equal(isAnswerCorrect('≤', '\\le'), true, '不等式符号与 LaTeX 命令等价');

// 全量 KaTeX 渲染：主公式与所有行内公式都必须能无错渲染。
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

// 内置题库：96 道覆盖全 12 章（每章 8 题，且全覆盖三档难度）的选择题，结构与行内 KaTeX 渲染全部校验。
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

console.log(`MathDesk 数学与内容校验通过：${checks} 项断言。`);
