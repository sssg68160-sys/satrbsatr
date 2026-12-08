import { useState, type ReactNode } from 'react'
export function Accordion({ title, children, defaultOpen = false }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return <div className="border-b border-zinc-200">
    <button className="flex w-full items-center justify-between py-3 text-sm font-medium text-zinc-900" aria-expanded={open} onClick={() => setOpen(!open)}>{title}<span className={`transition-transform duration-300 ${open ? 'rotate-45' : ''}`}>+</span></button>
    <div className={`grid transition-all duration-300 ${open ? 'grid-rows-[1fr] pb-3 opacity-100' : 'grid-rows-[0fr] opacity-0'}`}><div className="overflow-hidden">{children}</div></div>
  </div>
}
