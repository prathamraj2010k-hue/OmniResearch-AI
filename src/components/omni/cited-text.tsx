'use client';

// ============================================
// CitedText - renders text with inline [s1] citations as
// clickable chips that open the referenced source.
// The citation system connects report claims to actual retrieved sources.
// ============================================

import { ExternalLink } from 'lucide-react';
import type { Source } from '@/types/research';

interface CitedTextProps {
  text: string;
  sources: Source[];
  className?: string;
}

/**
 * Splits text on citation tokens like [s1], [s12] and renders each token as a
 * small clickable badge linking to the real source URL (or jumping to the
 * bibliography entry when the id is unknown).
 */
export function CitedText({ text, sources, className }: CitedTextProps) {
  const byId = new Map(sources.map((s) => [s.id, s]));
  const parts = text.split(/(\[s\d+\])/gi);

  return (
    <span className={className}>
      {parts.map((part, i) => {
        const m = part.match(/^\[s(\d+)\]$/i);
        if (!m) return <span key={i}>{part}</span>;
        const id = `s${m[1]}`;
        const src = byId.get(id);
        if (!src) return <span key={i}>{part}</span>;
        return (
          <a
            key={i}
            href={src.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`${src.title} (${src.domain})`}
            className="mx-0.5 inline-flex items-center gap-0.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-1.5 py-px align-middle font-mono text-[10px] font-semibold text-cyan-300 transition-colors hover:border-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-200"
          >
            {id}
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        );
      })}
    </span>
  );
}
