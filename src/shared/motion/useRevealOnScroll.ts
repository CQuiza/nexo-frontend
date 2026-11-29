import { useLayoutEffect, type RefObject } from 'react'

/**
 * Reveal on scroll sin dependencias de animación.
 *
 * El contenido permanece visible si no hay JS, si el usuario prefiere menos
 * movimiento o si el navegador no soporta IntersectionObserver. En ese caso
 * el hook no toca los estilos.
 */
export function useRevealOnScroll(root: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const node = root.current
    if (!node) return undefined
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined
    }
    if (!('IntersectionObserver' in window)) return undefined

    const elements = Array.from(node.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (elements.length === 0) return undefined

    const cleanups: Array<() => void> = []

    for (const element of elements) {
      const delay = Number(element.dataset.delay ?? 0)
      element.style.opacity = '0'
      element.style.transform = 'translateY(22px)'
      element.style.transition = 'none'
      element.style.willChange = 'opacity, transform'

      const frame = window.requestAnimationFrame(() => {
        element.style.transition = `opacity 700ms cubic-bezier(0.22, 0.61, 0.36, 1) ${delay}ms, transform 700ms cubic-bezier(0.22, 0.61, 0.36, 1) ${delay}ms`
      })

      cleanups.push(() => {
        window.cancelAnimationFrame(frame)
        element.style.opacity = ''
        element.style.transform = ''
        element.style.transition = ''
        element.style.willChange = ''
      })
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const element = entry.target as HTMLElement
          element.style.opacity = '1'
          element.style.transform = 'none'
          observer.unobserve(element)
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.1 },
    )

    for (const element of elements) observer.observe(element)

    return () => {
      observer.disconnect()
      for (const cleanup of cleanups) cleanup()
    }
  }, [root])
}
