import { useMemo, useState } from 'react'
import { jsPDF } from 'jspdf'
import './App.css'
import scaLogo from './assets/SCA_Logo.png'
import Sidebar from './components/Sidebar.jsx'
import LivePreview from './components/LivePreview.jsx'
import FormField from './components/FormField.jsx'
import { steps, disciplineOptions, formatOptions, categoryOptions } from './data/options.js'

const initialData = {
  eventName: 'Summit Send Fest', organiser: 'Northern Climbing League',
  startDate: '2027-05-15', endDate: '2027-05-16',
  venue: 'The Depot Manchester', address: 'Great Northern Warehouse, Manchester, M3 4FN',
  venueDetails: 'Full-height competition wall with 14m lead walls and dedicated warm-up zones.',
  parking: 'Paid parking available on site and at Great Northern car park.', transport: '5-minute walk from Deansgate train and tram station.',
  disciplines: ['Lead', 'Boulder'], format: ['Level 1: Pumpfest'], rounds: ['Qualifiers', 'Finals'],
  categories: [
    { name: 'Open A Male', format: 'Level 1: Pumpfest' },
    { name: 'Open B Male', format: 'Level 1: Pumpfest' },
    { name: 'Open C Female', format: 'Level 1: Pumpfest' },
    { name: 'Inclusive', format: 'Level 1: Pumpfest' },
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
  logo: '', sponsors: [], palette: ['#172027', '#f67052', '#f5f3ed'],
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
        : [...current.categories, { name, format: current.format[0] || formatOptions[0] }],
    }
  })

  const toggleFormat = (format) => setData((current) => {
    const nextFormats = current.format.includes(format)
      ? current.format.filter((item) => item !== format)
      : [...current.format, format]
    const categories = current.categories.map((cat) => ({
      ...cat,
      format: nextFormats.includes(cat.format)
        ? cat.format
        : (nextFormats.length === 1 ? nextFormats[0] : (nextFormats[0] || '')),
    }))
    return { ...current, format: nextFormats, categories }
  })

  const readImage = (field, file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      update(field, reader.result)
      if (field === 'logo') extractPalette(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const readSponsors = (files) => {
    const selected = [...files]
    if (!selected.length) return
    Promise.all(selected.map((file) => new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.readAsDataURL(file)
    }))).then((images) => setData((current) => ({
      ...current,
      sponsors: [...(Array.isArray(current.sponsors) ? current.sponsors : []), ...images],
    })))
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
    const sponsorSources = Array.isNull(data.sponsors) ? data.sponsors : (data.sponsors ? [data.sponsors] : [])
    const sponsorImages = await Promise.all(sponsorSources.map(loadImage))

    const addContainedImage = (image, x, y, maxWidth, maxHeight) => {
      if (!image?.naturalWidth || !image?.naturalHeight) return
      const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight)
      const width = image.naturalWidth * scale
      const height = image.naturalHeight * scale
      pdf.addImage(image, 'AUTO', x + (maxWidth - width) / 2, y + (maxHeight - height) / 2, width, height, undefined, 'FAST')
    }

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
      const filledRows = contentRows.map((row) => typeof row === 'string' ? row.trim() : row).filter(Boolean)
      if (!filledRows.length) return y
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(...coral)
      pdf.text(title.toUpperCase(), 22, y)
      pdf.setTextColor(...navy); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9)
      let yy = y + 7
      filledRows.forEach((row) => {
        const lines = pdf.splitTextToSize(String(row), 166)
        pdf.text(lines, 22, yy)
        yy += lines.length * 5 + 2
      })
      return yy
    }

    drawPage()
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(27); pdf.setTextColor(...navy)
    if (data.eventName?.trim()) pdf.text(data.eventName.trim(), 22, 48, { maxWidth: 145 })
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(11); pdf.setTextColor(100, 112, 120)
    pdf.text(data.organiser?.trim() || '', 22, 57)
    let y = 82
    y = section('Venue', y, [data.venue?.trim(), data.address?.trim(), data.venueDetails?.trim()])
    y = section('Getting there', y + 5, [
      data.parking?.trim() ? `Parking: ${data.parking.trim()}` : '',
      data.transport?.trim() ? `Public transport: ${data.transport.trim()}` : '',
    ])
    y = section('Competition', y + 5, [
      data.disciplines.length ? `Disciplines: ${data.disciplines.join(' · ')}` : '',
      data.format?.length ? `Formats: ${(Array.isArray(data.format) ? data.format : [data.format]).filter(Boolean).join(' · ')}` : '',
      data.rules?.trim() ? `Rules: ${data.rules.trim()}` : '',
      data.inclusions?.trim() ? `Included: ${data.inclusions.trim()}` : '',
    ])

    const rulesUrl = 'https://www.sportclimbingaustralia.org.au/resources/Documents/2026%20-%20General%20-%20Competition%20Rules%20-%207%20March%202026.pdf'
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(...coral)
    pdf.text('View the 2026 SCA rules', 22, y + 8)
    pdf.link(22, y + 3, 48, 7, { url: rulesUrl })

    pdf.addPage(); drawPage(); drawHeader('Registration & categories', 'Page 2')
    y = 46
    const contactDetails = [data.contactName?.trim(), data.contactEmail?.trim(), data.contactPhone?.trim()].filter(Boolean).join(' · ')
    y = section('Registration', y, [
      data.entryFee?.trim() ? `Entry fee: $${data.entryFee.trim()} AUD` : '',
      data.deadline?.trim() ? `Registration deadline: ${data.deadline.trim()}` : '',
      data.capacity?.trim() ? `Athlete capacity: ${data.capacity.trim()}` : '',
      data.registrationUrl?.trim() ? `Registration: ${data.registrationUrl.trim()}` : '',
      contactDetails ? `Contact: ${contactDetails}` : '',
      data.volunteerEnabled && (data.volunteerText?.trim() || data.volunteerUrl?.trim())
        ? `Volunteers: ${[data.volunteerText?.trim(), data.volunteerUrl?.trim()].filter(Boolean).join(' ')}`
        : '',
    ])
    y = section('Categories', y + 8, data.categories.map((cat) => cat.name ? `${cat.name}${cat.format?.trim() ? ` — ${cat.format.trim()}` : ''}` : ''))

    pdf.addPage(); drawPage(); drawHeader('Schedule & sponsors', 'Page 3')
    y = 46
    y = section('Schedule', y, data.schedule.map((item) => {
      const time = item.time?.trim()
      const description = item.item?.trim()
      if (time && description) return `${time}  ${description}`
      return time || description || ''
    }))

    if (sponsorImages.some(Boolean)) {
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(...coral)
      pdf.text('SPONSORS', 22, y + 12)
      sponsorImages.forEach((sponsorImage, index) => {
        if (!sponsorImage) return
        const column = index % 2
        const row = Math.floor(index / 2)
        const cardX = 22 + column * 84
        const cardY = y + 18 + row * 42
        pdf.setFillColor(255, 255, 255); pdf.roundedRect(cardX, cardY, 78, 36, 2, 2, 'F')
        try { addContainedImage(sponsorImage, cardX + 4, cardY + 4, 70, 28) } catch { /* skip */ }
      })
    }

    pdf.save(`${(data.eventName || 'competition').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-info-pack.pdf`)
  }

  const continueToNext = () => {
    if (stepError) return
    setStep((current) => Math.min(current + 1, steps.length - 1))
  }

  const dateError = data.startDate && data.endDate && data.endDate < data.startDate
    ? 'End date cannot be before the start date.'
    : ''
  const deadlineError = data.startDate && data.deadline && data.deadline > data.startDate
    ? 'Registration deadline should be on or before the start date.'
    : ''

  const stepError = (() => {
    if (step === 0) return dateError || (!data.eventName.trim() ? 'Competition name is required.' : '')
    if (step === 1) return !data.venue.trim() || !data.address.trim() ? 'Venue name and address are required.' : ''
    if (step === 2) return !data.disciplines.length ? 'Select at least one discipline.' : (!(Array.isArray(data.format) ? data.format : [data.format]).filter(Boolean).length ? 'Select at least one competition format.' : '')
    if (step === 3) return !data.categories.length ? 'Select at least one category.' : ''
    if (step === 5) return deadlineError || (!data.registrationUrl.trim() ? 'Registration URL is required.' : '')
    return ''
  })()

  const openPicker = (event) => {
    try { event.currentTarget.showPicker?.() } catch { /* browser fallback */ }
  }

  return (
    <main className="app-shell" style={{ '--brand-dark': data.palette[0], '--brand-accent': data.palette[1], '--brand-paper': data.palette[2] }}>
      <Sidebar scaLogo={scaLogo} steps={steps} step={step} setStep={setStep} />
      <section className="workspace">
        <header className="topbar"><div><span className="kicker">INFO PACK BUILDER</span><h1>{steps[step].title}</h1></div>
          <button className="preview-button" onClick={exportPdf}>Download PDF <span>↓</span></button>
        </header>

        <div className="content-grid">
          <div className="form-panel">
            {step === 0 && <><div className="section-intro"><h2>What’s the name of the event?</h2></div>
              <div className="form-grid">
                <FormField label="Competition name" value={data.eventName} onChange={(value) => update('eventName', value)} />
                <FormField label="Organiser" value={data.organiser} onChange={(value) => update('organiser', value)} />
                <FormField label="Start date" value={data.startDate} onChange={(value) => update('startDate', value)} type="date" />
                <FormField label="End date" value={data.endDate} onChange={(value) => update('endDate', value)} type="date" min={data.startDate} />
              </div>
              {dateError && <p className="validation-error" role="alert">{dateError}</p>}</>}

            {step === 1 && <><div className="section-intro"><h2>Where will competitors meet?</h2></div>
              <div className="form-grid">
                <FormField label="Venue name" value={data.venue} onChange={(value) => update('venue', value)} />
                <FormField label="Address" value={data.address} onChange={(value) => update('address', value)} />
                <FormField label="Venue description" value={data.venueDetails} onChange={(value) => update('venueDetails', value)} type="textarea" rows={4} />
                <FormField label="Parking" value={data.parking} onChange={(value) => update('parking', value)} type="textarea" />
                <FormField label="Public transport" value={data.transport} onChange={(value) => update('transport', value)} type="textarea" />
              </div></>}

            {step === 2 && <><div className="section-intro"><h2>Define the competition format.</h2><p><a className="rules-link" href="https://www.sportclimbingaustralia.org.au/resources/Documents/2026%20-%20General%20-%20Competition%20Rules%20-%207%20March%202026.pdf" target="_blank" rel="noreferrer">View the 2026 SCA rules</a></p></div>
              <label className="field full"><span>Disciplines</span><div className="chips">{disciplineOptions.map(item => <button type="button" key={item} className={data.disciplines.includes(item) ? 'chip selected' : 'chip'} onClick={() => update('disciplines', data.disciplines.includes(item) ? data.disciplines.filter(x => x !== item) : [...data.disciplines, item])}>{item}</button>)}</div></label>
              <label className="field full"><span>Competition format</span><div className="checkbox-grid">{formatOptions.map(item => <label className="checkbox-option" key={item}><input type="checkbox" checked={data.format.includes(item)} onChange={() => toggleFormat(item)} /><span>{item}</span></label>)}</div></label>
              <div className="form-grid">
                <FormField label="Rules & athlete information" value={data.rules} onChange={(value) => update('rules', value)} type="textarea" rows={5} />
                <FormField label="What’s included" value={data.inclusions} onChange={(value) => update('inclusions', value)} type="textarea" rows={5} />
              </div></>}

            {step === 3 && <><div className="section-intro"><h2>{data.format.length === 1 ? 'Set categories.' : 'Set categories and formats.'}</h2></div>
              <div className="category-checklist">{categoryOptions.map((name) => {
                const cat = data.categories.find(item => item.name === name)
                const catIndex = data.categories.findIndex(item => item.name === name)
                return <div className="category-check-row" key={name}><label><input type="checkbox" checked={Boolean(cat)} onChange={() => toggleCategory(name)} /><span>{name}</span></label>{cat && data.format.length > 1 && <select aria-label={`${name} format`} value={cat.format || data.format[0]} onChange={e => updateCategory(catIndex, 'format', e.target.value)}>{data.format.map(option => <option key={option} value={option}>{option}</option>)}</select>}</div>
              })}</div></>}

            {step === 4 && <><div className="section-intro"><h2>Build the event schedule.</h2></div>
              <div className="schedule-editor">{data.schedule.map((item, index) => <div className="schedule-row" key={index}><input aria-label="Schedule time" type="time" step="900" value={item.time} onChange={e => updateSchedule(index,'time',e.target.value)} onClick={openPicker} /><input aria-label="Schedule item" value={item.item} onChange={e => updateSchedule(index,'item',e.target.value)} /><button aria-label="Remove schedule item" onClick={() => setData(c => ({...c,schedule:c.schedule.filter((_,i)=>i!==index)}))}>×</button></div>)}</div>
              <button className="add-button" onClick={() => setData(c => ({...c,schedule:[...c.schedule,{time:'15:00',item:'New event'}]}))}>+ Add schedule item</button></>}

            {step === 5 && <><div className="section-intro"><h2>How can athletes register?</h2></div>
              <div className="form-grid">
                <label className="field"><span>Entry fee (AUD)</span><div className="money-input"><b>$</b><input type="number" min="0" step="1" value={data.entryFee.replace(/[^0-9.]/g,'')} onChange={e => update('entryFee', e.target.value)} /></div></label>
                <FormField label="Registration deadline" value={data.deadline} onChange={(value) => update('deadline', value)} type="date" max={data.startDate} />
                <FormField label="Athlete capacity" value={data.capacity} onChange={(value) => update('capacity', value)} />
                <FormField label="Registration URL" value={data.registrationUrl} onChange={(value) => update('registrationUrl', value)} />
                <FormField label="Contact name" value={data.contactName} onChange={(value) => update('contactName', value)} />
                <FormField label="Contact email" value={data.contactEmail} onChange={(value) => update('contactEmail', value)} />
                <FormField label="Contact phone" value={data.contactPhone} onChange={(value) => update('contactPhone', value)} />
              </div>
              {deadlineError && <p className="validation-error" role="alert">{deadlineError}</p>}</>}

            {step === 6 && <><div className="section-intro"><h2>Add your visual identity.</h2></div>
              <div className="upload-grid">
                <label className="upload-card">{data.logo ? <img src={data.logo} alt="Logo preview" /> : <><div className="upload-icon">↑</div><strong>Competition logo</strong><span>PNG or JPG</span></>}<input type="file" accept="image/*" onChange={e => readImage('logo', e.target.files[0])} /></label>
                <label className="upload-card wide">{data.sponsors.length > 0 ? <div className="sponsor-thumbnails">{data.sponsors.map((src, index) => <img key={index} src={src} alt={`Sponsor preview ${index + 1}`} />)}</div> : <><div className="upload-icon">＋</div><strong>Sponsor images</strong><span>PNG or JPG · select multiple files</span></>}<input type="file" accept="image/*" onChange={e => readSponsors(e.target.files)} multiple /></label>
              </div></>}

            <footer className="form-footer">{stepError && <p className="validation-error footer-validation" role="alert">{stepError}</p>}{step > 0 && <button className="back-button" onClick={() => setStep(step - 1)}>Back</button>}
              {step < steps.length - 1 ? <button className="next-button" onClick={continueToNext} disabled={Boolean(stepError)}>Continue <span>→</span></button> : <button className="next-button" onClick={exportPdf}>Download info pack <span>↓</span></button>}
            </footer>
          </div>

          <LivePreview data={data} dateLabel={dateLabel} />
        </div>
      </section>
    </main>
  )
}

export default App
