import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

const escape = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

// Text with $...$ maths. Rendered to an HTML string so React never fights KaTeX over the DOM.
export default function Tex({ text, as: Tag = 'span', ...props }) {
  const html = useMemo(
    () => text.split(/\$([^$]+)\$/).map((part, k) => (k % 2 ? katex.renderToString(part, { throwOnError: false }) : escape(part))).join(''),
    [text],
  );
  return <Tag {...props} dangerouslySetInnerHTML={{ __html: html }} />;
}
