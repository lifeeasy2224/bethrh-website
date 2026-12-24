import { Fragment, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { parseBlocks, parseInline, type Inline } from '../lib/chatMarkdown';

// Shows an AI Coach reply with its Markdown formatting (bold, lists,
// headings, line breaks) instead of raw "**" and "#" characters. Built from
// React elements only, never raw HTML. Text direction is inherited from the
// page, so Arabic stays right-to-left.

function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.type) {
      case 'text':
        return <Fragment key={i}>{n.text}</Fragment>;
      case 'strong':
        return <strong key={i} style={{ fontWeight: 700 }}>{renderInline(n.children)}</strong>;
      case 'em':
        return <em key={i}>{renderInline(n.children)}</em>;
      case 'code':
        return (
          <Box key={i} component="code" sx={{ fontFamily: 'monospace', fontSize: '0.85em', bgcolor: 'rgba(0,0,0,0.06)', px: 0.5, borderRadius: 0.5 }}>
            {n.text}
          </Box>
        );
      case 'link':
        return (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer nofollow" style={{ color: 'inherit', textDecoration: 'underline' }}>
            {renderInline(n.children)}
          </a>
        );
    }
  });
}

function renderLines(lines: string[]): ReactNode[] {
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {renderInline(parseInline(line))}
    </Fragment>
  ));
}

export default function ChatMarkdown({ content, color = 'text.primary' }: { content: string; color?: string }) {
  const blocks = parseBlocks(content);
  const text = { color, lineHeight: 1.7, overflowWrap: 'anywhere' as const };

  return (
    <Box sx={{ '& > *:first-of-type': { mt: 0 }, '& > *:last-child': { mb: 0 } }}>
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'heading':
            return (
              <Typography key={i} variant="body2" sx={{ ...text, fontWeight: 700, fontSize: b.level <= 2 ? '1rem' : '0.9375rem', mt: 1.5, mb: 0.5 }}>
                {renderInline(parseInline(b.text))}
              </Typography>
            );
          case 'paragraph':
            return (
              <Typography key={i} variant="body2" sx={{ ...text, my: 1 }}>
                {renderLines(b.lines)}
              </Typography>
            );
          case 'list':
            return (
              <Box key={i} component="ul" sx={{ listStyle: 'none', p: 0, my: 1 }}>
                {b.items.map((item, j) => (
                  <Box
                    key={j}
                    component="li"
                    sx={{ display: 'flex', gap: 1, alignItems: 'baseline', marginInlineStart: item.level * 2, mb: 0.5 }}
                  >
                    <Typography component="span" variant="body2" sx={{ ...text, flexShrink: 0, fontWeight: item.ordered ? 700 : 400, minWidth: item.ordered ? '1.4em' : '0.8em' }}>
                      {item.marker}
                    </Typography>
                    <Typography component="span" variant="body2" sx={{ ...text, flex: 1, minWidth: 0 }}>
                      {renderLines(item.lines)}
                    </Typography>
                  </Box>
                ))}
              </Box>
            );
          case 'quote':
            return (
              <Typography key={i} variant="body2" sx={{ ...text, my: 1, borderInlineStart: '3px solid', borderColor: 'divider', paddingInlineStart: 1.5, fontStyle: 'italic' }}>
                {renderLines(b.lines)}
              </Typography>
            );
          case 'code':
            return (
              <Box key={i} component="pre" dir="ltr" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', bgcolor: 'rgba(0,0,0,0.06)', p: 1, borderRadius: 1, overflowX: 'auto', whiteSpace: 'pre', my: 1 }}>
                {b.text}
              </Box>
            );
          case 'rule':
            return <Box key={i} component="hr" sx={{ border: 0, borderTop: '1px solid', borderColor: 'divider', my: 1.5 }} />;
        }
      })}
    </Box>
  );
}
