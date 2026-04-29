import { useEffect, useState } from 'react'
import { RefreshCw, Globe, ExternalLink, Palette } from 'lucide-react'
import { toast } from 'sonner'
import {
  CommandDialog,
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command'
import { NEWS_REGIONS } from '@/lib/regions'
import type { NewsRegion } from '@/lib/types'

export interface CommandPaletteProps {
  open: boolean
  onOpenChange: (o: boolean) => void
  onSetTopic: (t: string) => void
  onSelectRegion: (r: NewsRegion | null) => void
  onRefresh: () => void
  onToggleTheme: () => void
}

export function CommandPalette({
  open,
  onOpenChange,
  onSetTopic,
  onSelectRegion,
  onRefresh,
  onToggleTheme,
}: CommandPaletteProps) {
  const [inputValue, setInputValue] = useState('')

  // ⌘K / Ctrl+K global toggle
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [open, onOpenChange])

  const handleSetTopic = () => {
    const trimmed = inputValue.trim()
    if (trimmed) {
      onSetTopic(trimmed)
      toast.success(`Searching: "${trimmed}"`)
      onOpenChange(false)
      setInputValue('')
    }
  }

  const handleSelectRegion = (region: NewsRegion | null) => {
    onSelectRegion(region)
    const name = region ? region.name : 'World (Global)'
    toast.success(`Region: ${name}`)
    onOpenChange(false)
  }

  const handleRefresh = () => {
    onRefresh()
    toast.success('Refreshing data…')
    onOpenChange(false)
  }

  const handleToggleTheme = () => {
    onToggleTheme()
    onOpenChange(false)
  }

  const handleOpenGdelt = () => {
    window.open('https://www.gdeltproject.org/', '_blank', 'noopener,noreferrer')
    onOpenChange(false)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command Palette"
      description="Search topics, select regions, and run actions"
    >
      <Command shouldFilter={false}>
        <CommandInput
          placeholder="Search topics, regions, actions…"
          value={inputValue}
          onValueChange={setInputValue}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && inputValue.trim()) {
              e.preventDefault()
              handleSetTopic()
            }
          }}
        />
        <CommandList>
          <CommandEmpty>
            {inputValue.trim()
              ? `Press Enter to search "${inputValue.trim()}"`
              : 'No results found.'}
          </CommandEmpty>

          {/* Topics group */}
          {inputValue.trim() && (
            <>
              <CommandGroup heading="Topics">
                <CommandItem
                  onSelect={handleSetTopic}
                  className="gap-2"
                >
                  <span className="text-fg-subtle">⌕</span>
                  <span>
                    Use this topic:{' '}
                    <span className="font-semibold text-fg">
                      &ldquo;{inputValue.trim()}&rdquo;
                    </span>
                  </span>
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
            </>
          )}

          {/* Regions group */}
          <CommandGroup heading="Regions">
            {NEWS_REGIONS.filter((r) => {
              if (!inputValue.trim()) return true
              return (
                r.name.toLowerCase().includes(inputValue.toLowerCase()) ||
                r.label.toLowerCase().includes(inputValue.toLowerCase())
              )
            }).map((region) => (
              <CommandItem
                key={region.id}
                onSelect={() =>
                  handleSelectRegion(region.id === 'world' ? null : region)
                }
                className="gap-2"
              >
                <Globe className="size-3.5 text-fg-subtle" aria-hidden="true" />
                <span>{region.name}</span>
                <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.14em]">
                  {region.label}
                </CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          {/* Actions group */}
          <CommandGroup heading="Actions">
            <CommandItem onSelect={handleRefresh} className="gap-2">
              <RefreshCw className="size-3.5 text-fg-subtle" aria-hidden="true" />
              <span>Refresh data</span>
            </CommandItem>
            <CommandItem onSelect={handleToggleTheme} className="gap-2">
              <Palette className="size-3.5 text-fg-subtle" aria-hidden="true" />
              <span>Toggle dark / light</span>
            </CommandItem>
            <CommandItem onSelect={handleOpenGdelt} className="gap-2">
              <ExternalLink className="size-3.5 text-fg-subtle" aria-hidden="true" />
              <span>Open GDELT source</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
