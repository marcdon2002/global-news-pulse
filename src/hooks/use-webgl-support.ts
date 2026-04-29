import { useState } from 'react'

/**
 * Detects WebGL2 / WebGL support synchronously at first render.
 * Uses lazy useState initializer so it is SSR-safe (only runs in browser).
 *
 * Returns true if WebGL (or WebGL2) is available, false otherwise.
 * Globe components should render <RegionFallbackGrid /> when this is false.
 */
export function useWebGLSupport(): boolean {
  const [supported] = useState<boolean>(() => {
    try {
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
      return !!gl
    } catch {
      return false
    }
  })

  return supported
}
