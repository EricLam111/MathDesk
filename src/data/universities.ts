import type { LabId } from '../types';

export interface UniversityNode {
  id: string;
  code: string;
  university: string;
  shortName: string;
  city: string;
  country: string;
  lon: number;
  lat: number;
  accent: string;
  chapterIds: string[];
  primaryChapterId: string;
  labIds: LabId[];
  chapterLabel: string;
  flagshipCourse: string;
  focusTag: string;
}

export const UNIVERSITY_NODES: UniversityNode[] = [
  {
    id: 'mit',
    code: 'MIT',
    university: '麻省理工学院 MIT',
    shortName: 'MIT',
    city: '波士顿 · Cambridge MA',
    country: 'USA',
    lon: -71.09,
    lat: 42.36,
    accent: '#147d7e',
    chapterIds: ['limits'],
    primaryChapterId: 'limits',
    labIds: ['epsilon'],
    chapterLabel: '第1章 · 函数、极限与连续',
    flagshipCourse: 'MIT 18.01 · Prof. David Jerison',
    focusTag: 'ε–N 博弈与局部线性化直觉',
  },
  {
    id: 'oxford',
    code: 'OXF',
    university: '牛津大学 Oxford',
    shortName: 'Oxford',
    city: '牛津 · Oxford',
    country: 'UK',
    lon: -1.25,
    lat: 51.75,
    accent: '#2d6094',
    chapterIds: ['derivative', 'mvt'],
    primaryChapterId: 'derivative',
    labIds: ['taylor'],
    chapterLabel: '第2–3章 · 导数、微分与中值定理',
    flagshipCourse: 'Oxford Mathematics 1st-Year Lectures',
    focusTag: '切线近似、中值桥梁与 Taylor 误差预算',
  },
  {
    id: 'uchicago',
    code: 'CHI',
    university: '芝加哥大学 UChicago',
    shortName: 'UChicago',
    city: '芝加哥 · Chicago',
    country: 'USA',
    lon: -87.6,
    lat: 41.79,
    accent: '#6c5b9e',
    chapterIds: ['antiderivative', 'integral'],
    primaryChapterId: 'antiderivative',
    labIds: ['riemann'],
    chapterLabel: '第4–5章 · 不定积分与定积分',
    flagshipCourse: 'UChicago Honors Calculus (Spivak Tradition)',
    focusTag: '原函数族结构与 Riemann 可积性构造',
  },
  {
    id: 'melbourne',
    code: 'MEL',
    university: '墨尔本大学 Melbourne',
    shortName: 'Melbourne',
    city: '墨尔本 · Melbourne',
    country: 'Australia',
    lon: 144.96,
    lat: -37.81,
    accent: '#b0445b',
    chapterIds: ['integral-app'],
    primaryChapterId: 'integral-app',
    labIds: ['riemann'],
    chapterLabel: '第6章 · 定积分的应用',
    flagshipCourse: 'Melbourne MAST10006 Calculus 2',
    focusTag: '微元切片建模与 3D 旋转体体积',
  },
  {
    id: 'ubc',
    code: 'UBC',
    university: '英属哥伦比亚大学 UBC',
    shortName: 'UBC',
    city: '温哥华 · Vancouver',
    country: 'Canada',
    lon: -123.25,
    lat: 49.26,
    accent: '#a0603d',
    chapterIds: ['ode'],
    primaryChapterId: 'ode',
    labIds: ['euler'],
    chapterLabel: '第7章 · 常微分方程',
    flagshipCourse: 'UBC Open CLP Calculus & MIT 18.03',
    focusTag: '斜率场相线直觉与特征共振机制',
  },
  {
    id: 'stanford',
    code: 'STF',
    university: '斯坦福大学 Stanford',
    shortName: 'Stanford',
    city: '硅谷 · Palo Alto',
    country: 'USA',
    lon: -122.17,
    lat: 37.43,
    accent: '#7a6a3a',
    chapterIds: ['geometry'],
    primaryChapterId: 'geometry',
    labIds: ['projection'],
    chapterLabel: '第8章 · 向量代数与空间几何',
    flagshipCourse: 'Stanford MATH 51 Vector Geometry',
    focusTag: '向量积定向、投影与空间二次曲面',
  },
  {
    id: 'eth',
    code: 'ETH',
    university: '苏黎世联邦理工 ETH Zurich',
    shortName: 'ETH Zurich',
    city: '苏黎世 · Zürich',
    country: 'Switzerland',
    lon: 8.55,
    lat: 47.38,
    accent: '#307567',
    chapterIds: ['multivariable'],
    primaryChapterId: 'multivariable',
    labIds: ['paths'],
    chapterLabel: '第9章 · 多元函数微分法',
    flagshipCourse: 'ETH Zurich Analysis II & MIT 18.02',
    focusTag: '路径反例、全微分线性映射与 Hessian',
  },
  {
    id: 'nus',
    code: 'NUS',
    university: '新加坡国立大学 NUS',
    shortName: 'NUS',
    city: '新加坡 · Singapore',
    country: 'Singapore',
    lon: 103.78,
    lat: 1.3,
    accent: '#806032',
    chapterIds: ['multiple-integral'],
    primaryChapterId: 'multiple-integral',
    labIds: ['polar'],
    chapterLabel: '第10章 · 重积分',
    flagshipCourse: 'NUS MA2104 Multivariable Calculus',
    focusTag: 'Fubini 换序与 Jacobian 体积伸缩',
  },
  {
    id: 'snu',
    code: 'SNU',
    university: '首尔国立大学 SNU',
    shortName: 'SNU',
    city: '首尔 · Seoul',
    country: 'South Korea',
    lon: 126.95,
    lat: 37.46,
    accent: '#3f6d9c',
    chapterIds: ['field-integral'],
    primaryChapterId: 'field-integral',
    labIds: ['circulation'],
    chapterLabel: '第11章 · 曲线与曲面积分',
    flagshipCourse: 'SNU Vector Calculus & Harvard Math 21a',
    focusTag: '环量、通量与 Green–Gauss–Stokes 统一',
  },
  {
    id: 'utokyo',
    code: 'UTK',
    university: '东京大学 UTokyo',
    shortName: 'UTokyo',
    city: '东京 · Tokyo',
    country: 'Japan',
    lon: 139.76,
    lat: 35.71,
    accent: '#66508c',
    chapterIds: ['series'],
    primaryChapterId: 'series',
    labIds: ['fourier'],
    chapterLabel: '第12章 · 无穷级数与 Fourier 分析',
    flagshipCourse: 'UTokyo Mathematical Analysis & Caltech Ma 1a',
    focusTag: '收敛边界检验与 Fourier 谐波频谱',
  },
];

export function getUniversityById(id: string): UniversityNode {
  return UNIVERSITY_NODES.find((node) => node.id === id) ?? UNIVERSITY_NODES[0];
}

export function getUniversityByChapterId(chapterId: string): UniversityNode {
  return UNIVERSITY_NODES.find((node) => node.chapterIds.includes(chapterId)) ?? UNIVERSITY_NODES[0];
}
