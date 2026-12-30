import type { ReactNode } from 'react';
import { parseMarkdownBlocks } from '../utils/blogLogic';

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = regex.exec(text);

  while (match !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-bold text-[#1A1A1A]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={match.index} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={match.index}>{token.slice(1, -1)}</code>);
    }
    lastIndex = match.index + token.length;
    match = regex.exec(text);
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

interface RichContentProps {
  content: string;
}

export function RichContent({ content }: RichContentProps) {
  if (/<(strong|em|h1|h2|blockquote|ul|ol|p|code)\b/i.test(content)) {
    const safe = content
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+=("[^"]*"|'[^']*')/gi, '')
      .replace(/javascript:/gi, '');
    return <div className="folio-prose" dangerouslySetInnerHTML={{ __html: safe }} />;
  }
  const blocks = parseMarkdownBlocks(content);

  if (blocks.length === 0) {
    return <p className="text-sm text-[#6B6B6B]">No article content yet.</p>;
  }

  return (
    <div className="folio-prose">
      {blocks.map((block, index) => {
        if (block.type === 'h1') {
          return <h1 key={index}>{renderInline(block.lines[0])}</h1>;
        }
        if (block.type === 'h2') {
          return <h2 key={index}>{renderInline(block.lines[0])}</h2>;
        }
        if (block.type === 'blockquote') {
          return <blockquote key={index}>{renderInline(block.lines[0])}</blockquote>;
        }
        if (block.type === 'ul') {
          return (
            <ul key={index}>
              {block.lines.map((item, idx) => (
                <li key={idx}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={index}>
              {block.lines.map((item, idx) => (
                <li key={idx}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }
        return <p key={index}>{renderInline(block.lines[0])}</p>;
      })}
    </div>
  );
}
