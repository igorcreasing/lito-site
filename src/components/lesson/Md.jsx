import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

const components = {
  table: ({ node, ...p }) => <div className="overflow-x-auto my-4 rounded-xl border border-border"><table {...p} /></div>,
};

// Renderiza Markdown + LaTeX. `inline` evita o <p> envolvente (alternativas, perguntas).
export default function Md({ children, inline = false }) {
  const comps = inline ? { ...components, p: ({ node, ...p }) => <span {...p} /> } : components;
  return (
    <div className={inline ? 'lesson-prose lesson-inline' : 'lesson-prose'}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[[rehypeKatex, { throwOnError: false, output: 'htmlAndMathml' }]]} components={comps}>
        {children}
      </ReactMarkdown>
    </div>
  );
}