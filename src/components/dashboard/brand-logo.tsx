import { cn } from '@/lib/utils'

export interface BrandLogoProps {
  /** Pixel size of the square logo. Defaults to 32. */
  size?: number
  className?: string
  'aria-hidden'?: boolean
}

/**
 * BrandLogo — Global News Pulse mark.
 *
 * Renders the project's bitmap logo (gold globe + pulse waveform on a deep
 * navy disc). Served from /logo.png so it's processed by Vite's static
 * asset pipeline and cached by the browser.
 */
export function BrandLogo({
  size = 32,
  className,
  'aria-hidden': ariaHidden = true,
}: BrandLogoProps) {
  return (
    <img
      src="/logo.png"
      width={size}
      height={size}
      alt={ariaHidden ? '' : 'Global News Pulse'}
      aria-hidden={ariaHidden}
      draggable={false}
      className={cn('block select-none', className)}
      style={{ width: size, height: size }}
    />
  )
}
