import { MathTex } from './MathTex';

/**
 * Render plain text that may contain display math ($$...$$) or inline math ($...$).
 * Never interprets raw HTML.
 */
export function RichText({ text, className }: { text: string; className?: string }) {
  const tokens = text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/g);
  return (
    <span className={className}>
      {tokens.map((part, index) => {
        if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
          return <MathTex key={index} tex={part.slice(2, -2).trim()} display />;
        }
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          return <MathTex key={index} tex={part.slice(1, -1)} />;
        }
        return <span key={index}>{part}</span>;
      })}
    </span>
  );
}
