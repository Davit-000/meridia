import type { ReactNode } from 'react';

const LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s)]+)/g;

function renderInline(text: string, linkAllowed: (href: string) => boolean, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(LINK)) {
    const start = match.index ?? 0;
    if (start > last) {
      nodes.push(...renderMarks(text.slice(last, start), `${keyPrefix}-t${index}`));
    }
    const label = match[1] ?? match[3] ?? '';
    const href = match[2] ?? match[3] ?? '';
    if (href && linkAllowed(href)) {
      nodes.push(
        <a key={`${keyPrefix}-a${index}`} href={href} rel="noreferrer" target="_blank">
          {label}
        </a>,
      );
    } else {
      nodes.push(label || href);
    }
    last = start + match[0].length;
    index += 1;
  }
  if (last < text.length) {
    nodes.push(...renderMarks(text.slice(last), `${keyPrefix}-end`));
  }
  return nodes;
}

function renderMarks(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.filter(Boolean).map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={`${keyPrefix}-c${index}`}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${keyPrefix}-b${index}`}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

export function AnswerText({
  text,
  linkAllowed,
}: {
  text: string;
  linkAllowed: (href: string) => boolean;
}) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="answer-text">
      {blocks.map((block, blockIndex) => {
        const lines = block.split('\n');
        const list = lines.every((line) => line.trim().startsWith('- '));
        if (list) {
          return (
            <ul key={blockIndex}>
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}>{renderInline(line.trim().slice(2), linkAllowed, `${blockIndex}-${lineIndex}`)}</li>
              ))}
            </ul>
          );
        }
        return <p key={blockIndex}>{renderInline(block, linkAllowed, String(blockIndex))}</p>;
      })}
    </div>
  );
}
