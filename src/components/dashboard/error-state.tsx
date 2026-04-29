import { Plug } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ErrorStateProps {
  title: string
  description: string
  onRetry?: () => void
}

export function ErrorState({ title, description, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 px-4 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10">
        <Plug className="size-6 text-destructive" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-fg">{title}</p>
        <p className="font-mono text-xs text-fg-muted max-w-[280px] leading-relaxed">{description}</p>
      </div>
      {onRetry && (
        <Button variant="default" size="sm" onClick={onRetry} className="mt-1">
          Retry now
        </Button>
      )}
    </div>
  )
}
