import React, { useMemo } from 'react';
import AnsiToHtml from 'ansi-to-html';

const converter = new AnsiToHtml({
  fg: '#e2e8f0',
  bg: '#090d16',
  newline: true,
  escapeXML: true,
  colors: {
    0: '#0f172a',
    1: '#f87171', // red
    2: '#4ade80', // green
    3: '#facc15', // yellow
    4: '#60a5fa', // blue
    5: '#c084fc', // magenta
    6: '#38bdf8', // cyan
    7: '#f1f5f9', // white
  },
});

interface AnsiViewerProps {
  text: string;
  className?: string;
}

export const AnsiViewer: React.FC<AnsiViewerProps> = ({ text, className = '' }) => {
  const htmlContent = useMemo(() => {
    try {
      return converter.toHtml(text);
    } catch {
      return text;
    }
  }, [text]);

  return (
    <div
      className={`terminal-line ${className}`}
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
};
