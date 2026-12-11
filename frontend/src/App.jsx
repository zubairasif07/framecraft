import { useEffect, useRef, useState } from 'react'
import JSZip from 'jszip'
import './App.css'

const initialFooter = 'Literary Society | ادب کا محفل ادب والوں کے لیے'

const sizePresets = [
  { id: 'original', label: 'Original size', width: null, height: null },
  { id: 'instagram-square', label: 'Instagram feed square · 1080 × 1080', width: 1080, height: 1080 },
  { id: 'instagram-portrait', label: 'Instagram feed portrait · 1080 × 1350', width: 1080, height: 1350 },
  { id: 'instagram-story', label: 'Instagram Story / Reel · 1080 × 1920', width: 1080, height: 1920 },
  { id: 'facebook-feed', label: 'Facebook feed · 1200 × 630', width: 1200, height: 630 },
  { id: 'facebook-story', label: 'Facebook Story · 1080 × 1920', width: 1080, height: 1920 },
  { id: 'facebook-cover', label: 'Facebook cover · 1640 × 624', width: 1640, height: 624 },
  { id: 'linkedin-square', label: 'LinkedIn square · 1200 × 1200', width: 1200, height: 1200 },
  { id: 'linkedin-landscape', label: 'LinkedIn landscape · 1200 × 627', width: 1200, height: 627 },
  { id: 'x-landscape', label: 'X landscape · 1600 × 900', width: 1600, height: 900 },
]

function Icon({ name, size = 20 }) {
  const paths = {
    image: <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5M12 3v12" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></>,
    sparkles: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11" /><path d="m9 12 2 2 4-4" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  }

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('This image could not be opened. Try a JPG or PNG file.'))
    image.src = src
  })
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('The image could not be exported. Try a smaller image or another format.'))
    }, type, quality)
  })
}

function colorWithOpacity(hex, opacity) {
  const value = hex.replace('#', '')
  const red = parseInt(value.slice(0, 2), 16)
  const green = parseInt(value.slice(2, 4), 16)
  const blue = parseInt(value.slice(4, 6), 16)
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`
}

function outputExtension(blob) {
  if (blob.type === 'image/png') return 'png'
  if (blob.type === 'image/webp') return 'webp'
  return 'jpg'
}

function safeFilename(filename) {
  return filename
    .replace(/[<>:"/\\|?*]/g, '_')
    .split('')
    .map((character) => character.charCodeAt(0) < 32 ? '_' : character)
    .join('')
    .replace(/\.+$/, '') || 'photo'
}

function drawBrandedImage(photo, logos, settings, sizePreset, resizeMode, cropPosition) {
  const canvas = document.createElement('canvas')
  canvas.width = sizePreset.width ?? photo.naturalWidth
  canvas.height = sizePreset.height ?? photo.naturalHeight
  const context = canvas.getContext('2d')

  if (!context) throw new Error('Your browser could not start the image editor.')

  if (!sizePreset.width || !sizePreset.height) {
    context.drawImage(photo, 0, 0, canvas.width, canvas.height)
  } else {
    const scale = resizeMode === 'crop'
      ? Math.max(canvas.width / photo.naturalWidth, canvas.height / photo.naturalHeight)
      : Math.min(canvas.width / photo.naturalWidth, canvas.height / photo.naturalHeight)
    const drawWidth = photo.naturalWidth * scale
    const drawHeight = photo.naturalHeight * scale
    const positionX = resizeMode === 'crop' ? cropPosition.x : 50
    const positionY = resizeMode === 'crop' ? cropPosition.y : 50
    const x = (canvas.width - drawWidth) * positionX / 100
    const y = (canvas.height - drawHeight) * positionY / 100

    if (resizeMode === 'fit') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(photo, x, y, drawWidth, drawHeight)
  }

  if (logos.length > 0) {
    const rowWidth = canvas.width * Math.min(settings.logoSize * logos.length / 100, 0.6)
    const rowGap = Math.min(canvas.width * 0.015, rowWidth / (logos.length * 2))
    const cellWidth = (rowWidth - rowGap * (logos.length - 1)) / logos.length
    const maxHeight = canvas.height * 0.24
    const insetX = canvas.width * 0.025
    const insetY = canvas.height * 0.025
    const rowX = insetX + (canvas.width - rowWidth - insetX * 2) * settings.logoX / 100
    const rowY = insetY + (canvas.height - maxHeight - insetY * 2) * settings.logoY / 100

    context.globalAlpha = settings.logoOpacity / 100
    logos.forEach((logo, index) => {
      const scale = Math.min(cellWidth / logo.naturalWidth, maxHeight / logo.naturalHeight)
      const logoWidth = logo.naturalWidth * scale
      const logoHeight = logo.naturalHeight * scale
      const x = rowX + index * (cellWidth + rowGap) + (cellWidth - logoWidth) / 2
      const y = rowY + (maxHeight - logoHeight) / 2
      context.drawImage(logo, x, y, logoWidth, logoHeight)
    })
    context.globalAlpha = 1
  }

  if (settings.footerText.trim()) {
    const footerHeight = canvas.height * settings.footerHeight / 100
    const footerTop = canvas.height - footerHeight
    context.fillStyle = colorWithOpacity(settings.footerColor, settings.footerOpacity / 100)
    context.fillRect(0, footerTop, canvas.width, footerHeight)
    context.fillStyle = settings.textColor
    context.textBaseline = 'middle'
    context.textAlign = settings.footerAlign
    context.direction = /[\u0600-\u06FF]/.test(settings.footerText) ? 'rtl' : 'ltr'
    context.font = `600 ${Math.max(14, Math.round(footerHeight * 0.27))}px Arial, sans-serif`
    const inset = Math.max(14, canvas.width * 0.035)
    const textX = settings.footerAlign === 'left'
      ? inset
      : settings.footerAlign === 'right'
        ? canvas.width - inset
        : canvas.width / 2
    context.fillText(settings.footerText, textX, footerTop + footerHeight / 2, canvas.width - inset * 2)
  }

  return canvas
}

function App() {
  const [items, setItems] = useState([])
  const [logoFiles, setLogoFiles] = useState([])
  const [logoUrls, setLogoUrls] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [format, setFormat] = useState('image/jpeg')
  const [sizePresetId, setSizePresetId] = useState('original')
  const [resizeMode, setResizeMode] = useState('crop')
  const [notice, setNotice] = useState('')
  const [settings, setSettings] = useState({
    footerText: initialFooter,
    footerHeight: 10,
    footerColor: '#f5f2e9',
    textColor: '#28251f',
    footerOpacity: 86,
    footerAlign: 'center',
    logoSize: 16,
    logoOpacity: 100,
    logoX: 50,
    logoY: 0,
  })
  const itemsRef = useRef(items)
  const cropDragRef = useRef(null)
  const logoDragRef = useRef(null)
  const photoInputRef = useRef(null)
  const logoInputRef = useRef(null)
  const logoUrlsRef = useRef(logoUrls)
  itemsRef.current = items
  logoUrlsRef.current = logoUrls

  useEffect(() => () => {
    itemsRef.current.forEach((item) => {
      URL.revokeObjectURL(item.preview)
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl)
    })
    logoUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const selectedItem = items.find((item) => item.id === selectedId) ?? items[0] ?? null
  const selectedSizePreset = sizePresets.find((preset) => preset.id === sizePresetId) ?? sizePresets[0]
  const isCropMode = sizePresetId !== 'original' && resizeMode === 'crop'
  const logoRowWidth = Math.min(settings.logoSize * logoUrls.length, 60)
  const logoRowLeft = 2.5 + (100 - logoRowWidth - 5) * settings.logoX / 100
  const logoRowTop = 2.5 + (100 - 24 - 5) * settings.logoY / 100
  const completedCount = items.filter((item) => item.output).length
  const failedCount = items.filter((item) => item.error).length

  function addFiles(fileList) {
    if (processing) {
      setNotice('Wait for this batch to finish before adding more photos.')
      return
    }

    const files = Array.from(fileList ?? [])
    const validFiles = files.filter((file) => file.type.startsWith('image/'))
    const rejectedCount = files.length - validFiles.length

    if (rejectedCount > 0) setNotice(`${rejectedCount} non-image file${rejectedCount === 1 ? ' was' : 's were'} skipped.`)
    else setNotice('')
    if (validFiles.length === 0) return

    const newItems = validFiles.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
      file,
      preview: URL.createObjectURL(file),
      output: null,
      outputUrl: '',
      error: '',
      cropX: 50,
      cropY: 50,
    }))

    setItems((current) => [...current, ...newItems])
    setSelectedId((current) => current ?? newItems[0].id)
  }

  function removeItem(id) {
    if (processing) return

    const removed = items.find((item) => item.id === id)
    if (removed) {
      URL.revokeObjectURL(removed.preview)
      if (removed.outputUrl) URL.revokeObjectURL(removed.outputUrl)
    }

    setItems((current) => {
      const next = current.filter((item) => item.id !== id)
      setSelectedId((selected) => selected === id ? next[0]?.id ?? null : selected)
      return next
    })
  }

  function chooseLogos(fileList) {
    const selectedFiles = Array.from(fileList ?? [])
    if (selectedFiles.length === 0) return
    if (processing) {
      setNotice('Wait for this batch to finish before replacing your logos.')
      return
    }
    const validFiles = selectedFiles.filter((file) => file.type.startsWith('image/'))
    if (validFiles.length === 0) {
      setNotice('Choose one or more image files for your logos.')
      return
    }
    if (validFiles.length < selectedFiles.length) {
      setNotice(`${selectedFiles.length - validFiles.length} non-image file${selectedFiles.length - validFiles.length === 1 ? ' was' : 's were'} skipped.`)
    } else {
      setNotice('')
    }
    logoUrls.forEach((url) => URL.revokeObjectURL(url))
    setLogoFiles(validFiles)
    setLogoUrls(validFiles.map((file) => URL.createObjectURL(file)))
    setItems((current) => current.map((item) => {
      if (!item.output) return item
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl)
      return { ...item, output: null, outputUrl: '' }
    }))
  }

  function updateSetting(key, value) {
    if (processing) return

    setSettings((current) => ({ ...current, [key]: value }))
    setItems((current) => current.map((item) => {
      if (!item.output) return item
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl)
      return { ...item, output: null, outputUrl: '' }
    }))
  }

  function updateLogoPosition(logoX, logoY) {
    if (processing) return

    setSettings((current) => ({ ...current, logoX, logoY }))
    setItems((current) => current.map((item) => {
      if (!item.output) return item
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl)
      return { ...item, output: null, outputUrl: '' }
    }))
  }

  function changeFormat(value) {
    if (processing) return
    setFormat(value)
    setItems((current) => current.map((item) => {
      if (!item.output) return item
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl)
      return { ...item, output: null, outputUrl: '' }
    }))
  }

  function changeSizePreset(value) {
    if (processing) return
    setSizePresetId(value)
    setItems((current) => current.map((item) => {
      if (!item.output) return item
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl)
      return { ...item, output: null, outputUrl: '' }
    }))
  }

  function changeResizeMode(value) {
    if (processing) return
    setResizeMode(value)
    setItems((current) => current.map((item) => {
      if (!item.output) return item
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl)
      return { ...item, output: null, outputUrl: '' }
    }))
  }

  function startCropDrag(event) {
    if (processing || !selectedItem || selectedItem.output || sizePresetId === 'original' || resizeMode !== 'crop') return

    const image = event.currentTarget
    const frame = image.parentElement
    const scale = Math.max(frame.clientWidth / image.naturalWidth, frame.clientHeight / image.naturalHeight)
    const overflowX = image.naturalWidth * scale - frame.clientWidth
    const overflowY = image.naturalHeight * scale - frame.clientHeight
    if (overflowX <= 0.5 && overflowY <= 0.5) return

    event.preventDefault()
    image.setPointerCapture(event.pointerId)
    cropDragRef.current = {
      pointerId: event.pointerId,
      itemId: selectedItem.id,
      startX: event.clientX,
      startY: event.clientY,
      cropX: selectedItem.cropX,
      cropY: selectedItem.cropY,
      overflowX,
      overflowY,
    }
  }

  function moveCrop(event) {
    const drag = cropDragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    event.preventDefault()
    const cropX = drag.overflowX > 0.5
      ? Math.max(0, Math.min(100, drag.cropX - (event.clientX - drag.startX) / drag.overflowX * 100))
      : drag.cropX
    const cropY = drag.overflowY > 0.5
      ? Math.max(0, Math.min(100, drag.cropY - (event.clientY - drag.startY) / drag.overflowY * 100))
      : drag.cropY
    setItems((current) => current.map((item) => item.id === drag.itemId ? { ...item, cropX, cropY } : item))
  }

  function endCropDrag(event) {
    if (cropDragRef.current?.pointerId === event.pointerId) cropDragRef.current = null
  }

  function startLogoDrag(event) {
    if (processing || !logoUrls.length || selectedItem?.output) return

    const strip = event.currentTarget
    const frame = strip.parentElement
    const insetX = frame.clientWidth * 0.025
    const insetY = frame.clientHeight * 0.025
    const availableX = frame.clientWidth - strip.clientWidth - insetX * 2
    const availableY = frame.clientHeight - strip.clientHeight - insetY * 2
    if (availableX <= 0 || availableY <= 0) return

    event.preventDefault()
    strip.setPointerCapture(event.pointerId)
    logoDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      logoX: settings.logoX,
      logoY: settings.logoY,
      availableX,
      availableY,
    }
  }

  function moveLogo(event) {
    const drag = logoDragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    event.preventDefault()
    const logoX = Math.max(0, Math.min(100, drag.logoX + (event.clientX - drag.startX) / drag.availableX * 100))
    const logoY = Math.max(0, Math.min(100, drag.logoY + (event.clientY - drag.startY) / drag.availableY * 100))
    updateLogoPosition(logoX, logoY)
  }

  function endLogoDrag(event) {
    if (logoDragRef.current?.pointerId === event.pointerId) logoDragRef.current = null
  }

  function editLogoPosition() {
    updateLogoPosition(settings.logoX, settings.logoY)
  }

  function resetCrop() {
    if (!selectedItem || processing) return
    if (selectedItem.outputUrl) URL.revokeObjectURL(selectedItem.outputUrl)
    setItems((current) => current.map((item) => item.id === selectedItem.id
      ? { ...item, cropX: 50, cropY: 50, output: null, outputUrl: '', error: '' }
      : item))
  }

  function editSelectedCrop() {
    if (!selectedItem?.output || processing) return
    if (selectedItem.outputUrl) URL.revokeObjectURL(selectedItem.outputUrl)
    setItems((current) => current.map((item) => item.id === selectedItem.id
      ? { ...item, output: null, outputUrl: '', error: '' }
      : item))
  }

  async function processPhotos() {
    if (logoUrls.length === 0 || items.length === 0 || processing) return

    setProcessing(true)
    setNotice('')
    setProgress({ done: 0, total: items.length })

    try {
      const logos = await Promise.all(logoUrls.map(async (url, index) => {
        try {
          return await loadImage(url)
        } catch {
          throw new Error(`The logo "${logoFiles[index].name}" could not be opened. Try a PNG or JPG file.`)
        }
      }))
      let successCount = 0
      let errorCount = 0

      for (let index = 0; index < items.length; index += 1) {
        const item = items[index]
        setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, error: '' } : entry))
        let photoUrl = ''

        try {
          photoUrl = URL.createObjectURL(item.file)
          const photo = await loadImage(photoUrl)
          const canvas = drawBrandedImage(photo, logos, settings, selectedSizePreset, resizeMode, {
            x: item.cropX,
            y: item.cropY,
          })
          const blob = await canvasToBlob(canvas, format, 0.94)
          const baseName = safeFilename(item.file.name.replace(/\.[^.]+$/, ''))
          const sizeSuffix = selectedSizePreset.id === 'original' ? '' : `-${selectedSizePreset.id}`
          const output = new File([blob], `${baseName}${sizeSuffix}-branded.${outputExtension(blob)}`, { type: blob.type })
          const outputUrl = URL.createObjectURL(output)
          successCount += 1

          setItems((current) => current.map((entry) => {
            if (entry.id !== item.id) return entry
            if (entry.outputUrl) URL.revokeObjectURL(entry.outputUrl)
            return { ...entry, output, outputUrl, error: '' }
          }))
        } catch (error) {
          console.error(`Could not process ${item.file.name}:`, error)
          errorCount += 1
          if (item.outputUrl) URL.revokeObjectURL(item.outputUrl)
          setItems((current) => current.map((entry) => entry.id === item.id
            ? { ...entry, output: null, outputUrl: '', error: error.message || 'This image could not be processed.' }
            : entry))
        } finally {
          if (photoUrl) URL.revokeObjectURL(photoUrl)
          setProgress((current) => ({ ...current, done: current.done + 1 }))
        }
      }

      setNotice(
        successCount > 0
          ? `Batch finished: ${successCount} photo${successCount === 1 ? '' : 's'} ready${errorCount ? `; ${errorCount} could not be processed` : ''}.`
          : `No photos could be processed. Check the per-photo errors and try again.`,
      )
    } catch (error) {
      console.error('Could not load the selected logos:', error)
      setNotice(error.message || 'A selected logo could not be opened. Please choose another image.')
    } finally {
      setProcessing(false)
    }
  }

  async function downloadAll() {
    const successfulItems = items.filter((item) => item.output)
    if (successfulItems.length === 0) return

    try {
      const zip = new JSZip()
      const filenameCounts = new Map()

      successfulItems.forEach((item) => {
        const filename = item.output.name
        const count = filenameCounts.get(filename) ?? 0
        filenameCounts.set(filename, count + 1)
        const uniqueName = count === 0
          ? filename
          : `${filename.replace(/(\.[^.]+)$/, `-${count + 1}$1`)}`
        zip.file(uniqueName, item.output)
      })

      const archive = await zip.generateAsync({ type: 'blob' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(archive)
      link.href = url
      link.download = `branded-${sizePresetId}-photos.zip`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      console.error('Could not create the ZIP download:', error)
      setNotice('The photos were processed, but the ZIP could not be created. Try downloading them individually.')
    }
  }

  function downloadOne(item) {
    if (!item.outputUrl) return
    const link = document.createElement('a')
    link.href = item.outputUrl
    link.download = item.output.name
    link.click()
  }

  function formatBytes(bytes) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function clearPhotos() {
    if (processing) return
    items.forEach((item) => {
      URL.revokeObjectURL(item.preview)
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl)
    })
    setItems([])
    setSelectedId(null)
    setNotice('')
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Framecraft home">
          <span className="brand-mark"><Icon name="image" size={19} /></span>
          <span>frame<span className="brand-light">craft</span></span>
        </a>
        <div className="topbar-center">
          <span className="status-dot" />
          <span>Private workspace</span>
        </div>
        <span className="help-label">Batch editor</span>
      </header>

      <div className="studio-layout">
        <aside className="settings-panel">
          <div className="eyebrow"><span className="eyebrow-line" />BATCH IMAGE STUDIO</div>
          <h1>Make every photo<br />feel like <em>yours.</em></h1>
          <p className="intro-copy">Add your logos and a signature footer to a whole event&apos;s worth of photos in one go.</p>

          <section className="control-section upload-section" aria-labelledby="photos-heading">
            <div className="section-heading">
              <span className="section-number">01</span>
              <h2 id="photos-heading">Your photos</h2>
              {items.length > 0 && <span className="count-pill">{items.length} added</span>}
              {items.length > 0 && (
                <button className="clear-batch" type="button" onClick={clearPhotos} disabled={processing}>Clear</button>
              )}
            </div>

            <button
              type="button"
              className={`drop-zone ${dragging ? 'is-dragging' : ''}`}
              disabled={processing}
              onClick={() => photoInputRef.current?.click()}
              onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setDragging(false)
                addFiles(event.dataTransfer.files)
              }}
            >
              <span className="upload-icon"><Icon name="upload" size={20} /></span>
              <span className="drop-copy"><strong>Drop photos here</strong><small>or <span>browse files</span> to upload</small></span>
              <span className="file-hint">JPG, PNG, WEBP</span>
            </button>
            <input
              ref={photoInputRef}
              className="visually-hidden"
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => {
                addFiles(event.target.files)
                event.target.value = ''
              }}
            />

            {items.length > 0 && (
              <div className="photo-list">
                {items.map((item) => (
                  <div className={`photo-row ${selectedItem?.id === item.id ? 'is-selected' : ''}`} key={item.id}>
                    <button className="photo-select" type="button" disabled={processing} onClick={() => setSelectedId(item.id)}>
                      <img src={item.preview} alt="" />
                      <span className="photo-file-info">
                        <strong title={item.file.name}>{item.file.name}</strong>
                        <small>{item.error ? 'Couldn’t process' : item.output ? 'Ready to download' : formatBytes(item.file.size)}</small>
                      </span>
                    </button>
                    {item.output ? (
                      <button className="icon-button" type="button" disabled={processing} onClick={() => downloadOne(item)} aria-label={`Download ${item.output.name}`}>
                        <Icon name="download" size={16} />
                      </button>
                    ) : item.error ? (
                      <>
                        <span className="file-error" title={item.error}>!</span>
                        <button className="icon-button remove-button" type="button" disabled={processing} onClick={() => removeItem(item.id)} aria-label={`Remove ${item.file.name}`}>
                          <Icon name="close" size={16} />
                        </button>
                      </>
                    ) : (
                      <button className="icon-button remove-button" type="button" disabled={processing} onClick={() => removeItem(item.id)} aria-label={`Remove ${item.file.name}`}>
                        <Icon name="close" size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="control-section brand-section" aria-labelledby="brand-heading">
            <div className="section-heading">
              <span className="section-number">02</span>
              <h2 id="brand-heading">Your brand</h2>
            </div>
            <button className={`logo-picker ${logoFiles.length ? 'has-logo' : ''}`} type="button" disabled={processing} onClick={() => logoInputRef.current?.click()}>
              {logoUrls.length ? (
                <span className="logo-thumb-list">
                  {logoUrls.slice(0, 3).map((url, index) => (
                    <span className="logo-thumbnail" key={url}><img src={url} alt={`Logo ${index + 1}`} /></span>
                  ))}
                  {logoUrls.length > 3 && <span className="logo-extra">+{logoUrls.length - 3}</span>}
                </span>
              ) : (
                <span className="logo-placeholder"><Icon name="image" size={18} /></span>
              )}
              <span className="logo-copy">
                <strong>{logoFiles.length === 1 ? logoFiles[0].name : logoFiles.length ? `${logoFiles.length} logos selected` : 'Upload your logos'}</strong>
                <small>{logoFiles.length ? 'Click to replace · transparent PNG works best' : 'Select one or more transparent PNGs'}</small>
              </span>
              <Icon name="chevron" size={17} />
            </button>
            <input
              ref={logoInputRef}
              className="visually-hidden"
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => {
                chooseLogos(event.target.files)
                event.target.value = ''
              }}
            />
            {logoUrls.length > 0 && (
              <div className="compact-controls">
                <label className="range-control">
                  <span>Logo size <strong>{settings.logoSize}%</strong></span>
                  <input type="range" min="6" max="30" value={settings.logoSize} disabled={processing} onChange={(event) => updateSetting('logoSize', Number(event.target.value))} />
                </label>
                <div className="segmented-control" aria-label="Logo position">
                  <button type="button" disabled={processing} className={settings.logoX === 0 && settings.logoY === 0 ? 'active' : ''} onClick={() => updateLogoPosition(0, 0)}>Top left</button>
                  <button type="button" disabled={processing} className={settings.logoX === 50 && settings.logoY === 0 ? 'active' : ''} onClick={() => updateLogoPosition(50, 0)}>Top center</button>
                  <button type="button" disabled={processing} className={settings.logoX === 100 && settings.logoY === 0 ? 'active' : ''} onClick={() => updateLogoPosition(100, 0)}>Top right</button>
                </div>
                <p className="logo-placement-hint">Drag the logo row in the preview to place it.</p>
              </div>
            )}
          </section>

          <section className="control-section footer-section" aria-labelledby="footer-heading">
            <div className="section-heading">
              <span className="section-number">03</span>
              <h2 id="footer-heading">Signature footer</h2>
            </div>
            <label className="field-label" htmlFor="footer-text">Footer text</label>
            <textarea
              id="footer-text"
              className="footer-input"
              rows="2"
              maxLength="160"
              disabled={processing}
              value={settings.footerText}
              onChange={(event) => updateSetting('footerText', event.target.value)}
              placeholder="Your organization · your message"
            />
            <label className="range-control footer-range">
              <span>Footer height <strong>{settings.footerHeight}%</strong></span>
              <input type="range" min="6" max="18" value={settings.footerHeight} disabled={processing} onChange={(event) => updateSetting('footerHeight', Number(event.target.value))} />
            </label>
            <label className="range-control footer-range">
              <span>Band opacity <strong>{settings.footerOpacity}%</strong></span>
              <input type="range" min="25" max="100" value={settings.footerOpacity} disabled={processing} onChange={(event) => updateSetting('footerOpacity', Number(event.target.value))} />
            </label>
            <div className="color-row">
              <label className="color-control">
                <input type="color" disabled={processing} value={settings.footerColor} onChange={(event) => updateSetting('footerColor', event.target.value)} />
                <span>Band</span>
              </label>
              <label className="color-control">
                <input type="color" disabled={processing} value={settings.textColor} onChange={(event) => updateSetting('textColor', event.target.value)} />
                <span>Text</span>
              </label>
              <div className="alignment-control" aria-label="Footer alignment">
                {['left', 'center', 'right'].map((align) => (
                  <button key={align} disabled={processing} className={settings.footerAlign === align ? 'active' : ''} type="button" onClick={() => updateSetting('footerAlign', align)} aria-label={`Align footer ${align}`}>
                    {align === 'left' ? '≡' : align === 'center' ? '☰' : '≡'}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="control-section size-section" aria-labelledby="size-heading">
            <div className="section-heading">
              <span className="section-number">04</span>
              <h2 id="size-heading">Social media size</h2>
            </div>
            <label className="field-label" htmlFor="size-preset">Export dimensions</label>
            <select
              id="size-preset"
              className="size-select"
              disabled={processing}
              value={sizePresetId}
              onChange={(event) => changeSizePreset(event.target.value)}
            >
              {sizePresets.map((preset) => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
            </select>
            {sizePresetId !== 'original' && (
              <>
                <label className="field-label resize-mode-label" htmlFor="resize-mode">When the photo shape differs</label>
                <select
                  id="resize-mode"
                  className="size-select"
                  disabled={processing}
                  value={resizeMode}
                  onChange={(event) => changeResizeMode(event.target.value)}
                >
                  <option value="crop">Fill frame (center crop)</option>
                  <option value="fit">Fit whole photo (white space)</option>
                </select>
              </>
            )}
            <p className="size-hint">
              {sizePresetId !== 'original' && resizeMode === 'crop'
                ? 'Drag each photo in the preview to choose its crop. Every export keeps the selected dimensions.'
                : 'Every photo in this batch will use the selected dimensions.'}
            </p>
          </section>

          <div className="process-area">
            {processing && (
              <div className="progress-area">
                <div className="progress-label"><span>Finishing your photos</span><strong>{progress.done} / {progress.total}</strong></div>
                <div className="progress-track"><span style={{ width: `${progress.total ? progress.done / progress.total * 100 : 0}%` }} /></div>
              </div>
            )}
            <button className="process-button" type="button" disabled={logoUrls.length === 0 || items.length === 0 || processing} onClick={processPhotos}>
              <Icon name={processing ? 'sparkles' : 'sparkles'} size={18} />
              {processing ? `Processing ${progress.done} of ${progress.total}…` : 'Brand & resize all photos'}
              {!processing && <span className="button-shortcut">{items.length || '—'}</span>}
            </button>
            {logoUrls.length === 0 && <p className="button-hint">Upload one or more logos to start your batch</p>}
            {notice && <p className={`notice ${notice.startsWith('Batch finished') ? 'notice-success' : ''}`} role="status">{notice}</p>}
            {failedCount > 0 && <p className="error-summary">{failedCount} photo{failedCount === 1 ? '' : 's'} failed. Your other photos are still available.</p>}
            {completedCount > 0 && (
              <div className="download-row">
                <button className="download-button" type="button" onClick={downloadAll}>
                  <Icon name="download" size={17} /> Download all <span>{completedCount}</span>
                </button>
                <label className="format-select">
                  <span className="visually-hidden">Output format</span>
                  <select disabled={processing} value={format} onChange={(event) => changeFormat(event.target.value)}>
                    <option value="image/jpeg">JPG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WEBP</option>
                  </select>
                </label>
              </div>
            )}
          </div>

          <div className="privacy-note"><Icon name="shield" size={17} /><span>Your photos stay on this device. Nothing is uploaded.</span></div>
        </aside>

        <section className="preview-panel" aria-label="Photo preview">
          <div className="preview-topline">
            <div>
              <span className="preview-kicker">LIVE PREVIEW</span>
              <h2>{selectedItem ? 'Looking good.' : 'Your canvas awaits.'}</h2>
            </div>
            {selectedItem && <span className="preview-file"><Icon name="image" size={15} />{selectedItem.file.name}</span>}
          </div>

          <div
            className={`preview-stage ${!selectedItem ? 'empty-stage' : ''}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              addFiles(event.dataTransfer.files)
            }}
          >
            {selectedItem ? (
              <div
                key={`${selectedItem.id}-${sizePresetId}-${resizeMode}`}
                className={`preview-frame ${isCropMode && !selectedItem.output ? 'is-crop-adjustable' : ''}`}
                style={{
                  aspectRatio: selectedSizePreset.width
                    ? `${selectedSizePreset.width} / ${selectedSizePreset.height}`
                    : '4 / 3',
                  maxWidth: selectedSizePreset.width
                    ? `${Math.min(500, 500 * selectedSizePreset.width / selectedSizePreset.height)}px`
                    : '500px',
                }}
              >
                <img
                  src={selectedItem.outputUrl || selectedItem.preview}
                  alt={`Preview of ${selectedItem.file.name}`}
                  style={{
                    objectFit: sizePresetId === 'original' || resizeMode === 'fit' ? 'contain' : 'cover',
                    objectPosition: `${isCropMode ? selectedItem.cropX : 50}% ${isCropMode ? selectedItem.cropY : 50}%`,
                  }}
                  onPointerDown={startCropDrag}
                  onPointerMove={moveCrop}
                  onPointerUp={endCropDrag}
                  onPointerCancel={endCropDrag}
                  onLoad={(event) => {
                    const { naturalWidth, naturalHeight } = event.currentTarget
                    const frame = event.currentTarget.parentElement
                    if (sizePresetId === 'original') {
                      frame.style.aspectRatio = `${naturalWidth} / ${naturalHeight}`
                      frame.style.maxWidth = `${Math.min(500, 500 * naturalWidth / naturalHeight)}px`
                    }
                  }}
                />
                {!selectedItem.output && logoUrls.length > 0 && (
                  <div
                    className="preview-logo-strip"
                    style={{
                      width: `${logoRowWidth}%`,
                      left: `${logoRowLeft}%`,
                      top: `${logoRowTop}%`,
                      gap: `${Math.min(1.5, logoRowWidth / (2 * logoUrls.length))}%`,
                      opacity: settings.logoOpacity / 100,
                    }}
                    onPointerDown={startLogoDrag}
                    onPointerMove={moveLogo}
                    onPointerUp={endLogoDrag}
                    onPointerCancel={endLogoDrag}
                  >
                    {logoUrls.map((url) => <img src={url} alt="" draggable="false" key={url} />)}
                  </div>
                )}
                {!selectedItem.output && settings.footerText.trim() && (
                  <div
                    className={`preview-footer align-${settings.footerAlign}`}
                    style={{
                      height: `${settings.footerHeight}%`,
                      backgroundColor: colorWithOpacity(settings.footerColor, settings.footerOpacity / 100),
                      color: settings.textColor,
                    }}
                  >
                    <span>{settings.footerText}</span>
                  </div>
                )}
                {selectedItem.output && <span className="preview-complete"><Icon name="check" size={15} /> Branded</span>}
              </div>
            ) : (
              <button className="empty-prompt" type="button" onClick={() => photoInputRef.current?.click()}>
                <span className="empty-icon"><Icon name="image" size={27} /></span>
                <strong>Your photos will appear here</strong>
                <span>Add a few images to see the logo and footer in action.</span>
                <span className="empty-upload">Choose photos <Icon name="chevron" size={15} /></span>
              </button>
            )}
          </div>

          <div className="preview-footerline">
            <div className="preview-dots" aria-label="Select a photo">
              {items.slice(0, 8).map((item) => (
                <button
                  className={`preview-dot ${selectedItem?.id === item.id ? 'active' : ''}`}
                  type="button"
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  aria-label={`Preview ${item.file.name}`}
                >
                  <img src={item.preview} alt="" />
                  {item.output && <span><Icon name="check" size={10} /></span>}
                </button>
              ))}
              {items.length > 8 && <span className="more-photos">+{items.length - 8}</span>}
            </div>
            <div className="preview-actions">
              {selectedItem && logoUrls.length > 0 && selectedItem.output && (
                <button className="crop-action" type="button" disabled={processing} onClick={editLogoPosition}>Adjust logo</button>
              )}
              {selectedItem && isCropMode && (
                selectedItem.output ? (
                  <button className="crop-action" type="button" disabled={processing} onClick={editSelectedCrop}>Adjust crop</button>
                ) : (
                  <button className="crop-action" type="button" disabled={processing} onClick={resetCrop}>Center crop</button>
                )
              )}
              <span className="preview-count">{items.length ? `${items.length} photo${items.length === 1 ? '' : 's'} in batch` : 'Ready when you are'}</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

export default App
