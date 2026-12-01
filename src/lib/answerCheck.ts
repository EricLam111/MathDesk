function baseNormalize(value: string) {
  return value
    .replace(/\$/g, '')
    .replace(/\\left|\\right/g, '')
    .replace(/\\[,;!]/g, '')
    .replace(/\\quad|\\qquad/g, '')
    .replace(/[−–—]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/\\cdot/g, '*')
    .replace(/÷/g, '/')
    .replace(/[（]/g, '(').replace(/[）]/g, ')')
    .replace(/[［]/g, '[').replace(/[］]/g, ']')
    .replace(/，/g, ',')
    .replace(/π/g, '\\pi')
    .replace(/≤/g, '\\le')
    .replace(/≥/g, '\\ge')
    .replace(/√/g, '\\sqrt')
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

function normalizeLatexGroups(value: string) {
  let next = value;
  let previous = '';
  while (next !== previous) {
    previous = next;
    next = next
      .replace(/([\^_])\{([^{}]*)\}/g, '$1$2')
      .replace(/(\\[A-Za-z]+)\{([^{}]*)\}/g, '$1$2');
  }
  return next;
}

function compact(value: string) {
  return normalizeLatexGroups(expandFractions(baseNormalize(value)))
    .replace(/\s+/g, '')
    .replace(/^=+/, '');
}

function numericValue(value: string) {
  let compacted = compact(value);
  let previous = '';
  while (compacted !== previous) {
    previous = compacted;
    compacted = compacted.replace(/^\(([^()]+)\)$/, '$1');
  }
  compacted = compacted.replace(/\(([-+]?(?:\d+\.?\d*|\.\d+))\)/g, '$1');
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
