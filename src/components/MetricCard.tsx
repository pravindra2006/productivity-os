import React from 'react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: string;
  color?: string;
  onClick?: () => void;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  color = 'emerald',
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900/80 p-5 shadow-sm transition-all duration-200 hover:border-neutral-700 hover:shadow-md ${
        onClick ? 'cursor-pointer hover:bg-neutral-800/50' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">{title}</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-white">{value}</span>
            {trend && (
              <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/50">
                {trend}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1 text-xs text-neutral-400">{subtitle}</p>}
        </div>
        <div className="rounded-lg p-2.5 bg-neutral-800 text-neutral-200 border border-neutral-700/60">
          {icon}
        </div>
      </div>
      <div className={`absolute bottom-0 left-0 right-0 h-0.5 bg-${color}-500 opacity-60`} />
    </div>
  );
};
