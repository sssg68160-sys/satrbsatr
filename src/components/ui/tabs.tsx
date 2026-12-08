export function Tabs<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return <div className="inline-flex rounded-lg bg-zinc-100 p-1" role="tablist">{options.map(o => (
    <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${value === o.value ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}>{o.label}</button>))}</div>
}
