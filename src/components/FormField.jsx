export default function FormField({ label, value, onChange, type = 'text', textarea = false, rows = 3, options = {}, onPicker }) {
  return (
    <label className="field"><span>{label}</span>
      {textarea
        ? <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={rows} />
        : <input
            type={type}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={options.placeholder}
            min={options.min}
            max={options.max}
            step={options.step}
            onClick={type === 'date' || type === 'time' ? onPicker : undefined}
          />}
    </label>
  )
}
