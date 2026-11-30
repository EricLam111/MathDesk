function baseNormalize(value: string) {
  return value
    .replace(/\$/g, '')
    .replace(/\\left|\\right/g, '')
    .replace(/\\[,;!]/g, '')
    .replace(/\\quad|\\qquad/g, '')
    .replace(/[−–—]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[（]/g, '(').replace(/[）]/g, ')')
    .replace(/[［]/g, '[').replace(/[］]/g, ']')
    .replace(/，/g, ',')
    .replace(/[。；;]\s*$/, '')
    .replace(/^(?:答案|answer)\s*[=:：]\s*/i, '')
    .trim()
    .toLowerCase();
}

function expandFractions(value: string) {
  let next = value;
  let previous = '';
  while (next !== previous) {
    previous = next;
    next = next.replace(/\\[dt]?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '($1)/($2)');
  }
  return next.replace(/\\[dt]?frac\s*(\d)\s*(\d)/g, '$1/$2');
}

function compact(value: string) {
  let next = expandFractions(baseNormalize(value)).replace(/\s+/g, '').replace(/^=+/, '');
  let previous = '';
  while (next !== previous) {
    previous = next;
    next = next.replace(/^\(([^()]+)\)$/, '$1');
  }
  return next.replace(/\(([-+]?(?:\d+\.?\d*|\.\d+))\)/g, '$1');
}

function numericValue(value: string) {
  const compacted = compact(value);
  const fraction = compacted.match(/^([-+]?(?:\d+\.?\d*|\.\d+))\/([-+]?(?:\d+\.?\d*|\.\d+))$/);
  if (fraction) {
    const denominator = Number(fraction[2]);
    return denominator === 0 ? null : Number(fraction[1]) / denominator;
  }
  if (/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(compacted)) return Number(compacted);
  return null;
}

export function isAnswerCorrect(input: string, answer: string, acceptedAnswers: string[] = []) {
  const submitted = compact(input);
  if (!submitted) return false;
  const submittedNumber = numericValue(input);
  return [answer, ...acceptedAnswers].some((candidate) => {
    if (compact(candidate) === submitted) return true;
    const expectedNumber = numericValue(candidate);
    return submittedNumber !== null && expectedNumber !== null
      && Math.abs(submittedNumber - expectedNumber) < 1e-9;
  });
}
