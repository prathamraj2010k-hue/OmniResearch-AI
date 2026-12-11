'use client';

import { Bot, CheckCircle2, CircleDashed, Loader2, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import type { AgentState } from '@/types/research';

export function AgentCard({ agent, index }: { agent: AgentState; index: number }) {
  const icon = {
    pending: <CircleDashed className="h-5 w-5 text-zinc-600" />,
    working: <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />,
    completed: <CheckCircle2 className="h-5 w-5 text-cyan-400" />,
    failed: <XCircle className="h-5 w-5 text-red-400" />,
  }[agent.status];

  const borderColor = {
    pending: 'border-white/10',
    working: 'border-cyan-500/50 shadow-[0_0_24px_-6px_rgba(34,211,238,0.45)]',
    completed: 'border-cyan-500/25',
    failed: 'border-red-500/40',
  }[agent.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03 }}
      className={`glass-card-solid rounded-lg border p-3.5 transition-colors ${borderColor}`}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-cyan-500/10">
          <Bot className="h-4.5 w-4.5 text-cyan-400" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-zinc-100">{agent.label}</p>
            {icon}
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">{agent.detail}</p>
        </div>
      </div>
    </motion.div>
  );
}
