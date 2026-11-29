import { useEffect } from 'react'

/** Fija el título de la pestaña para rutas que no usan `useSeo`. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title
  }, [title])
}
