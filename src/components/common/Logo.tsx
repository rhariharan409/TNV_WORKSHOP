import React from 'react';
import {
  LOGO_FULL,
  LOGO_MARK,
  LOGO_MARK_ON_DARK,
  SITE_NAME,
} from '../../config/brand';
import { cn } from '../../lib/utils';

export type LogoVariant = 'mark' | 'full';
export type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_PX_MAP: Record<LogoSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 64,
  xl: 120,
};

const SIZE_CLASS_MAP: Record<LogoSize, string> = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-16 h-16',
  xl: 'w-[120px] h-[120px]',
};

export interface LogoProps {
  variant?: LogoVariant;
  size?: LogoSize;
  onDark?: boolean;
  alt?: string;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  variant = 'mark',
  size = 'md',
  onDark = false,
  alt,
  className,
}) => {
  const px = SIZE_PX_MAP[size] ?? SIZE_PX_MAP.md;
  const resolvedAlt = alt || SITE_NAME;
  const src =
    variant === 'full'
      ? LOGO_FULL
      : onDark
      ? LOGO_MARK_ON_DARK
      : LOGO_MARK;

  return (
    <span
      className={cn(
        'inline-flex flex-none shrink-0 items-center justify-center aspect-square rounded-full overflow-hidden bg-transparent select-none',
        SIZE_CLASS_MAP[size],
        className
      )}
      style={{ width: px, height: px }}
    >
      <img
        src={src}
        width={px}
        height={px}
        alt={resolvedAlt}
        className="w-full h-full object-cover rounded-full block"
        decoding="async"
      />
    </span>
  );
};
