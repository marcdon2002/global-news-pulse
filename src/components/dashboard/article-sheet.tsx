import { ExternalLink, Newspaper } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { formatSeenDate } from '@/lib/utils'
import type { GdeltArticle } from '@/lib/types'

export interface ArticleSheetProps {
  article: GdeltArticle | null
  open: boolean
  onOpenChange: (o: boolean) => void
}

/** A small 2-col field row: mono label + value.
 *  `min-w-0` on the wrapper lets the grid cell shrink below its content size
 *  (CSS grid items default to `min-width: auto`, otherwise long values like
 *  full domains spill into the adjacent column). `break-all` wraps long
 *  unbroken strings — domains have no natural break points. */
function FieldRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[10.5px] font-semibold font-mono uppercase tracking-[0.08em] text-fg-subtle">
        {label}
      </span>
      <span
        className="text-sm font-mono text-fg break-all"
        title={value || undefined}
      >
        {value || '—'}
      </span>
    </div>
  )
}

export function ArticleSheet({ article, open, onOpenChange }: ArticleSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={(o) => onOpenChange(o)}
    >
      <SheetContent side="right" className="sm:max-w-[420px] flex flex-col gap-0 p-0 overflow-y-auto">
        {/* Accessible title (visible in header) */}
        <SheetHeader className="p-4 pb-3 border-b border-border">
          <SheetTitle className="text-base font-semibold text-fg leading-snug">
            Article detail
          </SheetTitle>
          <SheetDescription className="sr-only">
            Detailed view of a selected GDELT news article
          </SheetDescription>
        </SheetHeader>

        {article ? (
          <div className="flex flex-col gap-4 p-4 overflow-y-auto flex-1">
            {/* Hero image */}
            {article.socialimage ? (
              <img
                src={article.socialimage}
                alt=""
                loading="lazy"
                className="w-full aspect-video object-cover rounded-md border border-border bg-muted"
                onError={(e) => {
                  // Hide broken image
                  ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                }}
              />
            ) : (
              <div className="w-full aspect-video rounded-md border border-border bg-muted flex items-center justify-center">
                <Newspaper className="size-10 text-fg-subtle" aria-hidden="true" />
              </div>
            )}

            {/* Title */}
            <h2 className="text-[18px] font-semibold text-fg leading-snug">
              {article.title}
            </h2>

            {/* Field grid — 2 columns */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-md border border-border bg-muted/40 p-3">
              <FieldRow label="Domain" value={article.domain} />
              <FieldRow
                label="Source country"
                value={article.sourcecountry?.toUpperCase() ?? '—'}
              />
              <FieldRow
                label="Language"
                value={article.language?.toUpperCase() ?? '—'}
              />
              <FieldRow label="Seen date" value={formatSeenDate(article.seendate)} />
            </div>

            {/* Open article CTA */}
            <Button
              variant="default"
              className="w-full mt-auto"
              onClick={() =>
                window.open(article.url, '_blank', 'noopener,noreferrer')
              }
              aria-label="Open article in a new tab"
            >
              <ExternalLink data-icon="inline-start" className="size-4" />
              Open article
            </Button>
          </div>
        ) : (
          /* Fallback if sheet opened without article (shouldn't happen) */
          <div className="flex flex-1 items-center justify-center text-sm text-fg-muted p-8">
            No article selected
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
