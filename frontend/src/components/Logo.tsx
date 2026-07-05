import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark';
  showText?: boolean;
}

const sizeMap = {
  sm: { icon: 'h-7 w-7', text: 'text-base' },
  md: { icon: 'h-9 w-9', text: 'text-lg' },
  lg: { icon: 'h-11 w-11', text: 'text-xl' },
};

export function Logo({ size = 'md', variant = 'dark', showText = true }: LogoProps) {
  const s = sizeMap[size];
  const textColor = variant === 'light' ? 'text-white' : 'text-[var(--text)]';
  const subColor = variant === 'light' ? 'text-primary-200' : 'text-[var(--text-muted)]';

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          'flex items-center justify-center rounded-xl bg-primary-600',
          s.icon,
        )}
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
          <circle cx="12" cy="9" r="4" stroke="white" strokeWidth="1.5" />
          <path
            d="M6 20c0-3.3 2.7-6 6-6s6 2.7 6 6"
            stroke="white"
            strokeWidth="1.5"
          />
          <circle cx="17" cy="7" r="2.5" fill="#A78BFA" />
        </svg>
      </div>
      {showText && (
        <div>
          <p className={cn('font-bold leading-tight', s.text, textColor)}>
            GemelaAI
          </p>
          <p className={cn('text-xs leading-tight', subColor)}>Gemelas Digitales</p>
        </div>
      )}
    </div>
  );
}
