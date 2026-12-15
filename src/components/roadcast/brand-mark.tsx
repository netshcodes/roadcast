import { cn } from '@/lib/utils'

interface BrandMarkProps {
  readonly className?: string
}

/** The green route mark, shared with the favicon so the brand stays in one place. */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <img
      src="/favicon.svg"
      alt=""
      aria-hidden="true"
      width={64}
      height={64}
      decoding="async"
      className={cn('shrink-0', className)}
    />
  )
}
