import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  accent?: 'lavender' | 'pink' | 'mint' | 'peach';
  action?: ReactNode;
}

const accentDotColors = {
  lavender: 'text-[#C8B6FF]',
  pink: 'text-[#F4B8D0]',
  mint: 'text-[#B8E6D0]',
  peach: 'text-[#FFD6B0]',
};

export function PageHeader({ title, subtitle, accent = 'lavender', action }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-[#21212A]">
      <div className="space-y-1.5 min-w-0">
        <p className={`text-xs font-medium tracking-wide ${accentDotColors[accent]}`}>STUDYVERSE AI</p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F3FA]">{title}</h1>
        <p className="text-sm sm:text-[15px] text-[#A6A3B0] max-w-2xl leading-relaxed">{subtitle}</p>
      </div>
      {action && <div className="shrink-0 flex items-center gap-2.5">{action}</div>}
    </div>
  );
}
