import { cn } from './cn';

/** Props of {@link Logo}. */
export interface LogoProps {
  /** Extra classes. */
  className?: string;
}

/**
 * The Catarinotlón ladybug mark with speed lines, drawn for both themes.
 *
 * @remarks
 * The lines, the antennas, and the head take the current text color, so the
 * mark works on light, dark, and ink surfaces. The race bib uses it too.
 *
 * @param props - Optional classes.
 * @returns The decorative mark.
 */
export function Logo({ className }: LogoProps) {
  // Keep in step with `logoMarkShapes` in src/shared/domain/logo-mark.ts, which the
  // printed bib numbers draw; logo.test.tsx fails if the two drift apart.
  return (
    <svg
      viewBox="0 0 120 64"
      aria-hidden="true"
      data-slot="logo-mark"
      className={cn('h-8 w-auto', className)}
      fill="none"
      strokeLinecap="round"
    >
      <path data-part="speed" d="M6 20h24M10 44h20" stroke="currentColor" strokeWidth="4" />
      <path data-part="speed" d="M2 32h20" stroke="var(--primary)" strokeWidth="4" />
      <path
        data-part="antennas"
        d="M100 24l11-9M100 40l11 9"
        stroke="currentColor"
        strokeWidth="3"
      />
      <ellipse data-part="head" cx="96" cy="32" rx="9" ry="13" fill="currentColor" />
      <circle data-part="body" cx="68" cy="32" r="26" fill="var(--primary)" />
      <path data-part="wings" d="M42 32h52" stroke="var(--ink)" strokeWidth="3" />
      <circle data-part="spot" cx="58" cy="20" r="5" fill="var(--ink)" />
      <circle data-part="spot" cx="78" cy="20" r="5" fill="var(--ink)" />
      <circle data-part="spot" cx="58" cy="44" r="5" fill="var(--ink)" />
      <circle data-part="spot" cx="78" cy="44" r="5" fill="var(--ink)" />
    </svg>
  );
}
