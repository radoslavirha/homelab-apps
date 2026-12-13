import { isValidElement } from 'react';
import type { ComponentProps } from 'react';
import { MermaidDiagram } from './MermaidDiagram.js';

/** A code block of the preview: a `mermaid` fence becomes its diagram, any other stays as written. */
export const MarkdownPre = ({ children }: ComponentProps<'pre'>) => {
    if (isValidElement<ComponentProps<'code'>>(children) && children.props.className === 'language-mermaid') {
        return <MermaidDiagram source={String(children.props.children).replace(/\n$/, '')} />;
    }
    return <pre>{children}</pre>;
};
