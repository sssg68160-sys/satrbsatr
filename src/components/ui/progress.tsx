export function Progress({ value, className = '' }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value))
  return <div className={`h-2 w-full overflow-hidden rounded-full bg-zinc-100 ${className}`} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-zinc-900 transition-all duration-500" style={{ width: `${v}%` }} /></div>
}
