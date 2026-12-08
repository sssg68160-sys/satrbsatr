import { useEffect, useRef, type ReactNode, type MouseEvent } from 'react'

/**
 * Landing-only parallax scene: three large, purposefully placed translucent
 * shapes that drift a few pixels against the pointer. Disabled entirely for
 * prefers-reduced-motion and touch pointers; shapes shrink on small screens
 * via CSS. Replaces the busier HeroScene on the landing page.
 */
export function ParallaxScene() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (window.matchMedia('(pointer: coarse)').matches) return
    const parent = el.parentElement
    if (!parent) return
    let raf = 0
    const onMove = (e: MouseEvent | globalThis.MouseEvent) => {
      const r = parent.getBoundingClientRect()
      const px = ((e as globalThis.MouseEvent).clientX - r.left) / r.width - 0.5
      const py = ((e as globalThis.MouseEvent).clientY - r.top) / r.height - 0.5
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--px', `${(px * 2).toFixed(3)}`)
        el.style.setProperty('--py', `${(py * 2).toFixed(3)}`)
      })
    }
    parent.addEventListener('mousemove', onMove)
    return () => { parent.removeEventListener('mousemove', onMove); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={ref} className="pscene" aria-hidden="true">
      <div className="pshape pshape-ring" />
      <div className="pshape pshape-orb" />
      <div className="pshape pshape-diamond" />
    </div>
  )
}

/** Editorial section heading: small teal eyebrow, large Arabic title, optional lead. */
export function SectionHead({ eyebrow, title, lead, align = 'start' }: {
  eyebrow: string; title: string; lead?: string; align?: 'start' | 'center'
}) {
  return (
    <div className={align === 'center' ? 'text-center' : ''}>
      <p className="eyebrow" dir="ltr">{eyebrow}</p>
      <h2 className="display-ar mt-3 text-3xl sm:text-4xl">{title}</h2>
      {lead && <p className={`mt-4 leading-8 text-zinc-500 ${align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-2xl'}`}>{lead}</p>}
    </div>
  )
}

/** Thin labelled divider used between editorial blocks. */
export function Rule({ children }: { children?: ReactNode }) {
  return (
    <div className="flex items-center gap-4" aria-hidden={children ? undefined : 'true'}>
      <span className="h-px flex-1 bg-zinc-200" />
      {children}
      <span className="h-px flex-1 bg-zinc-200" />
    </div>
  )
}
