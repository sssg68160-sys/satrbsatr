import type { ButtonHTMLAttributes } from 'react'
type Variant = 'default' | 'secondary' | 'outline' | 'ghost'
const styles: Record<Variant, string> = {
  default: 'bg-teal-700 text-white hover:bg-teal-800 shadow-sm',
  secondary: 'bg-zinc-100 text-zinc-900 hover:bg-zinc-200',
  outline: 'border border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50',
  ghost: 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
}
export function Button({ variant = 'default', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 active:scale-[.98] disabled:opacity-50 ${styles[variant]} ${className}`} {...props} />
}
