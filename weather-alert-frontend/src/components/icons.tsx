import { RuleType } from '@/lib/types';

type IconProps = { size?: number; className?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export function SunIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

export function CloudIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M17.5 19a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 6.5 19h11z" />
    </svg>
  );
}

export function RainIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M17.5 15a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 6.5 15h11z" />
      <path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5" />
    </svg>
  );
}

export function StormIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M17.5 14a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 6.5 14" />
      <path d="M12 12l-2 4h3l-2 4" />
    </svg>
  );
}

export function WindIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M3 8h10a2.5 2.5 0 1 0-2.5-2.5M3 12h15a2.5 2.5 0 1 1-2.5 2.5M3 16h9a2 2 0 1 1-2 2" />
    </svg>
  );
}

export function SnowIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M12 2v20M4 6l16 12M20 6L4 18" />
      <path d="M9 4l3 2 3-2M9 20l3-2 3 2M4.5 9.5L6 12l-1.5 2.5M19.5 9.5L18 12l1.5 2.5" />
    </svg>
  );
}

export function ThermometerHotIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0z" />
      <circle cx="12" cy="17" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ThermometerColdIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0z" />
      <path d="M12 9v6" />
    </svg>
  );
}

export function DropletIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M12 3s5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 5-9 5-9z" />
    </svg>
  );
}

export function BellIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function SearchIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={2} className={className} aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4-4" />
    </svg>
  );
}

export function BoltIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M13 2L4.5 13.5H11l-1 8.5L18.5 10.5H12l1-8.5z" />
    </svg>
  );
}

export function PinIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className} aria-hidden>
      <path d="M12 21s7-6.5 7-11a7 7 0 1 0-14 0c0 4.5 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

/** Map a normalized condition string to an icon. */
export function ConditionIcon({
  condition,
  size = 22,
  className,
}: { condition: string } & IconProps) {
  const c = condition.toLowerCase();
  if (c.includes('storm') || c.includes('thunder'))
    return <StormIcon size={size} className={className} />;
  if (c.includes('frost') || c.includes('snow'))
    return <SnowIcon size={size} className={className} />;
  if (c.includes('rain') || c.includes('drizzle') || c.includes('shower'))
    return <RainIcon size={size} className={className} />;
  if (c.includes('wind')) return <WindIcon size={size} className={className} />;
  if (c.includes('cloud') || c.includes('overcast'))
    return <CloudIcon size={size} className={className} />;
  return <SunIcon size={size} className={className} />;
}

/** Map a rule type to an icon. */
export function RuleIcon({
  type,
  size = 16,
  className,
}: { type: RuleType } & IconProps) {
  switch (type) {
    case 'RAIN':
      return <RainIcon size={size} className={className} />;
    case 'TEMP_ABOVE':
      return <ThermometerHotIcon size={size} className={className} />;
    case 'TEMP_BELOW':
      return <ThermometerColdIcon size={size} className={className} />;
    case 'WIND_ABOVE':
      return <WindIcon size={size} className={className} />;
    case 'FROST':
      return <SnowIcon size={size} className={className} />;
  }
}
