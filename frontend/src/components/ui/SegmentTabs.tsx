interface SegmentTab {
  id: string;
  label: string;
}

interface SegmentTabsProps {
  tabs: SegmentTab[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function SegmentTabs({ tabs, activeId, onChange, className = '' }: SegmentTabsProps) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`rounded-xl px-3 py-1.5 text-sm font-medium transition-colors ${
            activeId === tab.id
              ? 'bg-primary-500/15 text-primary-600 dark:text-primary-300'
              : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
