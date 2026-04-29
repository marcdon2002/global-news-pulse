/**
 * GlobeLegend — top-right floating chip showing the four marker states.
 * Color swatches use CSS variables directly so they flip with theme.
 *
 * Note: this component uses `absolute` positioning. The parent globe wrapper
 * in app-shell.tsx has `relative` applied so this stays inside the globe card.
 * If the parent (news-globe.tsx) changes its wrapper, ensure it has `relative`.
 */
export function GlobeLegend() {
  const states = [
    { label: 'idle',     varName: '--marker' },
    { label: 'hover',    varName: '--marker-hover' },
    { label: 'selected', varName: '--marker-selected' },
    { label: 'loading',  varName: '--marker-loading' },
  ] as const

  return (
    <div
      className="absolute top-3 right-3 z-10 flex flex-col gap-1 rounded-md border border-border-strong bg-bg-elevated/85 backdrop-blur px-2.5 py-1.5"
      aria-label="Globe marker legend"
    >
      {states.map(({ label, varName }) => (
        <div key={label} className="flex items-center gap-1.5 text-[10.5px] font-mono uppercase tracking-[0.08em] text-fg-subtle">
          <span
            className="inline-block size-1.5 rounded-full flex-shrink-0"
            style={{ background: `var(${varName})` }}
            aria-hidden="true"
          />
          {label}
        </div>
      ))}
    </div>
  )
}
