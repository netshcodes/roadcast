import { cn } from '@/lib/utils'

interface BrandMarkProps {
  readonly className?: string
  readonly onClick?: () => void
}

/** The green route mark, shared with the favicon so the brand stays in one place. */
export function BrandMark({ className, onClick }: BrandMarkProps) {
  const image = (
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
  if (!onClick) return image
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Go to RoadCast home"
      className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
    >
      {image}
    </button>
  )
}
