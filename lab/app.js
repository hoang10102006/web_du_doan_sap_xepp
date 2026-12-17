'use strict'
const $ = (id) => document.getElementById(id)
const pages = {
  'tong-quan': ['Tổng quan', 'grid'],
  'quy-trinh': ['Quy trình', 'route'],
  'du-lieu': ['Dữ liệu', 'database'],
  'bieu-do': ['Biểu đồ', 'chart'],
  'mo-hinh': ['Mô hình', 'net'],
  'du-doan': ['Dự đoán', 'spark'],
}
const icons = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  route:
    'M7 5h9a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h9 M7 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  database:
    'M3.5 5.5a8.5 3.4 0 1 0 17 0 8.5 3.4 0 1 0 -17 0M3.5 5.5v13a8.5 3.4 0 0 0 17 0v-13M3.5 12a8.5 3.4 0 0 0 17 0',
  chart: 'M3 3v18h18M8 16v-5m5 5V4m5 12V8',
  spark: 'M10 3C9 9 8 11 2 12c6 1 7 3 8 9 1-6 3-8 9-9-6-1-8-3-9-9ZM19 2v6m-3-3h6m-2 12v4m-2-2h4',
  layers: 'm12 2 10 5-10 5L2 7 12 2ZM2 12l10 5 10-5M2 17l10 5 10-5',
  cross:
    'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0M13.3 12a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0',
  medal: 'M20 9a8 8 0 1 1-16 0 8 8 0 1 1 16 0M7 15l-1 7 6-3 6 3-1-7M9 9l2 2 4-4',
  net: 'M8 6h8M6 8v8M18 8v8M8 18h8M8 7l8 10M3 3h5v5H3zM16 3h5v5h-5zM3 16h5v5H3zM16 16h5v5h-5z',
  play: 'M6 4.8a1 1 0 0 1 1.55-.83l12 7.2a1 1 0 0 1 0 1.66l-12 7.2A1 1 0 0 1 6 19.2z',
  outside: 'M5 19 19 5M5 5h14v14',
  right: 'M4 12h16m-7-7 7 7-7 7',
  left: 'M20 12H4m7-7-7 7 7 7',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  expand: 'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6',
  fit: 'M3 9h6V3M3 15h6v6M21 9h-6V3m6 12h-6v6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  refresh: 'M20 10a8.3 8.3 0 0 0-14-4L3 9m0-6v6h6M4 14a8.3 8.3 0 0 0 14 4l3-3m0 6v-6h-6',
  copy: 'M8 8h13v13H8zM16 5V3H3v13h2',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.4',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5 5',
  close: 'M5 5l14 14M19 5 5 19',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  table: 'M3 4h18v16H3zM3 9h18M3 14h18M9 4v16M15 4v16',
  columns: 'M3 4h18v16H3zM9 4v16M15 4v16',
  sort: 'M8 20V4L4 8M16 4v16l4-4',
  check: 'M4 12l5 5L20 6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
}
const icon = (key, sz = 18) =>
  `<svg class="icon" aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`
const ib = (key, alt, attrs = '') =>
  `<button class="iconbtn" title="${alt}" aria-label="${alt}" ${attrs}>${icon(key)}</button>`
const link = (url, txt) => `<a href="${url}" class="link">${txt}${icon('right', 16)}</a>`
const labels = { quick_sort: 'Quick Sort', shell_sort: 'Shell Sort', tim_sort: 'Tim Sort' }
const keys = Object.keys(labels),
  names = Object.values(labels)
const colors = ['#0ba999', '#7862e9', '#f6ae47']
const numberFormats = Array.from(
  { length: 12 },
  (_, i) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: i }),
)
const num = (v, d = 4) => numberFormats[d].format(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v)
const pct = (v, d = 2) => (v * 100).toFixed(d).replace('.', ',') + '%'
const esc = (t) =>
  String(t).replace(
    /[&<>"']/g,
    (s) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' })[s],
  )
const norm = (t) =>
  String(t)
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[_-]+/g, ' ')
    .trim()
const dot = (i) => `<i class="dot" style="--clr:${colors[i]}"></i>`
const tag = (i) => `<span class="labeltag" style="--clr:${colors[i]}">${dot(i)}${names[i]}</span>`
const info = (s, warn = false) =>
  `<div class="insight ${warn ? 'warn' : ''}">${icon('info', 18)}<div>${s}</div></div>`
const opt = (list, sel) =>
  list
    .map(
      ([value, name]) =>
        `<option value="${esc(value)}"${String(sel) === String(value) ? ' selected' : ''}>${esc(name)}</option>`,
    )
    .join('')
const options = (list, sel) =>
  opt(
    list.map((a) => [a, a]),
    sel,
  )
const table = (heads, rows, cl = '') =>
  `<div class="scroll ${cl}" tabindex="0"><table><thead><tr>${heads.map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((t) => `<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const block = (t, body, extra = '') =>
  `<section class="panel block">${t ? `<div class="sectionhead"><h2>${t}</h2>${extra}</div>` : ''}${body}</section>`
const mini = (items) =>
  `<div class="mini" style="--cols:${items.length}">${items.map(([label, value]) => `<div><small>${label}</small><strong>${value}</strong></div>`).join('')}</div>`
const pageTitle = (t, sub, actions = '') =>
  `<div class="pagetitle"><div><h1>${t}</h1><p>${sub}</p></div>${actions}</div>`
function saveFile(name, content, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type })),
    el = document.createElement('a')
  el.href = url
  el.download = name
  el.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
function modal(title, body, action = '') {
  const box = $('panelDialog')
  box.innerHTML = `<div class="sectionhead"><h2 id="dialogTitle">${title}</h2><div class="flex">${action}${ib('close', 'Đóng', 'id="closePanel"')}</div></div><div class="dialogbody">${body}</div>`
  $('closePanel').onclick = () => box.close()
  box.showModal()
  box.querySelector('.dialogbody').scrollTop = 0
}
let report,
  charts = [],
  historyRows = [],
  allCounts,
  total,
  best
const csvRows = (file) =>
  report.csv[file]
    .replace(/^\uFEFF/, '')
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => line.split(','))
const records = (file) => {
  const [h, ...rows] = csvRows(file)
  return rows.map((row) => Object.fromEntries(h.map((key, i) => [key, row[i]])))
}
const dotCount = (items) => items.reduce((a, b) => a + b, 0)

// Condensed diagram. Numbers show the actual widths, circles illustrate connectivity.
function network(width = 64, inputs = 20) {
  const sizes = [7, 11, 9, 3],
    xs = [54, 207, 360, 508],
    step = [25, 20.5, 22, 59]
  const points = sizes.map((n, i) =>
    Array.from({ length: n }, (_, j) => [xs[i], 125 + (j - (n - 1) / 2) * step[i]]),
  )
  let edges = '',
    nodes = '',
    notes = ''
  points.forEach((layer, i) => {
    layer.forEach(([x, y], j) => {
      if (i < 3)
        points[i + 1].forEach(([u, v], k) => {
          const hot = (j * 7 + k * 11 + i * 3) % 8 === 0
          edges += `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${hot ? '#62ffe9' : i === 1 ? '#80cfed' : '#65d6da'}" stroke-opacity="${hot ? 0.72 : 0.24}" stroke-width="${hot ? 1.4 : 0.85}"/>`
        })
      const hot = (j + i * 3) % 4 === 1 || i === 3
      const clr = i === 3 ? ['#59efd3', '#ad9aff', '#ffc469'][j] : i === 1 ? '#90f4ff' : '#67f8d4'
      nodes += `<g><circle cx="${x}" cy="${y}" r="${i === 3 ? 16 : 10}" fill="${clr}" opacity="${hot ? 0.15 : 0.06}"/><circle cx="${x}" cy="${y}" r="${i === 3 ? 7 : 5.2}" fill="${hot ? clr : '#10384d'}" stroke="${clr}" stroke-width="1.7"/>${hot ? `<circle cx="${x}" cy="${y}" r="2.5" fill="#edfffc" opacity=".78"/>` : ''}</g>`
      if (!i) edges += `<path d="M0 ${y}H${x}" stroke="#53dcca" stroke-dasharray="3 5" opacity=".55"/>`
      if (i === 3) notes += `<text x="532" y="${y + 5}" fill="#e9f9ff" font-weight="600">${names[j]}</text>`
    })
    notes += `<text x="${xs[i]}" y="262" text-anchor="middle" fill="#b9d5e0">${[inputs + ' đầu vào', width + ' ReLU', width / 2 + ' ReLU', '3 Softmax'][i]}</text>`
  })
  return `<svg viewBox="-4 0 640 280" class="network" role="img" aria-label="Minh họa MLP ${inputs}, ${width}, ${width / 2}, 3. Các vòng tròn đại diện cho từng nhóm nơ-ron.">${edges}${nodes}<g font-size="15">${notes}</g></svg>`
}
function metric(iconName, label, value, tone, href) {
  return `<a class="panel metric ${tone}" href="${href}"><span class="metricicon">${icon(iconName, 23)}</span><span><span class="metricname">${label}</span><strong>${value}</strong></span>${icon('outside', 16)}</a>`
}
function ringCard() {
  let offset = 0
  const circles = allCounts
    .map((n, i) => {
      const f = (n / total) * 100
      const c = `<circle cx="80" cy="80" r="64" stroke="${colors[i]}" stroke-width="23" pathLength="100" fill="none" stroke-dasharray="${f - 0.45} ${100 - f + 0.45}" stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)"/>`
      offset += f
      return c
    })
    .join('')
  return `<section class="panel chartcard distribution">
    <div class="sectionhead"><h2>Phân bố nhãn</h2>${ib('expand', 'Xem biểu đồ phân bố nhãn', 'data-chart="phan_bo_nhan"')}</div>
    <div class="ringrow"><div class="ring"><svg viewBox="0 0 160 160" aria-hidden="true">${circles}</svg>
       <div><strong>${num(total)}</strong><small>Mẫu</small></div></div>
       <div class="ringlegend">${names.map((label, i) => `<a href="#du-lieu/A/all/${keys[i]}"><span>${dot(i)}${label}</span><b>${num(allCounts[i])}</b><small>${pct(allCounts[i] / total)}</small></a>`).join('')}</div></div>
    <div class="underbar"><span>Toàn bộ dữ liệu</span>${link('#du-lieu', 'Xem dữ liệu')}</div>
  </section>`
}
function trainingCard() {
  return `<section class="panel chartcard training"><div class="sectionhead"><h2>Quá trình huấn luyện</h2><div class="flex">
    <div class="switch"><button data-curve="accuracy" aria-pressed="true">Accuracy</button><button data-curve="loss" aria-pressed="false">Loss</button></div>
    ${ib('expand', 'Mở biểu đồ huấn luyện gốc', `data-chart="${chartKey(active, 'training_history')}"`)}</div></div>
    <div class="chartlegend"><span>${dot(0)}Train</span><span>${dot(1)}Validation</span><span><i></i>Epoch tốt nhất (${best.epoch})</span></div>
    <div id="historyPlot" role="group" aria-label="Biểu đồ huấn luyện, dùng mũi tên trái phải để xem từng epoch" tabindex="0"></div>
    <div class="underbar"><span>${historyRows.length} epoch · ${shortName(active)}</span><button class="textbtn" data-chart="${chartKey(active, 'training_history')}">Xem biểu đồ gốc ${icon('expand', 15)}</button></div></section>`
}
let plotObserver
function bindTraining() {
  const root = $('historyPlot')
  if (!root) return
  let mode = 'accuracy',
    index = +best.epoch - 1,
    pointer
  function draw() {
    const W = Math.max(230, root.clientWidth),
      H = root.clientHeight,
      L = 44,
      R = W - 12,
      T = 12,
      B = H - 32
    const isAcc = mode === 'accuracy',
      ymin = isAcc
        ? Math.min(
            0.88,
            Math.floor(Math.min(...historyRows.flatMap((r) => [+r.train_accuracy, +r.valid_accuracy])) * 20) /
              20,
          )
        : 0,
      ymax = isAcc
        ? 1
        : Math.ceil(Math.max(...historyRows.flatMap((r) => [+r.train_loss, +r.valid_loss])) * 10) / 10
    const x = (i) => L + ((R - L) * i) / (historyRows.length - 1),
      y = (v) => B - ((B - T) * (v - ymin)) / (ymax - ymin)
    const series = ['train_' + mode, 'valid_' + mode]
    const pos = (i, j) => y(+historyRows[i][series[j]])
    const ticks = W < 460 ? 4 : 6
    const xs = Array.from({ length: ticks + 1 }, (_, i) =>
      i === 0 ? 1 : Math.round((historyRows.length * i) / ticks),
    )
    const grid = Array.from({ length: 7 }, (_, i) => {
      const val = ymin + ((ymax - ymin) * i) / 6
      return `<path d="M${L} ${y(val)}H${R}" stroke="#dfe6ee" stroke-dasharray="4 4"/><text x="${L - 8}" y="${y(val) + 4}" text-anchor="end">${isAcc ? num(val * 100, 1) + '%' : num(val, 3)}</text>`
    }).join('')
    const curves = series
      .map((key, j) => {
        const line = historyRows
          .map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${pos(i, j).toFixed(2)}`)
          .join('')
        return `<path d="${line} V${B} H${L}Z" fill="url(#fill${j})"/><path d="${line}" fill="none" stroke="${colors[j]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
      })
      .join('')
    const bx = x(+best.epoch - 1)
    root.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%"><defs>${[0, 1].map((j) => `<linearGradient id="fill${j}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${colors[j]}" stop-opacity=".12"/><stop offset="1" stop-color="${colors[j]}" stop-opacity="0"/></linearGradient>`).join('')}</defs>
    <g fill="#718096" font-size="11">${grid}${xs.map((a) => `<text x="${x(a - 1)}" y="${B + 22}" text-anchor="middle">${a}</text>`).join('')}</g>
    ${curves}<path d="M${bx} ${T - 2}V${B}" stroke="#7e90a7" stroke-dasharray="4 4" stroke-width="1.5"/>
    <circle cx="${bx}" cy="${pos(+best.epoch - 1, 1)}" r="4" fill="${colors[1]}" stroke="white" stroke-width="1.5"/><g id="tracker"></g></svg><div class="charttip" hidden></div>`
    const tip = root.lastElementChild
    pointer = (i) => {
      index = Math.max(0, Math.min(historyRows.length - 1, i))
      const xx = x(index),
        row = historyRows[index]
      $('tracker').innerHTML =
        `<path d="M${xx} ${T}V${B}" stroke="#778da1"/>` +
        series
          .map(
            (key, j) =>
              `<circle cx="${xx}" cy="${pos(index, j)}" r="4" fill="${colors[j]}" stroke="white" stroke-width="2"/>`,
          )
          .join('')
      tip.innerHTML =
        `<b>Epoch ${row.epoch}</b>` +
        series
          .map(
            (key, j) =>
              `<span>${dot(j)}${j ? 'Valid' : 'Train'} <b>${isAcc ? pct(+row[key]) : num(+row[key], 5)}</b></span>`,
          )
          .join('')
      tip.hidden = false
      tip.style.left =
        Math.max(0, Math.min(W - tip.offsetWidth, xx > W * 0.56 ? xx - tip.offsetWidth - 9 : xx + 9)) + 'px'
    }
    root.onpointerdown = root.onpointermove = (e) =>
      pointer(
        Math.round(((e.clientX - root.getBoundingClientRect().left - L) / (R - L)) * (historyRows.length - 1)),
      )
    root.onpointerleave = root.onblur = () => {
      tip.hidden = true
      $('tracker').replaceChildren()
    }
  }
  root.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      pointer(index + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  }
  document.querySelectorAll('[data-curve]').forEach(
    (btn) =>
      (btn.onclick = () => {
        mode = btn.dataset.curve
        document
          .querySelectorAll('[data-curve]')
          .forEach((b) => b.setAttribute('aria-pressed', String(b === btn)))
        draw()
      }),
  )
  plotObserver = new ResizeObserver(draw)
  plotObserver.observe(root)
  draw()
}
function home() {
  const r = runBy(report.default)
  return `<section class="hero">
    <div class="herotext">
      <div class="eyebrow"><span></span> Machine learning <b>/</b> 12 mô hình MLP</div>
      <h1>Dự đoán thuật toán sắp xếp</h1>
      <p>So sánh dự đoán của 12 mạng MLP trên cùng một mảng số để lựa chọn giữa Quick Sort, Shell Sort và Tim Sort.</p>
      <div class="heroactions"><a class="btn mint" href="#du-doan">${icon('play', 17)}Thử dự đoán</a><a href="#mo-hinh" class="btn glass">So sánh mô hình ${icon('right', 17)}</a></div>
    </div>
    <a href="#quy-trinh/13" class="visual" title="Xem kiến trúc MLP">${network()}</a>
  </section>
  <div class="metrics">
    ${metric('database', 'Mẫu dữ liệu', num(total), 'teal', '#du-lieu')}
    ${metric('layers', 'Đặc trưng gốc', report.sets.A.length, 'violet', '#quy-trinh/2')}
    ${metric('cross', 'Acc. test · A 64–32', pct(r.test.accuracy), 'blue', modelHref(r))}
    ${metric('medal', 'F1 macro · A 64–32', pct(r.macro), 'gold', modelHref(r))}
  </div>
  <div class="dashboard">${scoreMap()}${ringCard()}</div>
  <div class="lowerhead"><h2>Quy trình nghiên cứu</h2>${link('#quy-trinh/1', 'Xem 14 bước')}</div>
  <div class="phasegrid">${phases.map(([title, start, end, ic], i) => `<a class="panel phase" href="#quy-trinh/${start}"><div class="flex between"><span class="phaseLabel">B${start} – B${end}</span>${icon(ic, 19)}</div><h3>${title}</h3><p>${['Sinh mảng, gán nhãn và trích xuất đặc trưng.', 'Phân phối, tương quan, VIF và liên hệ với nhãn.', 'Bốn bộ đặc trưng, chuẩn hóa và chia tập.', 'Huấn luyện, kiểm thử và so sánh kiến trúc MLP.'][i]}</p></a>`).join('')}</div>`
}
function route() {
  const [raw, ...parts] = location.hash.slice(1).split('/')
  const page = Object.hasOwn(pages, raw) ? raw : 'tong-quan'
  document.title = 'Smart Sort · ' + pages[page][0]
  document
    .querySelectorAll('#nav a')
    .forEach((a) => a.setAttribute('aria-current', a.dataset.page === page ? 'page' : 'false'))
  if ($('panelDialog').open) $('panelDialog').close()
  if ($('viewer').open) $('viewer').close()
  comparisonObserver?.disconnect()
  plotObserver?.disconnect()
  const view = $('view')
  const predicting = page === 'du-doan'
  view.hidden = predicting
  $('predictPage').hidden = !predicting
  view.replaceChildren()
  window.scrollTo(0, 0)
  if (predicting && report && runs.length) {
    predictionPage(parts[0])
    return
  }
  if (!report) {
    view.hidden = false
    $('predictPage').hidden = true
  }
  if (!report) {
    view.innerHTML = '<div class="loading">Đang mở dữ liệu nghiên cứu…</div>'
    return
  }
  if (page === 'tong-quan') {
    view.innerHTML = home()
    paintMap()
  }
  if (page === 'mo-hinh') showModels(...parts)
  if (page === 'quy-trinh') showStep(...parts)
  if (page === 'du-lieu') showData(...parts)
  if (page === 'bieu-do') showGallery(...parts)
}
document.addEventListener('DOMContentLoaded', async () => {
  document.querySelectorAll('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)))
  $('nav').innerHTML = Object.entries(pages)
    .map(
      ([slug, [title, ic]]) =>
        `<a data-page="${slug}" href="#${slug}">${icon(ic, 17)}<span>${title}</span></a>`,
    )
    .join('')
  window.addEventListener('hashchange', route)
  window.addEventListener('click', (e) => {
    const a = e.target.closest('a')
    if (a?.hash && a.hash === location.hash && a.pathname === location.pathname) {
      window.scrollTo(0, 0)
      if ($('panelDialog').open) $('panelDialog').close()
    }
  })
  route()
  try {
    const data = await fetch('/lab/report.json')
    if (!data.ok) throw Error(data.status)
    report = await data.json()
    allCounts = keys.map((k, i) => dotCount(Object.values(report.splits).map((s) => s.counts[i])))
    total = dotCount(allCounts)
    runs = report.runs
    activateRun(report.default)
    charts = makeCharts()
    route()
  } catch (e) {
    $('view').hidden = false
    $('predictPage').hidden = true
    console.error(e)
    $('view').innerHTML =
      '<div class="loading">Không mở được báo cáo. <button class="btn" id="again">Thử lại</button></div>'
    $('again').onclick = () => location.reload()
  }
})
