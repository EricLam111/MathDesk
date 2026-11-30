import { MathTex } from './MathTex';

/**
 * Render plain Chinese text that may contain inline math delimited by $...$.
 * Only used for first-party content, never for user HTML.
 */
export function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/\$([^$]+)\$/g);
  return (
    <span className={className}>
      {parts.map((part, index) => index % 2 === 1
        ? <MathTex key={index} tex={part} />
        : <span key={index}>{part}</span>)}
    </span>
  );
}
