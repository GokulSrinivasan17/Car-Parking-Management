import React from 'react';

/**
 * Validates URLs to prevent javascript:, data:, or vbscript: XSS injection.
 * Allows http(s):// and app-relative paths starting with '/'.
 */
const isSafeUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Renders inline markdown tokens safely as React elements (no dangerouslySetInnerHTML).
 * Supports inline code, bold, italic, and safe links.
 */
const renderInline = (text, keyPrefix) => {
  if (!text) return null;

  const tokens = [];
  // Match `code`, **bold**, *italic*, or [label](url)
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code key={key} className="parksmart-ai-inline-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(<em key={key}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeUrl(linkMatch[2])) {
        const href = linkMatch[2].trim();
        const isExternal = href.startsWith('http');
        tokens.push(
          <a
            key={key}
            href={href}
            className="parksmart-ai-link"
            {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        tokens.push(linkMatch ? linkMatch[1] : token);
      }
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
};

/**
 * SafeMarkdown
 * Lightweight, zero-dependency, XSS-safe Markdown renderer for ParkSmart AI responses.
 * Supports headings, paragraphs, unordered/ordered lists, links, inline code, and code blocks.
 */
const SafeMarkdown = ({ content }) => {
  if (!content || typeof content !== 'string') return null;

  const normalized = content.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const elements = [];

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block ```
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing ```
      elements.push(
        <pre key={`code-${blockKey++}`} className="parksmart-ai-code-block" data-lang={lang || undefined}>
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const HeadingTag = level === 1 ? 'h3' : level === 2 ? 'h4' : 'h5';
      elements.push(
        <HeadingTag key={`h-${blockKey++}`} className={`parksmart-ai-heading parksmart-ai-h${level}`}>
          {renderInline(headingMatch[2], `h-${blockKey}`)}
        </HeadingTag>
      );
      i += 1;
      continue;
    }

    // Unordered list (- or *)
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i += 1;
      }
      const listKey = `ul-${blockKey++}`;
      elements.push(
        <ul key={listKey} className="parksmart-ai-list parksmart-ai-ul">
          {items.map((item, idx) => (
            <li key={`${listKey}-${idx}`}>{renderInline(item, `${listKey}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. 2. ...)
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i += 1;
      }
      const listKey = `ol-${blockKey++}`;
      elements.push(
        <ol key={listKey} className="parksmart-ai-list parksmart-ai-ol">
          {items.map((item, idx) => (
            <li key={`${listKey}-${idx}`}>{renderInline(item, `${listKey}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive non-empty, non-block lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }

    const paraKey = `p-${blockKey++}`;
    elements.push(
      <p key={paraKey} className="parksmart-ai-paragraph">
        {renderInline(paraLines.join(' '), paraKey)}
      </p>
    );
  }

  return <div className="parksmart-ai-markdown">{elements}</div>;
};

export default SafeMarkdown;
