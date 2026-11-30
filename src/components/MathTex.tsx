import { useMemo } from 'react';
import katex from 'katex';

interface MathTexProps {
  tex: string;
  display?: boolean;
  className?: string;
}

export function MathTex({ tex, display = false, className = '' }: MathTexProps) {
  const html = useMemo(() => katex.renderToString(tex, {
    displayMode: display,
    throwOnError: false,
    strict: 'warn',
    output: 'html',
  }), [tex, display]);

  return (
    <span
      className={`${display ? 'math-display' : 'math-inline'} ${className}`}
      aria-label={tex}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
