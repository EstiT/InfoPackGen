export default function LivePreview({ data, dateLabel }) {
  return (
    <aside className="preview-panel">
      <div className="preview-label"><span>LIVE PREVIEW</span><strong>A4</strong></div>
      <article className="pack-preview">
        <div className="pack-header"><div>{data.logo ? <img src={data.logo} alt="" /> : <div className="empty-logo">LOGO</div>}</div></div>
        <div className="pack-title"><span>{data.disciplines.join(' / ')}</span><h2>{data.eventName || 'Your event name'}</h2><p>{dateLabel}</p></div>
        <div className="pack-cards"><div><small>VENUE</small><strong>{data.venue || 'Venue TBC'}</strong></div><div><small>ENTRY</small><strong>{data.entryFee ? `$${data.entryFee}` : 'TBC'}</strong></div></div>
        <div className="pack-section"><small>FORMAT</small><strong>{Array.isArray(data.format) ? data.format.join(' · ') : data.format}</strong><p>{data.venueDetails}</p></div>
        <div className="pack-section"><small>CATEGORIES</small>{data.categories.slice(0, 6).map((cat, index) => <div className="preview-category" key={index}><span>{cat.name}</span><b>{cat.format || 'Competition format'}</b></div>)}</div>
        {data.sponsors.length > 0 && <div className="sponsor-preview-grid">{data.sponsors.map((src, index) => <img key={index} src={src} alt={`Sponsor ${index + 1}`} />)}</div>}
      </article>
    </aside>
  )
}
