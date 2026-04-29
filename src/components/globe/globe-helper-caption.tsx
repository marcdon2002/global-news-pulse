/**
 * GlobeHelperCaption — bottom-left floating hint chip.
 * Shows "drag rotate · scroll zoom · click region" in mono text.
 */
export function GlobeHelperCaption() {
  return (
    <div
      className="absolute bottom-3 left-3 z-10 rounded-md border border-border-strong bg-bg-elevated/85 backdrop-blur px-2 py-1 text-[11px] font-mono text-fg-muted pointer-events-none"
      aria-hidden="true"
    >
      drag rotate · scroll zoom · click region
    </div>
  )
}
