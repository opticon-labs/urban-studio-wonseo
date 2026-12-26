export function Select<T extends string>({ label, value, options, onChange }: {
  label?: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      {label && <span className="text-slate-600 text-xs">{label}</span>}
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
