export default function Sidebar({ scaLogo, steps, step, setStep }) {
  return (
    <aside className="sidebar">
      <div className="brand-mark"><img src={scaLogo} alt="Sport Climbing Australia" /></div>
      <nav>
        {steps.map((item, index) => (
          <button key={item.title} type="button" className={index === step ? 'step active' : 'step'} onClick={() => setStep(index)}>
            <span className="step-number">{item.eyebrow}</span><span>{item.title}</span>
          </button>
        ))}
      </nav>
      <div className="progress-wrap"><span>Progress</span><strong>{Math.round(((step + 1) / steps.length) * 100)}%</strong>
        <div><i style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
      </div>
    </aside>
  )
}
