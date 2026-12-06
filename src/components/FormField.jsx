export default function FormField({ label, value, onChange, type = 'text', textarea = false, rows = 3, min, max, step, options = {}, onPicker }) {
  return (
    <label className="field"><span>{label}</span>
      {textarea
        ? <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={rows} />
        : <input
            type={type}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={options.placeholder}
            min={min ?? options.min}
            max={max ?? options.max}
            step={type === 'time' ? 900 : (step ?? options.step)}
            onClick={(event) => {
              if (type !== 'date' && type !== 'time') return
              try { (onPicker ? onPicker(event) : event.currentTarget.showPicker?.()) } catch { /* browser fallback */ }
            }}
          />}
    </label>
  )
}
