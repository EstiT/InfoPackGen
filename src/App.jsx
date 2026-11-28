import { useMemo, useState } from 'react'
import { jsPDF } from 'jspdf'
import './App.css'
import scaLogo from './assets/sca-logo.png'

const steps = [
  { title: 'Event basics', eyebrow: '01' },
  { title: 'Venue & access', eyebrow: '02' },
  { title: 'Competition', eyebrow: '03' },
  { title: 'Categories', eyebrow: '04' },
  { title: 'Schedule', eyebrow: '05' },
  { title: 'Registration', eyebrow: '06' },
  { title: 'Branding', eyebrow: '07' },
]

const disciplineOptions = ['Lead', 'Boulder', 'Speed']
const formatOptions = [
  'Qualification + Finals',
  'Qualification + Semi-Finals + Finals',
  'Open / Invitational',
  'Round Robin',
]
const categoryOptions = [
  'Open A', 'Open B', 'Open C', 'Inclusive',
  'Open Male', 'Open Female',
  'Masters Male', 'Masters Female',
  'U20 Male', 'U20 Female',
  'U18 Male', 'U18 Female',
  'U16 Male', 'U16 Female',
  'U14 Male', 'U14 Female',
  'U12 Male', 'U12 Female',
]

const initialData = {
  eventName: 'Summit Send Fest', organiser: 'Northern Climbing League',
  startDate: '2027-05-15', endDate: '2027-05-16',
  venue: 'The Depot Manchester', address: 'Great Northern Warehouse, Manchester, M3 4FN',
  venueDetails: 'Full-height competition wall with 14m lead walls and dedicated warm-up zones.',
  parking: 'Paid parking available on site and at Great Northern car park.', transport: '5-minute walk from Deansgate train and tram station.',
  disciplines: ['Lead', 'Boulder'], format: ['Qualification + Finals'], rounds: ['Qualifiers', 'Finals'],
  categories: [
    { name: 'Open A', age: 'Open', places: 40 },
    { name: 'Open B', age: 'Open', places: 40 },
    { name: 'Open C', age: 'Open', places: 24 },
    { name: 'Inclusive', age: 'Open', places: 24 },
  ],
  schedule: [
    { time: '08:00', item: 'Venue opens & registration' },
    { time: '09:30', item: 'Qualification round begins' },
    { time: '12:30', item: 'Lunch and route reset' },
    { time: '14:30', item: 'Final round begins' },
  ],
  entryFee: '35', deadline: '2027-05-01', capacity: '128 athletes', registrationUrl: 'https://example.com/register',
  volunteerEnabled: true, volunteerUrl: 'https://example.com/volunteer', volunteerText: 'Join the event crew and help deliver an unforgettable competition.',
  contactName: 'Alex Morgan', contactEmail: 'entries@summitsendfest.com', contactPhone: '+44 161 555 0142',
  rules: 'Australian Sport Climbing competition rules apply. Athletes must check in 30 minutes before their round.',
  inclusions: 'Entry, competitor T-shirt, lunch, spectator access, and live results.',
  logo: '', sponsors: '', palette: ['#172027', '#f67052', '#f5f3ed'],
}

function App() {
  const [step, setStep] = useState(0)
  const [data, setData] = useState(initialData)

  const update = (field, value) => setData((current) => ({ ...current, [field]: value }))
  const updateCategory = (index, field, value) => setData((current) => ({
    ...current,
    categories: current.categories.map((item, i) => i === index ? { ...item, [field]: value } : item),
  }))
  const updateSchedule = (index, field, value) => setData((current) => ({
    ...current,
    schedule: current.schedule.map((item, i) => i === index ? { ...item, [field]: value } : item),
  }))

  const toggleCategory = (name) => setData((current) => {
    const exists = current.categories.find((cat) => cat.name === name)
    return {
      ...current,
      categories: exists
        ? current.categories.filter((cat) => cat.name !== name)
        : [...current.categories, { name, age: name.startsWith('U') ? name.slice(0, 3) : 'Open', places: 24 }],
    }
  })

  const toggleFormat = (format) => setData((current) => ({
    ...current,
    format: current.format.includes(format)
      ? current.format.filter((item) => item !== format)
      : [...current.format, format],
  }))

  const readImage = (field, file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      update(field, reader.result)
      if (field === 'logo') extractPalette(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const extractPalette = (source) => {
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 80
      canvas.height = 80
      const context = canvas.getContext('2d', { willReadFrequently: true })
      context.drawImage(image, 0, 0, 80, 80)
      const pixels = context.getImageData(0, 0, 80, 80).data
      const buckets = new Map()
      for (let i = 0; i < pixels.length; i += 16) {
        const alpha = pixels[i + 3]
        if (alpha < 180) continue
        const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
        const max = Math.max(r, g, b), min = Math.min(r, g, b)
        if (max - min < 18 && (max > 238 || max < 35)) continue
        const key = `${Math.round(r / 32) * 32},${Math.round(g / 32) * 32},${Math.round(b / 32) * 32}`
        buckets.set(key, (buckets.get(key) || 0) + 1)
      }
      const ranked = [...buckets.entries()].sort((a, b) => b[1] - a[1]).map(([key]) => key)
      if (ranked.length) {
        const primary = ranked[0].split(',').map(Number)
        const secondary = (ranked[1] ? ranked[1].split(',').map(Number) : primary)
        const dark = primary[0] + primary[1] + primary[2] < 180 ? primary : [23, 32, 39]
        const light = [245, 243, 238]
        const toHex = (rgb) => `#${rgb.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`
        setData(current => ({ ...current, palette: [toHex(dark), toHex(secondary), toHex(light)] }))
      }
    }
    image.src = source
  }

  const dateLabel = useMemo(() => {
    if (!data.startDate) return 'Date TBC'
    const start = new Date(`${data.startDate}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    if (!data.endDate || data.endDate === data.startDate) return start
    const end = new Date(`${data.endDate}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    return `${start} — ${end}`
  }, [data.startDate, data.endDate])

  const exportPdf = async () => {
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
    const hexToRgb = (hex) => {
      const clean = (hex || '#172027').replace('#', '')
      return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)]
    }
    const navy = hexToRgb(data.palette?.[0] || '#172027')
    const coral = hexToRgb(data.palette?.[1] || '#f67052')
    const paper = hexToRgb(data.palette?.[2] || '#f5f3ed')

    const loadImage = (source) => new Promise((resolve) => {
      if (!source) { resolve(null); return }
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => resolve(null)
      image.src = source
    })

    const logoImage = await loadImage(data.logo)
    const sponsorImage = await loadImage(data.sponsors)

    const drawPage = () => {
      pdf.setFillColor(...navy); pdf.rect(0, 0, 210, 297, 'F')
      pdf.setFillColor(...coral); pdf.rect(0, 0, 210, 7, 'F')
      pdf.setFillColor(...paper); pdf.roundedRect(12, 18, 186, 267, 3, 3, 'F')
      pdf.setTextColor(...navy)
    }

    const drawHeader = (title, pageLabel) => {
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(18); pdf.text(title, 22, 31)
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(...coral)
      pdf.text(pageLabel.toUpperCase(), 188, 31, { align: 'right' })
      pdf.setTextColor(...navy)
    }

    const section = (title, y, contentRows) => {
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(...coral)
      pdf.text(title.toUpperCase(), 22, y)
      pdf.setTextColor(...navy); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9)
      let yy = y + 7
      contentRows.forEach((row) => {
        if (!row) return
        const lines = pdf.splitTextToSize(String(row), 166)
        pdf.text(lines, 22, yy)
        yy += lines.length * 5 + 2
      })
      return yy
    }

    drawPage()
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(27); pdf.setTextColor(...navy)
    pdf.text(data.eventName || 'Competition Name', 22, 48, { maxWidth: 145 })
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(11); pdf.setTextColor(100, 112, 120)
    pdf.text(data.organiser || 'Organiser TBC', 22, 57)
    pdf.text(dateLabel, 22, 66)
    if (logoImage) {
      try { pdf.addImage(logoImage, 'JPEG', 165, 35, 24, 24, undefined, 'FAST') } catch { /* skip */ }
    }

    let y = 82
    y = section('Venue', y, [data.venue, data.address, data.venueDetails])
    y = section('Getting there', y + 5, [`Parking: ${data.parking}`, `Public transport: ${data.transport}`])
    y = section('Competition', y + 5, [
      `Disciplines: ${data.disciplines.join(' · ') || 'TBC'}`,
      `Formats: ${(Array.isArray(data.format) ? data.format : [data.format]).filter(Boolean).join(' · ') || 'TBC'}`,
      `Rules: ${data.rules}`,
      `Included: ${data.inclusions}`,
    ])

    pdf.addPage(); drawPage(); drawHeader('Registration & categories', 'Page 2')
    y = 46
    y = section('Registration', y, [
      `Entry fee: $${data.entryFee || '0'} AUD`,
      `Registration deadline: ${data.deadline || 'TBC'}`,
      `Athlete capacity: ${data.capacity || 'TBC'}`,
      `Registration: ${data.registrationUrl || 'TBC'}`,
      `Contact: ${data.contactName || ''}${data.contactEmail ? ` · ${data.contactEmail}` : ''}${data.contactPhone ? ` · ${data.contactPhone}` : ''}`,
      data.volunteerEnabled ? `Volunteers: ${data.volunteerText || ''} ${data.volunteerUrl || ''}` : '',
    ])
    y = section('Categories', y + 8, data.categories.map((cat) => `${cat.name} — ${cat.age || 'Open'} — ${cat.places || 0} places`))

    pdf.addPage(); drawPage(); drawHeader('Schedule & sponsors', 'Page 3')
    y = 46
    y = section('Schedule', y, data.schedule.map((item) => `${item.time}  ${item.item}`))

    if (sponsorImage) {
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(...coral)
      pdf.text('SPONSORS', 22, y + 12)
      pdf.setFillColor(255, 255, 255); pdf.roundedRect(22, y + 18, 166, 42, 2, 2, 'F')
      try { pdf.addImage(sponsorImage, 'JPEG', 55, y + 22, 100, 34, undefined, 'FAST') } catch { /* skip */ }
    }

    pdf.save(`${(data.eventName || 'competition').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-info-pack.pdf`)
  }

  const legacyExportPdf = async () => {
    const imageForPdf = (source) => new Promise((resolve) => {
      if (!source) { resolve(null); return }
      const image = new Image()
      image.onload = () => {
        const canvas = document.createElement('canvas')
        const max = 1600
        const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight))
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
        const context = canvas.getContext('2d')
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.92))
      }
      image.onerror = () => resolve(null)
      image.src = source
    })

    const logoForPdf = await imageForPdf(data.logo)
    const sponsorForPdf = await imageForPdf(data.sponsors)

    const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
    const hexToRgb = (hex) => {
      const clean = hex.replace('#', '')
      return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)]
    }
    const navy = hexToRgb(data.palette?.[0] || '#172027')
    const coral = hexToRgb(data.palette?.[1] || '#f67052')
    const paper = hexToRgb(data.palette?.[2] || '#f5f3ed')
    pdf.setFillColor(...navy); pdf.rect(0, 0, 210, 297, 'F')
    pdf.setFillColor(...coral); pdf.rect(0, 0, 210, 8, 'F')
    pdf.setTextColor(255,255,255)
    pdf.setFont('helvetica','bold'); pdf.setFontSize(26)
    pdf.text(data.eventName || 'Competition Name', 15, 34)
    pdf.setFontSize(11); pdf.setFont('helvetica','normal')
    pdf.text(dateLabel.toUpperCase(), 15, 43)
    if (logoForPdf) {
      try { pdf.addImage(logoForPdf, 'JPEG', 170, 20, 25, 25, undefined, 'FAST') } catch { /* skip unreadable image */ }
    }
    pdf.setFillColor(...paper); pdf.roundedRect(12, 55, 186, 230, 3, 3, 'F')
    pdf.setTextColor(...navy)
    pdf.setFont('helvetica','bold'); pdf.setFontSize(15); pdf.text('EVENT OVERVIEW', 22, 68)

    const box = (title, lines, x, y, w) => {
      pdf.setFillColor(255,255,255); pdf.roundedRect(x, y, w, 32, 2, 2, 'F')
      pdf.setFont('helvetica','bold'); pdf.setFontSize(8); pdf.setTextColor(100,112,120); pdf.text(title.toUpperCase(), x+5, y+7)
      pdf.setFont('helvetica','bold'); pdf.setFontSize(10); pdf.setTextColor(...navy)
      let yy = y+15
      lines.forEach(line => { pdf.text(pdf.splitTextToSize(String(line), w-10), x+5, yy); yy += 5 })
    }
    box('Venue', [data.venue, data.address], 22, 75, 82)
    box('When', [dateLabel, Array.isArray(data.format) ? data.format.join(' · ') : data.format], 116, 75, 72)
    box('Entry', [`$${data.entryFee || '0'} per athlete`, `Deadline: ${data.deadline}`, `Capacity: ${data.capacity}`], 22, 112, 82)
    box('Rounds', [Array.isArray(data.rounds) ? data.rounds.join(' · ') : data.rounds, Array.isArray(data.format) ? data.format.join(' · ') : data.format], 116, 112, 72)

    pdf.setFont('helvetica','bold'); pdf.setFontSize(15); pdf.setTextColor(...navy); pdf.text('COMPETITION CATEGORIES', 22, 158)
    pdf.setFontSize(9)
    data.categories.forEach((cat, i) => {
      const y = 166 + i * 10
      pdf.setFillColor(i % 2 ? 249 : 238, i % 2 ? 248 : 240, i % 2 ? 244 : 234); pdf.roundedRect(22, y-5, 166, 8, 1, 1, 'F')
      pdf.setTextColor(...navy); pdf.setFont('helvetica','bold'); pdf.text(cat.name, 27, y)
      pdf.setFont('helvetica','normal'); pdf.text(`${cat.age}  ·  ${cat.places} places`, 145, y)
    })

    pdf.setFont('helvetica','bold'); pdf.setFontSize(15); pdf.setTextColor(...navy); pdf.text('SCHEDULE', 22, 210)
    pdf.setFontSize(9)
    data.schedule.forEach((item, i) => {
      const y = 218 + i * 9
      pdf.setTextColor(...coral); pdf.setFont('helvetica','bold'); pdf.text(item.time, 22, y)
      pdf.setTextColor(...navy); pdf.setFont('helvetica','normal'); pdf.text(item.item, 42, y)
    })

    if (sponsorForPdf) {
      pdf.setFillColor(255,255,255); pdf.roundedRect(22, 248, 166, 18, 2, 2, 'F')
      try {
        pdf.addImage(sponsorForPdf, 'JPEG', 61, 251, 88, 12, undefined, 'FAST')
      } catch { /* skip unreadable sponsor image */ }
    }

    pdf.setFillColor(...navy); pdf.roundedRect(22, 270, 166, 12, 2, 2, 'F')
    pdf.setTextColor(255,255,255); pdf.setFont('helvetica','bold'); pdf.setFontSize(8)
    pdf.text('REGISTER', 27, 277); pdf.setFont('helvetica','normal'); pdf.text(data.registrationUrl, 48, 277)
    pdf.text(`${data.contactName}  ·  ${data.contactEmail}`, 112, 277)

    pdf.save(`${(data.eventName || 'competition').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-info-pack.pdf`)
  }

  const field = (label, key, options = {}) => (
    <label className="field"><span>{label}</span>
      {options.type === 'textarea'
        ? <textarea value={data[key]} onChange={(e) => update(key, e.target.value)} rows={options.rows || 3} />
        : <input type={options.type || 'text'} value={data[key]} onChange={(e) => update(key, e.target.value)} placeholder={options.placeholder} />}
    </label>
  )

  return (
    <main className="app-shell" style={{ '--brand-dark': data.palette[0], '--brand-accent': data.palette[1], '--brand-paper': data.palette[2] }}>
      <aside className="sidebar">
        <div className="brand-mark"><img src={scaLogo} alt="Sport Climbing Australia" /></div>
        <nav>
          {steps.map((item, index) => (
            <button key={item.title} className={index === step ? 'step active' : 'step'} onClick={() => setStep(index)}>
              <span className="step-number">{item.eyebrow}</span><span>{item.title}</span>
            </button>
          ))}
        </nav>
        <div className="progress-wrap"><span>Progress</span><strong>{Math.round(((step + 1) / steps.length) * 100)}%</strong>
          <div><i style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar"><div><span className="kicker">INFO PACK BUILDER</span><h1>{steps[step].title}</h1></div>
          <button className="preview-button" onClick={exportPdf}>Download PDF <span>↓</span></button>
        </header>

        <div className="content-grid">
          <div className="form-panel">
            {step === 0 && <><div className="section-intro"><h2>What’s the name of the event?</h2><p>Add the essential identity and timing details.</p></div>
              <div className="form-grid">{field('Competition name', 'eventName')}{field('Organiser', 'organiser')}
              {field('Start date', 'startDate', { type: 'date' })}{field('End date', 'endDate', { type: 'date' })}
              </div></>}

            {step === 1 && <><div className="section-intro"><h2>Where will competitors meet?</h2><p>Include address and arrival details.</p></div>
              <div className="form-grid">{field('Venue name', 'venue')}{field('Address', 'address')}{field('Venue description', 'venueDetails', { type: 'textarea', rows: 4 })}{field('Parking', 'parking', { type: 'textarea' })}{field('Public transport', 'transport', { type: 'textarea' })}</div></>}

            {step === 2 && <><div className="section-intro"><h2>Define the competition format.</h2><p>Choose disciplines and available competition formats.</p></div>
              <label className="field full"><span>Disciplines</span><div className="chips">{disciplineOptions.map(item => <button type="button" key={item} className={data.disciplines.includes(item) ? 'chip selected' : 'chip'} onClick={() => update('disciplines', data.disciplines.includes(item) ? data.disciplines.filter(x => x !== item) : [...data.disciplines, item])}>{item}</button>)}</div></label>
              <label className="field full"><span>Competition format</span><div className="checkbox-grid">{formatOptions.map(item => <label className="checkbox-option" key={item}><input type="checkbox" checked={data.format.includes(item)} onChange={() => toggleFormat(item)} /><span>{item}</span></label>)}</div></label>
              <div className="form-grid">{field('Rules & athlete information', 'rules', { type: 'textarea', rows: 5 })}{field('What’s included', 'inclusions', { type: 'textarea', rows: 5 })}</div></>}

            {step === 3 && <><div className="section-intro"><h2>Set categories and limits.</h2><p>Select official competition categories and set place limits.</p></div>
              <div className="category-checklist">{categoryOptions.map((name) => { const cat = data.categories.find(item => item.name === name); return <div className="category-check-row" key={name}><label><input type="checkbox" checked={Boolean(cat)} onChange={() => toggleCategory(name)} /><span>{name}</span></label>{cat && <input aria-label={`${name} places`} type="number" min="0" value={cat.places} onChange={e => updateCategory(data.categories.findIndex(item => item.name === name),'places',e.target.value)} />}</div> })}</div></>}

            {step === 4 && <><div className="section-intro"><h2>Build the event schedule.</h2><p>Add the key moments for athletes and spectators.</p></div>
              <div className="schedule-editor">{data.schedule.map((item, index) => <div className="schedule-row" key={index}><input aria-label="Schedule time" type="time" value={item.time} onChange={e => updateSchedule(index,'time',e.target.value)} /><input aria-label="Schedule item" value={item.item} onChange={e => updateSchedule(index,'item',e.target.value)} /><button aria-label="Remove schedule item" onClick={() => setData(c => ({...c,schedule:c.schedule.filter((_,i)=>i!==index)}))}>×</button></div>)}</div>
              <button className="add-button" onClick={() => setData(c => ({...c,schedule:[...c.schedule,{time:'15:00',item:'New event'}]}))}>+ Add schedule item</button></>}

            {step === 5 && <><div className="section-intro"><h2>How can athletes register?</h2><p>Add pricing, deadlines and event contacts.</p></div>
              <div className="form-grid"><label className="field"><span>Entry fee (AUD)</span><div className="money-input"><b>$</b><input type="number" min="0" step="1" value={data.entryFee.replace(/[^0-9.]/g,'')} onChange={e => update('entryFee', e.target.value)} /></div></label>{field('Registration deadline', 'deadline', { type: 'date' })}{field('Athlete capacity', 'capacity')}{field('Registration URL', 'registrationUrl')}{field('Contact name', 'contactName')}{field('Contact email', 'contactEmail')}{field('Contact phone', 'contactPhone')}</div></>}

            {step === 6 && <><div className="section-intro"><h2>Add your visual identity.</h2><p>Upload a logo and sponsor images for the final pack.</p></div>
              <div className="upload-grid">
                <label className="upload-card">{data.logo ? <img src={data.logo} alt="Logo preview" /> : <><div className="upload-icon">↑</div><strong>Competition logo</strong><span>PNG or JPG</span></>}<input type="file" accept="image/*" onChange={e => readImage('logo', e.target.files[0])} /></label>
                <label className="upload-card wide">{data.sponsors ? <img src={data.sponsors} alt="Sponsor preview" /> : <><div className="upload-icon">＋</div><strong>Sponsor image</strong><span>PNG or JPG · transparent preferred</span></>}<input type="file" accept="image/*" onChange={e => readImage('sponsors', e.target.files[0])} /></label>
              </div></>}

            <footer className="form-footer">{step > 0 && <button className="back-button" onClick={() => setStep(step - 1)}>Back</button>}
              {step < steps.length - 1 ? <button className="next-button" onClick={() => setStep(step + 1)}>Continue <span>→</span></button> : <button className="next-button" onClick={exportPdf}>Download info pack <span>↓</span></button>}
            </footer>
          </div>

          <aside className="preview-panel">
            <div className="preview-label"><span>LIVE PREVIEW</span><strong>A4</strong></div>
            <article className="pack-preview">
              <div className="pack-header"><div>{data.logo ? <img src={data.logo} alt="" /> : <div className="empty-logo">LOGO</div>}</div></div>
              <div className="pack-title"><span>{data.disciplines.join(' / ')}</span><h2>{data.eventName || 'Your event name'}</h2><p>{dateLabel}</p></div>
              <div className="pack-cards"><div><small>VENUE</small><strong>{data.venue || 'Venue TBC'}</strong></div><div><small>ENTRY</small><strong>{data.entryFee ? `$${data.entryFee}` : 'TBC'}</strong></div></div>
              <div className="pack-section"><small>FORMAT</small><strong>{Array.isArray(data.format) ? data.format.join(' · ') : data.format}</strong><p>{data.venueDetails}</p></div>
              <div className="pack-section"><small>CATEGORIES</small>{data.categories.slice(0,4).map((cat,i)=><div className="preview-category" key={i}><span>{cat.name}</span><b>{cat.places} places</b></div>)}</div>
              {data.sponsors && <img className="sponsor-preview" src={data.sponsors} alt="Sponsors" />}
            </article>
          </aside>
        </div>
      </section>
    </main>
  )
}

export default App
