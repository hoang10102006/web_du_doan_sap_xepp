'use strict'
const predictionPage = (() => {
  const MAX = 100000
  const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 6 })
  let busy = false,
    revision = 0,
    previewTimer,
    controller,
    last = null,
    rows = [],
    batch = false
  let singleText = $('array').value,
    multipleText = [
      [3, 2, 7, 1, 9, 6, 3, 0],
      Array.from({ length: 400 }, (_, i) => i - 199),
      Array.from({ length: 960 }, (_, i) => ((i * 347) % 1009) - 500),
      Array.from({ length: 4000 }, (_, i) => i / 10),
    ]
      .map((a) => JSON.stringify(a))
      .join('\n')
  let selected = new Set(),
    ready = false,
    chosenIndex = 0,
    featureGroup = 'all'
  const scoreText = (v) => (v > 0 && v < 0.00005 ? '<0,01%' : v > 0.99995 && v < 1 ? '>99,99%' : pct(v))
  function showError(s) {
    $('inputError').hidden = !s
    $('inputError').textContent = s || ''
  }
  function invalidate() {
    revision++
    if (busy) controller?.abort()
    busy = false
    last = null
    $('results').hidden = true
    $('oneResult').replaceChildren()
    $('batchSummary').replaceChildren()
    $('featureRows').replaceChildren()
    $('copyStatus').textContent = ''
    showError('')
    syncSelection()
  }
  function saveSelectionUrl() {
    if (location.hash.startsWith('#du-doan'))
      history.replaceState(
        null,
        '',
        selected.size === runs.length
          ? '#du-doan/all'
          : '#du-doan' + (selected.size ? '/' + [...selected].join(',') : ''),
      )
  }
  function getSelection() {
    return runs.filter((r) => selected.has(r.id))
  }
  function syncSelection() {
    const n = selected.size
    $('selectionCount').textContent = n + ' / 12 đã chọn'
    document
      .querySelectorAll('[data-run]')
      .forEach((b) => b.setAttribute('aria-pressed', String(selected.has(b.dataset.run))))
    $('predict').disabled = !n || busy
    $('predict').innerHTML = busy
      ? 'Đang phân tích…'
      : n
        ? `Dự đoán với ${n} mô hình ${icon('right', 17)}`
        : 'Hãy chọn mô hình'
  }
  function setSelection(ids) {
    selected = new Set(ids)
    saveSelectionUrl()
    invalidate()
  }
  function toggleList(items) {
    const remove = items.every((r) => selected.has(r.id))
    for (const r of items) selected[remove ? 'delete' : 'add'](r.id)
    saveSelectionUrl()
    invalidate()
  }
  function createGrid() {
    const widths = [64, 32, 16]
    let html = `<small>Bộ dữ liệu</small>${widths.map((w) => `<button class="headerSelect" data-col="${w}" aria-label="Chọn nhóm ${w} và ${w / 2}">${w} → ${w / 2}</button>`).join('')}`
    for (const [s, cols] of Object.entries(report.sets)) {
      html += `<button class="headerSelect" data-letter="${s}" aria-label="Chọn cả bộ ${s}"><b>${s}</b><small>${cols.length} cột</small></button>`
      for (const r of runs.filter((x) => x.dataset === s)) {
        html += `<button class="pickModel" data-run="${r.id}" aria-label="Chọn mô hình ${shortName(r)}" title="Bộ ${s} · ${chain(r)} · ${num(r.parameters)} tham số"><i>${icon('check', 12)}</i><b>${shortName(r)}</b><small>${num(r.parameters)} tham số</small></button>`
      }
    }
    $('modelGrid').innerHTML = html
    $('modelGrid').onclick = (e) => {
      const b = e.target.closest('button')
      if (!b) return
      if (b.dataset.run) toggleList([runBy(b.dataset.run)])
      if (b.dataset.col) toggleList(runs.filter((r) => r.architecture[1] === +b.dataset.col))
      if (b.dataset.letter) toggleList(runs.filter((r) => r.dataset === b.dataset.letter))
    }
    $('allModels').onclick = () => setSelection(runs.map((r) => r.id))
    $('defaultModel').onclick = () => setSelection([report.default])
    $('noneModels').onclick = () => setSelection([])
    ready = true
  }
  function parseLine(line) {
    const s = line.trim()
    if (!s) throw Error('Hãy nhập mảng số.')
    if (s[0] === '[') {
      try {
        return JSON.parse(s)
      } catch {
        throw Error('Mảng JSON không đúng cú pháp.')
      }
    }
    const parts = s.split(/[\s,;]+/).filter(Boolean)
    if (!parts.every((v) => /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v)))
      throw Error('Chỉ nhập số, dùng dấu chấm cho phần thập phân.')
    return parts.map(Number)
  }
  function parseRows(text, multiple) {
    let t = text.trim()
    if (!t) throw Error('Hãy nhập mảng số.')
    if (t.length > 5000000) throw Error('Nội dung mảng quá dài.')
    let data
    if (t[0] === '{') {
      let obj
      try {
        obj = JSON.parse(t)
      } catch {
        throw Error('Tệp JSON không đúng cú pháp.')
      }
      if (Array.isArray(obj.arrays) && !('array' in obj)) data = obj.arrays
      else if (Array.isArray(obj.array) && !('arrays' in obj)) data = [obj.array]
      else throw Error('JSON cần đúng một trường array hoặc arrays.')
    } else if (/^\[\s*\[/.test(t)) {
      try {
        data = JSON.parse(t)
      } catch {
        throw Error('Kiểm tra dấu phẩy giữa các mảng trong JSON.')
      }
    } else if (multiple) {
      const lines = t.split(/\r?\n/).filter((l) => l.trim())
      if (lines.length > 100) throw Error('Tối đa 100 mảng mỗi lần.')
      data = lines.map((line, i) => {
        try {
          return parseLine(line)
        } catch (e) {
          throw Error('Mảng ' + (i + 1) + ' · ' + e.message)
        }
      })
    } else data = [parseLine(t)]
    if (!Array.isArray(data) || !data.length || data.length > 100) throw Error('Cần từ 1 đến 100 mảng.')
    if (data.length > 1 && !multiple) throw Error('Dữ liệu có nhiều mảng. Hãy chọn “Nhiều mảng”.')
    let size = 0
    for (const [i, a] of data.entries()) {
      if (!Array.isArray(a) || !a.every(Number.isFinite))
        throw Error('Mảng ' + (i + 1) + ' chỉ nhận số thực hữu hạn một chiều.')
      if (a.length < 2) throw Error('Mảng ' + (i + 1) + ' cần ít nhất hai phần tử.')
      size += a.length
      if (size > MAX) throw Error('Tổng số phần tử vượt 100.000.')
    }
    return data
  }
  function note() {
    $('singleMode').setAttribute('aria-pressed', String(!batch))
    $('batchMode').setAttribute('aria-pressed', String(batch))
    $('arrayLabel').textContent = batch ? 'Các mảng đầu vào' : 'Nội dung mảng'
    $('arrayHelp').textContent = batch
      ? 'Mỗi dòng là một mảng, tối đa 100 mảng. Có thể nhập JSON dạng [[3,1],[2,4]].'
      : 'Phân cách bằng dấu phẩy, chấm phẩy hoặc khoảng trắng. Dùng dấu chấm cho số thập phân.'
    $('generate').innerHTML = icon('refresh', 16) + (batch ? 'Thêm mảng' : 'Tạo mảng')
  }
  function changeMode(next) {
    if (next === batch) return
    if (batch) multipleText = $('array').value
    else {
      singleText = $('array').value
      if (/^\s*\[\s*\[/.test(singleText) || /^\s*\{[\s\S]*"arrays"\s*:/.test(singleText))
        multipleText = singleText
    }
    batch = next
    note()
    setArray(batch ? multipleText : singleText)
  }
  $('singleMode').onclick = () => changeMode(false)
  $('batchMode').onclick = () => changeMode(true)
  function preview() {
    try {
      rows = parseRows($('array').value, batch)
      const i = Math.min(+$('previewIndex').value || 0, rows.length - 1)
      $('count').textContent =
        (batch ? rows.length + ' mảng · ' : '') + num(dotCount(rows.map((a) => a.length))) + ' phần tử'
      $('previewIndex').innerHTML = opt(
        rows.map((r, j) => [j, 'Mảng ' + (j + 1)]),
        i,
      )
      $('previewIndex').hidden = rows.length <= 1
      draw(rows[i])
    } catch {
      rows = []
      $('count').textContent = $('array').value.trim() ? 'Chưa hợp lệ' : '0 phần tử'
      $('previewIndex').hidden = true
      draw([])
    }
  }
  $('previewIndex').onchange = () => {
    const i = +$('previewIndex').value
    if (last) renderRow(i)
    else if (rows.length) draw(rows[i])
  }
  function setArray(text) {
    $('array').value = text
    clearTimeout(previewTimer)
    invalidate()
    preview()
  }
  $('array').oninput = () => {
    invalidate()
    clearTimeout(previewTimer)
    previewTimer = setTimeout(preview, 130)
  }
  $('clear').onclick = () => {
    setArray('')
    $('array').focus()
  }
  $('upload').onclick = () => $('file').click()
  $('file').onchange = async () => {
    const f = $('file').files[0]
    if (!f) return
    const rev = revision
    try {
      if (f.size > 3000000) throw Error('Tệp vượt quá 3 MB.')
      const text = (await f.text()).replace(/^\uFEFF/, '').trim()
      if (rev !== revision) return
      const multi = batch || /^\[\s*\[/.test(text) || /^\s*\{[\s\S]*"arrays"\s*:/.test(text)
      const parsed = parseRows(text, multi)
      if (multi !== batch) changeMode(multi)
      setArray(parsed.map((a) => JSON.stringify(a)).join('\n'))
    } catch (e) {
      showError(e.message)
    } finally {
      $('file').value = ''
    }
  }
  function draw(a) {
    const svg = $('plot')
    svg.replaceChildren()
    if (!a.length) {
      $('plotLabel').textContent = 'Không có dữ liệu'
      return
    }
    let n = Math.min(125, a.length),
      sample = Array.from({ length: n }, (_, i) => a[Math.round((i * (a.length - 1)) / Math.max(1, n - 1))])
    let scale = 0
    for (const v of sample) scale = Math.max(scale, Math.abs(v))
    scale = scale || 1
    let vals = sample.map((x) => x / scale)
    let min = Math.min(0, ...vals),
      max = Math.max(0, ...vals)
    if (max === min) {
      max = 1
      min = -1
    }
    const y = (x) => 6 + (80 * (max - x)) / (max - min),
      zero = y(0)
    const ns = 'http://www.w3.org/2000/svg'
    function el(name, attrs) {
      let e = document.createElementNS(ns, name)
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
      svg.append(e)
    }
    el('line', { x1: 0, x2: 500, y1: zero, y2: zero, stroke: '#b6c6d5', 'stroke-width': 1 })
    let w = 500 / n
    vals.forEach((v, i) =>
      el('rect', {
        x: i * w + w * 0.09,
        y: Math.min(y(v), zero),
        width: Math.max(0.7, w * 0.82),
        height: Math.max(1, Math.abs(y(v) - zero)),
        rx: Math.min(2, w * 0.15),
        fill: v < 0 ? '#8f86de' : '#0ba999',
      }),
    )
    $('plotLabel').textContent = n < a.length ? `Lấy mẫu ${n}/${a.length} điểm` : `${n} phần tử`
  }
  $('generate').onclick = () => {
    let n = Number($('size').value)
    if (!Number.isInteger(n) || n < 2 || n > MAX) {
      showError('Kích thước mẫu phải là số nguyên từ 2 đến 100.000.')
      return
    }
    let rand = () => Math.floor(Math.random() * 2001) - 1000,
      a = Array.from({ length: n }, rand)
    switch ($('pattern').value) {
      case 'asc':
        a.sort((x, y) => x - y)
        break
      case 'desc':
        a.sort((x, y) => y - x)
        break
      case 'near':
        a.sort((x, y) => x - y)
        for (let k = 0; k < Math.ceil(n * 0.03); k++) {
          let i = Math.floor(Math.random() * n),
            j = Math.floor(Math.random() * n)
          ;[a[i], a[j]] = [a[j], a[i]]
        }
        break
      case 'dup': {
        let pool = Array.from({ length: 5 }, rand)
        a = a.map(() => pool[Math.floor(Math.random() * 5)])
        break
      }
      case 'equal':
        a.fill(7)
        break
      case 'zigzag':
        a.sort((x, y) => x - y)
        {
          let b = [],
            l = 0,
            r = n - 1
          while (l <= r) {
            b.push(a[l++])
            if (l <= r) b.push(a[r--])
          }
          a = b
        }
        break
    }
    try {
      const existing = batch && $('array').value.trim() ? parseRows($('array').value, true) : []
      if (existing.length >= 100 || dotCount(existing.map((r) => r.length)) + a.length > MAX)
        throw Error('Tổng tối đa 100 mảng và 100.000 số. Hãy giảm kích thước mẫu.')
      setArray([...existing, a].map((t) => JSON.stringify(t)).join('\n'))
      if (batch) {
        $('previewIndex').value = String(existing.length)
        draw(a)
      }
    } catch (e) {
      showError(e.message)
    }
  }
  function csv(name, rows) {
    const quote = (v) => '"' + String(v).replaceAll('"', '""') + '"'
    saveFile(
      'smart-sort-' + name + '.csv',
      '\uFEFF' + rows.map((row) => row.map(quote).join(',')).join('\r\n') + '\r\n',
    )
  }
  function consensus(d) {
    if (d.majority) return labels[d.majority]
    const max = Math.max(...Object.values(d.votes))
    return Object.values(d.votes).filter((v) => v === max).length > 1 ? 'Đồng phiếu' : 'Chưa có đa số'
  }
  function smallSummary(d) {
    const m = d.predictions.length
    return `<div class="votehero"><div><small>${m === 1 ? 'Thuật toán đề xuất' : 'Kết quả biểu quyết'}</small>
      <h2 id="winnerName">${consensus(d)}</h2>
      <span>${m === 1 ? esc(scoreText(d.predictions[0].confidence)) + ' · Điểm Softmax cao nhất' : d.majority ? d.votes[d.majority] + ' / ' + m + ' mô hình chọn cùng thuật toán' : 'Không nhãn nào nhận trên 50% số phiếu'}</span><button class="voteLink" id="jumpToFeatures">Xem đặc trưng ${icon('down', 15)}</button></div>
      <div class="voteLegend">${keys.map((k, i) => `<div>${dot(i)}<span>${labels[k]}</span><div class="track"><div class="fill" style="background:${colors[i]};width:${(m === 1 ? d.predictions[0].probabilities[k] : d.votes[k] / m) * 100}%"></div></div><b>${m === 1 ? esc(scoreText(d.predictions[0].probabilities[k])) : d.votes[k] + ' / ' + m}</b></div>`).join('')}</div>
      </div>`
  }
  function featuresFor(d) {
    const used = [...new Set(d.predictions.map((p) => p.dataset))]
    const group = featureGroup
    const q = norm($('findFeature').value)
    const cols = group === 'all' ? report.sets.A : report.sets[group]
    const scoped = cols.filter((k) => !q || norm([k, ...features[k]].join(' ')).includes(q))
    const body = scoped
      .map((k) => {
        const f = d.features[k],
          m = d.predictions.find((p) => Object.hasOwn(p.scaled, k)),
          z = m?.scaled[k]
        const owner = used.filter((s) => report.sets[s].includes(k))
        const label = owner.length
          ? owner.map((s) => `<b class="owner">${s}</b>`).join('')
          : '<small>Không dùng</small>'
        const width = Math.min(50, (Math.abs(z || 0) * 50) / 3)
        return `<div class="featureLine">
        <div class="featTitle"><b>${k}</b><small>${features[k][0]}</small></div>
        <div class="raw" title="${f}"><small>Giá trị gốc</small><b>${num(f, 7)}</b></div>
        <div class="zscore" title="${z ?? 'Không dùng'}"><small>Z-score</small><b>${z === undefined ? '—' : num(z, 5)}</b><div class="axis"><i style="left:${z < 0 ? 50 - width : 50}%;width:${width}%;background:${z < 0 ? colors[1] : colors[0]}"></i></div></div>
        <div class="owners">${label}</div>
        <div class="meaning">${esc(features[k][1])}</div>
        ${ib('chart', 'Phân phối ' + k, `data-chart="dp_${k}"`)}
      </div>`
      })
      .join('')
    $('featHint').textContent =
      'Mảng ' +
      (chosenIndex + 1) +
      ' · ' +
      scoped.length +
      ' / ' +
      cols.length +
      ' đặc trưng. Màu tím cho giá trị dưới trung bình train, xanh cho giá trị trên trung bình. Thanh hiển thị giới hạn ±3σ.'
    $('featureRows').innerHTML = body
      ? `<div class="featHeader"><span>Tên và ý nghĩa</span><span>Giá trị gốc</span><span>Z-score</span><span>Bộ dùng</span><span>Cách tính</span><span></span></div>${body}`
      : '<div class="loading">Không tìm thấy cột phù hợp.</div>'
  }
  function renderRow(index) {
    const d = last.results[index]
    chosenIndex = index
    $('previewIndex').value = String(index)
    draw(last.inputs[index])
    const rowsHTML = d.predictions
      .map((p) => {
        const r = runBy(p.model)
        return `<div class="scoreLine">
        <a class="link" href="${modelHref(r)}">${shortName(r)} ${icon('outside', 14)}</a>
        <span>${tag(keys.indexOf(p.algorithm))}</span>
        <div class="probStack" aria-label="Phân bố điểm Softmax">${keys.map((k, i) => `<i style="background:${colors[i]};width:${100 * p.probabilities[k]}%" title="${names[i]} · ${pct(p.probabilities[k], 5)}"></i>`).join('')}</div>
        ${keys.map((k, i) => `<span title="${p.probabilities[k]}" class="probValue ${k === p.algorithm ? 'high' : ''}"><small>${dot(i)}${names[i]}</small>${esc(scoreText(p.probabilities[k]))}</span>`).join('')}
      </div>`
      })
      .join('')
    $('oneResult').innerHTML =
      smallSummary(d) +
      (d.warnings.length ? `<div class="notice" id="warnings">${esc(d.warnings.join(' '))}</div>` : '') +
      block(
        'Điểm Softmax theo mô hình',
        `<div class="scoreHead"><span>Mô hình</span><span>Đề xuất</span><span>Phân bố điểm</span>${names.map((n, i) => `<span>${dot(i)}${n}</span>`).join('')}</div>${rowsHTML}
        <div class="resultfoot"><span>${num(d.array_size)} phần tử · ${d.predictions.length} mô hình · ${num(d.inference_ms, 3)} ms</span><button class="textbtn" id="seeFeatures">Xem đặc trưng ${icon('down', 15)}</button></div>
        <p class="meta">Thời gian chỉ tính trích xuất và suy luận ở máy chủ. Điểm Softmax thể hiện mức ưu tiên của từng mô hình. ${d.predictions.length > 1 ? 'Mỗi mô hình có một phiếu. Chỉ kết luận theo đa số khi một nhãn được hơn nửa số phiếu. ' : ''}Cần đo thời gian chạy thực tế để xác nhận thuật toán nhanh nhất.</p>`,
      )
    $('jumpToFeatures').onclick = $('seeFeatures').onclick = () =>
      $('featurePanel').scrollIntoView({ block: 'start' })
    const used = [...new Set(d.predictions.map((p) => p.dataset))]
    $('featureTabs').innerHTML = ['all', ...used]
      .map(
        (s) =>
          `<button aria-pressed="${s === featureGroup}" data-group="${s}">${s === 'all' ? 'Tất cả · 20' : s + ' · ' + report.sets[s].length}</button>`,
      )
      .join('')
    $('featureTabs').onclick = (e) => {
      const b = e.target.closest('[data-group]')
      if (!b) return
      featureGroup = b.dataset.group
      for (const el of $('featureTabs').children) el.setAttribute('aria-pressed', String(el === b))
      featuresFor(d)
    }
    $('findFeature').oninput = () => featuresFor(d)
    featuresFor(d)
    if ($('activeRow')) $('activeRow').value = String(index)
    $('batchSummary')
      .querySelectorAll('[data-result-index]')
      .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.resultIndex === index)))
  }
  function render(data) {
    last = data
    featureGroup = 'all'
    $('findFeature').value = ''
    $('results').hidden = false
    const rows = data.results
    if (rows.length > 1) {
      $('batchSummary').innerHTML = block(
        'Kết quả ' + rows.length + ' mảng',
        table(
          ['Mảng', 'Số phần tử', ...names.map((n, i) => dot(i) + ' ' + n), 'Kết luận'],
          rows.map((d, i) => [
            `<button data-result-index="${i}" class="textbtn">Mảng ${i + 1} ${icon('eye', 14)}</button>`,
            num(d.array_size),
            ...keys.map((k) => d.votes[k]),
            consensus(d),
          ]),
          'batchList',
        ) +
          '<p class="meta">Các cột thuật toán hiển thị số phiếu. Chọn một mảng để xem điểm Softmax và đặc trưng.</p>',
        `<select id="activeRow" aria-label="Xem kết quả mảng">${opt(
          rows.map((d, i) => [i, 'Mảng ' + (i + 1) + ' · ' + num(d.array_size) + ' số']),
          0,
        )}</select>`,
      )
      $('activeRow').onchange = (e) => renderRow(+e.target.value)
      $('batchSummary')
        .querySelectorAll('[data-result-index]')
        .forEach((b) => (b.onclick = () => renderRow(+b.dataset.resultIndex)))
    } else $('batchSummary').replaceChildren()
    renderRow(0)
    if (!$('predictPage').hidden) $('results').scrollIntoView({ block: 'start' })
  }
  async function predict() {
    if (busy || !selected.size) return
    const ids = getSelection().map((r) => r.id)
    showError('')
    let inputs
    try {
      inputs = parseRows($('array').value, batch)
    } catch (e) {
      showError(e.message)
      $('inputError').scrollIntoView({ block: 'nearest' })
      return
    }
    const body = JSON.stringify({ arrays: inputs, models: ids })
    if (new TextEncoder().encode(body).length > 3000000) {
      showError('Dữ liệu vượt giới hạn 3 MB.')
      return
    }
    clearTimeout(previewTimer)
    preview()
    invalidate()
    const myRevision = revision
    busy = true
    syncSelection()
    const ctrl = new AbortController()
    controller = ctrl
    const timeout = setTimeout(() => ctrl.abort(), 45000)
    try {
      const resp = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: ctrl.signal,
      })
      let data
      try {
        data = await resp.json()
      } catch {
        throw Error('Máy chủ phản hồi không hợp lệ (HTTP ' + resp.status + ').')
      }
      if (!resp.ok) throw Error(data.error || 'Không thể dự đoán.')
      if (myRevision === revision) render({ ...data, inputs, feature_dictionary: features })
    } catch (e) {
      if (myRevision === revision)
        showError(e.name === 'AbortError' ? 'Máy chủ phản hồi quá lâu. Hãy thử lại.' : e.message)
    } finally {
      clearTimeout(timeout)
      if (myRevision === revision) {
        busy = false
        syncSelection()
      }
    }
  }
  $('predict').onclick = predict
  document.addEventListener('keydown', (e) => {
    if (
      !$('predictPage').hidden &&
      !document.querySelector('dialog[open]') &&
      (e.ctrlKey || e.metaKey) &&
      e.key === 'Enter'
    ) {
      e.preventDefault()
      predict()
    }
  })
  $('download').onclick = () => {
    if (last) saveFile('smart-sort-results.json', JSON.stringify(last, null, 2), 'application/json')
  }
  $('scoreCsv').onclick = () => {
    if (!last) return
    const out = [['array', 'n', 'model', 'prediction', ...keys, 'majority', 'total_inference_ms']]
    last.results.forEach((r, i) =>
      r.predictions.forEach((p) =>
        out.push([
          i + 1,
          r.array_size,
          p.model,
          p.algorithm,
          ...keys.map((k) => p.probabilities[k]),
          r.majority || '',
          r.inference_ms,
        ]),
      ),
    )
    csv('predictions', out)
  }
  $('featuresCsv').onclick = () => {
    if (!last) return
    const out = [['array', 'feature', 'meaning', 'formula', 'value', 'z_score', 'datasets', 'models']]
    last.results.forEach((row, i) => {
      for (const k of report.sets.A) {
        const p = row.predictions.filter((m) => Object.hasOwn(m.scaled, k))
        out.push([
          i + 1,
          k,
          ...features[k],
          row.features[k],
          p[0]?.scaled[k] ?? '',
          [...new Set(p.map((m) => m.dataset))].join(' '),
          p.map((m) => m.model).join(' '),
        ])
      }
    })
    csv('features', out)
  }
  $('copy').onclick = async () => {
    if (!last) return
    const text = last.results
      .map((r, i) =>
        [
          'Mảng ' + (i + 1) + ' · ' + consensus(r),
          ...r.predictions.map(
            (p) => shortName(runBy(p.model)) + ' · ' + labels[p.algorithm] + ' · ' + pct(p.confidence),
          ),
        ].join('\n'),
      )
      .join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      $('copyStatus').textContent = 'Đã sao chép kết quả.'
    } catch {
      $('copyStatus').textContent = 'Hãy dùng nút tải JSON để lưu kết quả.'
    }
  }
  note()
  preview()
  fetch('/api/health')
    .then((r) => r.json())
    .then((d) => {
      if (d.status !== 'ok') throw Error()
      $('statusDot').classList.add('ok')
      $('statusText').textContent = d.model_count + ' mô hình sẵn sàng'
    })
    .catch(() => ($('statusText').textContent = 'Chưa kết nối API'))
  return function init(requested) {
    const ids =
      requested === 'all' ? runs.map((r) => r.id) : (requested || '').split(',').filter((id) => runBy(id))
    if (!ready) {
      createGrid()
      setSelection(ids.length ? ids : [report.default])
    } else if (ids.length && (ids.length !== selected.size || ids.some((k) => !selected.has(k))))
      setSelection(ids)
  }
})()
