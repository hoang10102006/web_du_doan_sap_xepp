'use strict'
function makeCharts() {
  const charts = []
  function add(id, step, title, note, feature = '', run = '', kind = id) {
    const [path, w, h] = report.images[id]
    charts.push({
      id,
      step,
      title,
      note,
      path,
      w,
      h,
      feature,
      run,
      kind,
      search: norm(
        [id, 'B' + step, steps[step][0], title, note, feature ? features[feature][0] : ''].join(' '),
      ),
    })
  }
  add(
    'phan_bo_nhan',
    1,
    'Phân bố ba nhãn',
    'So sánh số lượng và tỷ lệ mẫu qua biểu đồ cột, vành khuyên, Pareto và treemap.',
  )
  report.sets.A.forEach((k) =>
    add(
      'dp_' + k,
      3,
      'Phân phối · ' + k,
      features[k][0] + '. Xem Histogram + KDE, Box Plot, Violin Plot, Q–Q, ECDF và bảng thống kê.',
      k,
    ),
  )
  add('pearson_spearman', 4, 'Pearson và Spearman', 'Đối chiếu hai ma trận tương quan trên cùng thứ tự 20 cột.')
  add(
    'correlation_gap',
    4,
    'Chênh lệch tương quan',
    'Màu đỏ cho biết Pearson lớn hơn Spearman. Màu xanh biểu thị chiều ngược lại. Có 61 cặp với độ chênh tuyệt đối trên 0,1.',
  )
  add(
    'correlation_clustermap',
    4,
    'Phân cụm tương quan',
    'Các nhánh gần nhau giúp nhận diện nhóm đặc trưng có dạng tương quan tương tự.',
  )
  add('vif_truoc_va_sau', 5, 'VIF trước và sau khi lọc', 'So sánh VIF ban đầu với hai ngưỡng 10 và 5.')
  add('spearman_ban_dau', 5, 'Spearman trước khi lọc', 'Ma trận của 20 đặc trưng ban đầu.')
  add('spearman_sau_vif10', 5, 'Spearman sau VIF ≤ 10', 'Bộ C còn 11 đặc trưng. VIF lớn nhất là 9,1249.')
  add('spearman_sau_vif5', 5, 'Spearman sau VIF ≤ 5', 'Bộ D còn 9 đặc trưng. VIF lớn nhất là 4,8466.')
  add(
    '03_eta_squared',
    6,
    'Mức độ liên hệ với nhãn',
    'Kích thước hiệu ứng η² của 20 đặc trưng theo kiểm định Kruskal–Wallis.',
  )
  add(
    '06_heatmap_median',
    6,
    'Trung vị theo từng nhãn',
    'Màu biểu diễn trung vị đã chuẩn hóa giữa ba nhóm trong mỗi hàng.',
  )
  add(
    '04_boxplot_keep',
    6,
    'Box plot · Nhóm giữ',
    'Phân phối theo nhãn của nhóm được giữ ở lần phân tích này. Xem B8 để đối chiếu danh sách cột cuối cùng.',
  )
  add(
    '05_boxplot_drop',
    6,
    'Box plot · Nhóm đề xuất loại',
    'Phân phối theo nhãn của nhóm ứng viên loại ở lần phân tích này.',
  )
  add('01_phan_bo_nhan', 6, 'Số mẫu mỗi nhóm nhãn', 'So sánh quy mô ba nhóm trước khi kiểm định.')
  report.sets.A.forEach((k) =>
    add(
      'standardization_' + k,
      9,
      'Z-score · ' + k,
      features[k][0] +
        '. Histogram và box plot trước và sau khi chuẩn hóa trên tập train. Ảnh được dùng chung cho các bộ chứa cột này.',
      k,
    ),
  )
  for (const r of runs) {
    for (const [kind, step, title, note] of [
      [
        'training_history',
        11,
        'Huấn luyện',
        'Epoch ' +
          r.metrics.best_epoch +
          ' có validation loss thấp nhất trong ' +
          r.metrics.epochs_run +
          ' epoch.',
      ],
      ['confusion_matrix', 12, 'Ma trận nhầm lẫn', r.errors + ' mẫu sai trên 2.250 mẫu test.'],
      ['classification_report', 12, 'Báo cáo phân loại', 'Precision, recall và F1-score trên tập test.'],
    ])
      add(chartKey(r, kind), step, shortName(r) + ' · ' + title, note, '', r.id, kind)
  }
  return charts
}
let previewRequest
let galleryList = []
function showGallery(initial = 'all', selected, runId) {
  const groups = Array.from(new Set(charts.map((g) => g.step)))
  if (!groups.includes(+initial)) initial = 'all'
  $('view').innerHTML =
    pageTitle(
      'Thư viện biểu đồ',
      '89 biểu đồ gốc theo 8 bước. Ảnh chuẩn hóa giống nhau được gộp theo cột. Chọn ảnh để phóng to hoặc tải PNG.',
    ) +
    `<div class="panel filters">
      <div class="searchbox">${icon('search')}<input id="graphQuery" type="search" aria-label="Tìm biểu đồ" placeholder="Tìm biểu đồ hoặc tên đặc trưng…"></div>
      <select id="graphModel" aria-label="Lọc mô hình">${opt([['all', 'Tất cả mô hình'], ...runs.map((r) => [r.id, shortName(r)])], runId)}</select>
      <select id="graphStep" aria-label="Lọc theo bước">${opt([['all', 'Tất cả các bước'], ...groups.map((g) => [g, 'B' + g + ' · ' + steps[g][0]])], initial)}</select>
      <select id="graphFeature" aria-label="Lọc theo đặc trưng">${opt([['all', 'Tất cả đặc trưng'], ...report.sets.A.map((k) => [k, k])], selected)}</select>
      <button id="resetGraphs" class="btn">${icon('refresh', 16)}Đặt lại</button>
    </div><div id="found" class="meta" aria-live="polite"></div><div id="gallery"></div>`
  let thumbs
  function filter() {
    const model = runBy($('graphModel').value),
      step = $('graphStep').value,
      feature = $('graphFeature').value,
      q = norm($('graphQuery').value)
    galleryList = charts.filter(
      (c) =>
        (step === 'all' || c.step === +step) &&
        (feature === 'all' || c.feature === feature) &&
        (!model || (c.run ? c.run === model.id : c.feature && model.features.includes(c.feature))) &&
        c.search.includes(q),
    )
    $('found').textContent = 'Hiển thị ' + galleryList.length + ' / ' + charts.length + ' biểu đồ'
    $('gallery').innerHTML =
      groups
        .map((n) => {
          const subset = galleryList.filter((c) => c.step === n)
          if (!subset.length) return ''
          return `<section class="galgroup"><div class="lowerhead"><h2><span class="badge">B${n}</span>${steps[n][0]} <small>${subset.length}</small></h2>${link('#quy-trinh/' + n + (model && [9, 11, 12].includes(n) ? '/' + model.id : ''), 'Xem bước')}</div>
      <div class="cardgrid ${subset.length === 1 ? 'singleton' : ''}">${subset
        .map(
          (g) => `<button class="panel graphcard" data-chart="${g.id}" data-context="gallery">
        <div class="thumb">${thumbs ? `<img loading="lazy" decoding="async" src="data:image/webp;base64,${thumbs[g.id]}" alt="">` : thumbs === false ? `<img src="${chartUrl(g)}" loading="lazy" alt="">` : ''}
          <span>${icon('expand', 20)}</span></div>
        <div class="cardlabel"><span><b>${g.title}</b><small>${g.w} × ${g.h} px · PNG</small>${subset.length === 1 ? `<span class="galnote">${g.note}</span><span class="link">${icon('expand', 16)}Xem toàn màn hình</span>` : ''}</span>${icon('expand', 16)}</div></button>`,
        )
        .join('')}</div></section>`
        })
        .join('') ||
      '<div class="panel loading">Không tìm thấy biểu đồ. Hãy thử từ khóa khác hoặc đặt lại bộ lọc.</div>'
  }
  $('graphModel').onchange =
    $('graphQuery').oninput =
    $('graphStep').onchange =
    $('graphFeature').onchange =
      filter
  $('resetGraphs').onclick = () => {
    $('graphQuery').value = ''
    $('graphModel').value = $('graphStep').value = $('graphFeature').value = 'all'
    filter()
  }
  filter()
  const container = $('gallery')
  previewRequest ??= fetch('/lab/previews.json')
    .then((r) => r.json())
    .catch(() => false)
  previewRequest.then((data) => {
    if (!container.isConnected) return
    thumbs = data
    filter()
  })
}

// Full-resolution chart viewer. All transforms act on the original PNG.
function openChart(id, context) {
  const dlg = $('viewer')
  const list =
    context === 'gallery'
      ? galleryList
      : context?.startsWith('step-')
        ? graphsFor(+context.slice(5))
        : context
          ? charts.filter((c) => c.step === +context)
          : charts
  let at = list.findIndex((g) => g.id === id)
  if (at === -1) return
  dlg.innerHTML = `<div class="viewerTop">
    <div class="viewerlabel"><span class="badge" id="viewerStep"></span><div><h2 id="viewerTitle"></h2><small id="resolution"></small></div></div>
    <div class="flex">
      <a class="iconbtn" id="fullTab" target="_blank" rel="noopener" aria-label="Mở ảnh gốc ở thẻ mới" title="Mở ở thẻ mới">${icon('outside')}</a>
      <a class="iconbtn" id="fullDownload" download aria-label="Tải ảnh gốc" title="Tải PNG gốc">${icon('download')}</a>
      ${ib('close', 'Đóng (Esc)', 'id="closeViewer"')}
    </div></div>
    <div id="canvas"><img id="full" draggable="false" alt=""><div id="imageWait">Đang mở ảnh gốc…</div></div>
    <div class="viewerBottom">
      <div class="viewturn">${ib('prev', 'Ảnh trước (←)', 'id="goPrev"')}<span id="viewIndex"></span>${ib('next', 'Ảnh sau (→)', 'id="goNext"')}</div>
      <select id="zone" aria-label="Phóng to một vùng"></select>
      <div class="zoomtools">${ib('minus', 'Thu nhỏ (−)', 'id="zoomOut"')}<button id="zoomValue" title="Xem ở 100%" aria-label="Xem ở tỷ lệ 100%"></button>${ib('plus', 'Phóng to (+)', 'id="zoomIn"')}${ib('fit', 'Vừa cửa sổ (0)', 'id="resetZoom"')}</div>
    </div>`
  const pad = $('canvas'),
    img = $('full'),
    zone = $('zone')
  const alive = new AbortController(),
    signal = alive.signal
  let g,
    factor,
    x,
    y,
    fit,
    region,
    pointers = new Map(),
    tap,
    gesture,
    zoneCols,
    zoneRows
  const W = () => pad.clientWidth,
    H = () => pad.clientHeight
  function apply() {
    const [u, v, w, h] = region || [0, 0, 1, 1]
    const maxX = Math.max(0, (g.w * w * factor - W()) / 2),
      maxY = Math.max(0, (g.h * h * factor - H()) / 2)
    x = Math.max(-maxX, Math.min(maxX, x))
    y = Math.max(-maxY, Math.min(maxY, y))
    img.style.clipPath = region
      ? `inset(${v * 100}% ${(1 - u - w) * 100}% ${(1 - v - h) * 100}% ${u * 100}%)`
      : 'none'
    img.style.transform = `translate(${x + W() / 2 - (u + w / 2) * g.w * factor}px, ${y + H() / 2 - (v + h / 2) * g.h * factor}px) scale(${factor})`
    $('zoomValue').textContent = Math.round(factor * 100) + '%'
    pad.classList.toggle('pan', maxX > 0 || maxY > 0)
    $('zoomOut').disabled = factor <= fit + 0.00001
    $('zoomIn').disabled = factor >= 4
  }
  function reset() {
    region = null
    fit = Math.min(W() / g.w, H() / g.h, 1)
    factor = fit
    x = 0
    y = 0
    zone.value = '0'
    apply()
  }
  function zoom(scale, cx = W() / 2, cy = H() / 2) {
    const next = Math.max(fit, Math.min(4, scale)),
      r = next / factor
    x = x * r + (cx - W() / 2) * (1 - r)
    y = y * r + (cy - H() / 2) * (1 - r)
    factor = next
    if (!region) zone.value = '0'
    apply()
  }
  function loadImage(dir = 0) {
    at = (at + list.length + dir) % list.length
    g = list[at]
    $('viewerTitle').textContent = g.title
    $('viewerStep').textContent = 'B' + g.step
    $('resolution').textContent = g.w + ' × ' + g.h + ' px · PNG'
    $('viewIndex').textContent = at + 1 + ' / ' + list.length
    $('goNext').disabled = $('goPrev').disabled = list.length === 1
    $('imageWait').hidden = false
    $('imageWait').textContent = 'Đang mở ảnh gốc…'
    img.alt = g.title
    img.style.visibility = 'hidden'
    img.onload = () => {
      $('imageWait').hidden = true
      img.style.visibility = 'visible'
    }
    img.onerror = () => {
      $('imageWait').textContent = 'Không thể tải ảnh. Kiểm tra kết nối và mở lại.'
    }
    img.width = g.w
    img.height = g.h
    img.src = $('fullDownload').href = $('fullTab').href = chartUrl(g)
    let panels = []
    if (g.step === 3 || g.step === 1) {
      zoneCols = 3
      zoneRows = 2
      panels =
        g.step === 3
          ? ['Histogram + KDE', 'Box plot', 'Violin plot', 'Q–Q plot', 'ECDF', 'Bảng thống kê']
          : ['Số lượng', 'Tỷ lệ', 'Vành khuyên', 'Pareto', 'Treemap', 'Bảng thống kê']
    } else if (g.step === 9) {
      zoneCols = 2
      zoneRows = 2
      panels = ['Histogram trước', 'Histogram sau', 'Box plot trước', 'Box plot sau']
    } else if (['pearson_spearman', 'training_history', 'confusion_matrix'].includes(g.kind)) {
      zoneCols = 2
      zoneRows = 1
      panels = {
        pearson_spearman: ['Pearson', 'Spearman'],
        training_history: ['Loss', 'Accuracy'],
        confusion_matrix: ['Số lượng', 'Tỷ lệ'],
      }[g.kind]
    } else {
      zoneCols = 2
      zoneRows = 2
      panels = ['Trên trái', 'Trên phải', 'Dưới trái', 'Dưới phải']
    }
    zone.innerHTML = opt([['0', 'Toàn ảnh'], ...panels.map((s, i) => [i + 1, s])], '0')
    reset()
  }
  zone.onchange = () => {
    const at = +zone.value - 1
    if (at < 0) {
      reset()
      return
    }
    const col = at % zoneCols,
      row = Math.floor(at / zoneCols)
    if ([1, 3, 9, 11].includes(g.step) || ['pearson_spearman', 'confusion_matrix'].includes(g.kind)) {
      // Keep the selected subplot centered even on tall phone displays.
      const mid = g.step === 9 ? 0.555 : g.step === 3 ? 0.515 : 0.508
      const u = col / zoneCols,
        v = row ? mid : 0,
        w = 1 / zoneCols,
        h = zoneRows === 1 ? 1 : row ? 1 - mid : mid
      region = [u, v, w, h]
      fit = Math.min(W() / (g.w * w), H() / (g.h * h), 1)
      factor = fit
      x = y = 0
      apply()
      return
    }
    factor = Math.max(fit, Math.min(4, (W() * zoneCols) / g.w, (H() * zoneRows) / g.h))
    x = (0.5 - ((at % zoneCols) + 0.5) / zoneCols) * g.w * factor
    y = (0.5 - (Math.floor(at / zoneCols) + 0.5) / zoneRows) * g.h * factor
    apply()
  }
  $('closeViewer').onclick = () => dlg.close()
  $('zoomIn').onclick = () => zoom(factor * 1.5)
  $('zoomOut').onclick = () => zoom(factor / 1.5)
  $('resetZoom').onclick = reset
  $('zoomValue').onclick = () => zoom(1)
  $('goNext').onclick = () => loadImage(1)
  $('goPrev').onclick = () => loadImage(-1)
  const point = (e) => {
    const r = pad.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const snapshot = () => {
    const [a, b] = pointers.values()
    return b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]))] : a
  }
  pad.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(factor * Math.exp(-Math.sign(e.deltaY) * 0.2), ...point(e))
    },
    { passive: false },
  )
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, point(e))
    gesture = snapshot()
    if (pointers.size === 1) {
      const now = performance.now()
      if (tap && now - tap[0] < 320 && Math.hypot(gesture[0] - tap[1], gesture[1] - tap[2]) < 18) {
        factor > fit * 1.1 ? reset() : zoom(fit * 2.75, ...gesture)
        tap = null
      } else tap = [now, ...gesture]
    } else tap = null
  }
  pad.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, point(e))
    const p = snapshot()
    if (p[2]) zoom((factor * p[2]) / gesture[2], gesture[0], gesture[1])
    x += p[0] - gesture[0]
    y += p[1] - gesture[1]
    gesture = p
    apply()
  }
  pad.onlostpointercapture =
    pad.onpointercancel =
    pad.onpointerup =
      (e) => {
        pointers.delete(e.pointerId)
        gesture = snapshot()
      }
  dlg.addEventListener(
    'keydown',
    (e) => {
      if (e.target === zone) return
      const fn = {
        ArrowLeft: () => loadImage(-1),
        ArrowRight: () => loadImage(1),
        '+': () => zoom(factor * 1.5),
        '=': () => zoom(factor * 1.5),
        '-': () => zoom(factor / 1.5),
        0: reset,
      }[e.key]
      if (fn) {
        e.preventDefault()
        fn()
      }
    },
    { signal },
  )
  dlg.addEventListener(
    'close',
    () => {
      alive.abort()
      img.removeAttribute('src')
      dlg.replaceChildren()
    },
    { once: true },
  )
  window.addEventListener('resize', reset, { signal })
  dlg.showModal()
  loadImage()
  $('closeViewer').focus()
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-chart]')
  if (el) openChart(el.dataset.chart, el.dataset.context)
})

// Dataset CSVs contain only unquoted numbers and fixed class names. Preserve their text for export.
const splits = { all: 'Tất cả các tập', train: 'Train', valid: 'Validation', test: 'Test' }
const dataPath = (set, split) => '/lab/dataset_' + set + '/' + split + '.csv'
async function readData(set, split, run) {
  const resp = await fetch(dataPath(set, split))
  if (!resp.ok) throw Error('HTTP ' + resp.status)
  const lines = (await resp.text())
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
  const head = lines.shift().split(',')
  if (head.join(',') !== [...report.sets[set], 'label'].join(',')) throw Error('CSV header mismatch')
  const data = lines.map((line, i) => {
    const fields = line.split(','),
      label = fields.pop()
    return {
      split,
      no: i + 1,
      values: fields,
      label,
      pred: split === 'test' ? keys[+run.pred[i]] : null,
    }
  })
  if (data.length !== dotCount(report.splits[split].counts)) throw Error('CSV count mismatch')
  return data
}
function showData(set = 'A', split = 'all', label = 'all', outcome = 'all', runId) {
  if (!Object.hasOwn(report.sets, set)) set = 'A'
  if (!Object.hasOwn(splits, split)) split = 'all'
  if (!keys.includes(label)) label = 'all'
  if (![...keys, 'miss', 'hit'].includes(outcome)) outcome = 'all'
  if (split !== 'test') outcome = 'all'
  const setRuns = runs.filter((r) => r.dataset === set)
  const run = setRuns.find((r) => r.id === runId) || setRuns[0]
  const cols = report.sets[set],
    hasPred = split === 'test'
  const labelList = keys.map((k, i) => [k, names[i]])
  $('view').innerHTML =
    pageTitle(
      'Dữ liệu đặc trưng',
      'Chọn bộ dữ liệu và tập con để xem giá trị của từng cột sau khi trích xuất.',
      `<button id="export" class="btn primary" disabled>${icon('download', 17)}Xuất CSV</button>`,
    ) +
    `<div class="setgrid datagrid">${Object.entries(report.sets)
      .map(
        ([l, fs], i) => `<button class="panel setcard" data-set="${l}" aria-pressed="${l === set}">
     <span>Bộ ${l} ${l === set ? icon('check', 17) : ''}</span><b>${fs.length} đặc trưng</b><small>${['Đầy đủ', 'Lọc tương quan và η²', 'Ngưỡng VIF 10', 'Ngưỡng VIF 5'][i]}</small></button>`,
      )
      .join('')}</div>
    <section class="panel dataset">
      <div class="datatop">
        <div class="sectionhead"><div class="switch"><button id="rowsTab" aria-pressed="true">${icon('table', 16)}Bảng dữ liệu</button><button id="dictTab" aria-pressed="false">Từ điển cột</button></div>${link('#quy-trinh/8', 'So sánh 4 bộ')}</div>
        ${hasPred ? `<div class="testFilter"><label for="dataModel">Dự đoán trên tập test</label>${chooseRun(run.id, setRuns, 'dataModel')}${link(modelHref(run), 'Chi tiết mô hình')}</div>` : ''}
        <div class="flex rowfilters">
          <select id="split" aria-label="Chọn tập">${opt(Object.entries(splits), split)}</select>
          <select id="label" aria-label="Lọc nhãn thật">${opt([['all', 'Tất cả nhãn'], ...labelList], label)}</select>
          ${hasPred ? `<select id="outcome" aria-label="Lọc theo dự đoán">${opt([['all', 'Tất cả dự đoán'], ['miss', 'Dự đoán sai'], ['hit', 'Dự đoán đúng'], ...labelList.map(([v, x]) => [v, 'Dự đoán ' + x])], outcome)}</select>` : ''}
          <div class="searchbox">${icon('search', 17)}<input type="search" id="colQuery" placeholder="Tìm cột…" aria-label="Tìm cột theo tên hoặc ý nghĩa"></div>
          <details id="chooseCols"><summary class="btn">${icon('columns', 16)}Chọn cột ${icon('down', 14)}</summary><div id="colMenu">
            <div class="flex between"><button class="textbtn" id="allCols">Chọn tất cả</button><button class="textbtn" id="noCols">Bỏ chọn</button></div>
            ${cols.map((c, i) => `<label><input type="checkbox" value="${i}" checked>${c}</label>`).join('')}</div>
          </details>
        </div>
        <div class="figdesc"><span id="dataHint" role="status">Đang tải dữ liệu…</span><button class="textbtn" id="resetData">${icon('refresh', 15)}Đặt lại</button></div>
      </div>
      <div id="bodyData"><div class="loading">Đang đọc các hàng CSV…</div></div>
      <div id="dataPager"></div>
    </section>
    <div id="dataNote">${info('Chọn số thứ tự để đọc đủ giá trị của một hàng. Chọn tiêu đề cột để sắp xếp. Bảng làm tròn tối đa 6 chữ số thập phân. CSV xuất các cột đang hiển thị với độ chính xác gốc.' + (hasPred ? ' Cột dự đoán được tính lại từ trọng số và scaler của mô hình đã chọn.' : ''))}</div>
    <div class="downloads"><b>CSV gốc · Bộ ${set}</b>${['train', 'valid', 'test'].map((s) => `<a href="${dataPath(set, s)}" download="dataset_${set}_${s}.csv" class="link">${icon('download', 15)}${s}.csv</a>`).join('')}</div>`
  const body = $('bodyData'),
    pager = $('dataPager')
  let rows = [],
    filtered = [],
    page = 1,
    limit = 20,
    sortKey = '',
    direction = 1,
    dict = false,
    loaded = false
  let checked = new Set(cols.map((_, i) => i))
  const selected = () => {
    const q = norm($('colQuery').value)
    return cols
      .map((c, i) => [c, i])
      .filter(([c, i]) => checked.has(i) && (!q || norm(c).includes(q) || norm(features[c][0]).includes(q)))
  }
  const urlFor = (l = set, s = split, t = label, o = outcome) =>
    '#du-lieu/' +
    [
      l,
      s,
      t,
      s === 'test' ? o : 'all',
      (l === set ? run : runs.find((r) => r.dataset === l && r.architecture[1] === run.architecture[1])).id,
    ].join('/')
  document.querySelectorAll('[data-set]').forEach(
    (b) =>
      (b.onclick = () => {
        if (b.dataset.set !== set) location.hash = urlFor(b.dataset.set)
      }),
  )
  if (hasPred)
    $('dataModel').onchange = (e) =>
      (location.hash = '#du-lieu/' + [set, split, label, outcome, e.target.value].join('/'))
  $('split').onchange = (e) => (location.hash = urlFor(set, e.target.value))
  function update() {
    if (!loaded) return
    filtered = rows.filter(
      (r) =>
        (label === 'all' || r.label === label) &&
        (outcome === 'all' ||
          (outcome === 'miss'
            ? r.label !== r.pred
            : outcome === 'hit'
              ? r.label === r.pred
              : r.pred === outcome)),
    )
    if (sortKey !== '') {
      const get = (r) => (typeof sortKey === 'number' ? +r.values[sortKey] : r[sortKey])
      filtered.sort((a, b) => {
        const u = get(a),
          v = get(b)
        return direction * (u < v ? -1 : u > v ? 1 : 0)
      })
    }
    render()
  }
  function head(c, key) {
    return `<th aria-sort="${sortKey !== key ? 'none' : direction === 1 ? 'ascending' : 'descending'}"><button data-sort="${key}" title="${features[c]?.[0] || c}">${c} ${sortKey !== key ? icon('sort', 13) : direction === 1 ? '↑' : '↓'}</button></th>`
  }
  function render() {
    if (!body.isConnected) return
    const visible = selected(),
      count = filtered.length
    const max = Math.max(1, Math.ceil(count / limit))
    page = Math.min(max, Math.max(1, page))
    const first = (page - 1) * limit,
      part = filtered.slice(first, first + limit)
    $('dataHint').textContent =
      (loaded ? num(count) + ' hàng · ' : '') +
      visible.length +
      ' / ' +
      cols.length +
      ' đặc trưng' +
      (dict ? '' : ' · 1 cột nhãn')
    $('export').disabled = !loaded || !count || !visible.length
    pager.hidden = dict || !count || !visible.length
    if (!visible.length) {
      body.innerHTML = '<div class="loading">Không có cột phù hợp. Hãy tìm lại hoặc chọn thêm cột.</div>'
      return
    }
    if (dict) {
      body.innerHTML =
        featureTable(visible.map((v) => v[0])) + '<p class="meta">label · Nhãn benchmark của mảng đầu vào.</p>'
      return
    }
    if (!loaded) {
      body.innerHTML = '<div class="loading">Đang đọc các hàng CSV…</div>'
      return
    }
    if (!count) {
      body.innerHTML = '<div class="loading">Không có hàng thỏa bộ lọc này.</div>'
      return
    }
    const left = body.firstElementChild?.scrollLeft || 0
    body.innerHTML = `<div class="scroll datawrap" tabindex="0" aria-label="Bảng số liệu, có thể cuộn ngang"><table><thead><tr>
      ${head('Hàng', 'no')}${split === 'all' ? head('Tập', 'split') : ''}${head('label', 'label')}${hasPred ? head('Dự đoán', 'pred') : ''}
      ${visible.map(([k, i]) => head(k, i)).join('')}</tr></thead><tbody>
      ${part
        .map(
          (
            r,
            j,
          ) => `<tr><td><button class="textbtn" data-row="${j}" title="Xem chi tiết hàng">${num(r.no)}${icon('outside', 12)}</button></td>
        ${split === 'all' ? `<td>${r.split}</td>` : ''}<td>${tag(keys.indexOf(r.label))}</td>
        ${hasPred ? `<td class="${r.label === r.pred ? '' : 'wrong'}">${tag(keys.indexOf(r.pred))}</td>` : ''}
        ${visible.map(([k, i]) => `<td title="${r.values[i]}">${num(+r.values[i], 6)}</td>`).join('')}</tr>`,
        )
        .join('')}
      </tbody></table></div>`
    body.firstElementChild.scrollLeft = left
    body.querySelectorAll('[data-row]').forEach(
      (b) =>
        (b.onclick = () => {
          const r = part[+b.dataset.row]
          modal(
            'Bộ ' + set + ' · ' + r.split + ' · Hàng ' + num(r.no),
            `<div class="flex">Nhãn thật ${tag(keys.indexOf(r.label))} ${hasPred ? 'Dự đoán ' + tag(keys.indexOf(r.pred)) : ''}</div>` +
              table(
                ['Cột', 'Giá trị gốc', 'Ý nghĩa'],
                cols.map((c, i) => [feaName(c), `<code>${r.values[i]}</code>`, features[c][0]]),
                'rowdetail',
              ),
          )
        }),
    )
    body.querySelectorAll('[data-sort]').forEach(
      (b) =>
        (b.onclick = () => {
          const s = b.dataset.sort,
            key = /^\d+$/.test(s) ? +s : s
          direction = sortKey === key ? -direction : 1
          sortKey = key
          page = 1
          update()
        }),
    )
    pager.innerHTML = `<span>${num(first + 1)}–${num(first + part.length)} trên ${num(count)} hàng</span>
      <div class="flex"><select id="pageSize" aria-label="Số hàng mỗi trang">${opt(
        [10, 20, 50, 100].map((n) => [n, n + ' hàng']),
        limit,
      )}</select>
      ${ib('prev', 'Trang trước', 'id="prevPage"' + (page === 1 ? ' disabled' : ''))}
      <input type="number" aria-label="Trang" value="${page}" min="1" max="${max}" id="pageNo">/ ${num(max)}
      ${ib('next', 'Trang sau', 'id="nextPage"' + (page === max ? ' disabled' : ''))}</div>`
    $('prevPage').onclick = () => {
      page--
      render()
    }
    $('nextPage').onclick = () => {
      page++
      render()
    }
    $('pageNo').onchange = (e) => {
      page = Math.trunc(+e.target.value) || 1
      render()
    }
    $('pageNo').onkeydown = (e) => {
      if (e.key === 'Enter') e.target.blur()
    }
    $('pageSize').onchange = (e) => {
      limit = +e.target.value
      page = 1
      render()
    }
  }
  $('label').onchange = (e) => {
    label = e.target.value
    page = 1
    history.replaceState(null, '', urlFor())
    update()
  }
  if (hasPred)
    $('outcome').onchange = (e) => {
      outcome = e.target.value
      page = 1
      history.replaceState(null, '', urlFor())
      update()
    }
  $('colQuery').oninput = render
  const boxes = [...$('colMenu').querySelectorAll('input')]
  function toggleAll(v) {
    boxes.forEach((cb) => (cb.checked = v))
    checked = new Set(v ? cols.map((_, i) => i) : [])
    render()
  }
  $('allCols').onclick = () => toggleAll(true)
  $('noCols').onclick = () => toggleAll(false)
  boxes.forEach(
    (cb) =>
      (cb.onchange = () => {
        checked[cb.checked ? 'add' : 'delete'](+cb.value)
        render()
      }),
  )
  $('resetData').onclick = () => {
    history.replaceState(null, '', urlFor(set, split, 'all', 'all'))
    showData(set, split, 'all', 'all', run.id)
  }
  const toggleTab = (v) => {
    dict = v
    $('export').hidden = dict
    $('rowsTab').setAttribute('aria-pressed', String(!dict))
    $('dictTab').setAttribute('aria-pressed', String(dict))
    $('dataNote').hidden = $('split').hidden = $('label').hidden = dict
    if (hasPred) {
      $('outcome').hidden = dict
      document.querySelector('.testFilter').hidden = dict
    }
    render()
  }
  $('dictTab').onclick = () => toggleTab(true)
  $('rowsTab').onclick = () => toggleTab(false)
  $('export').onclick = () => {
    const visible = selected()
    const header = [
      'split',
      'row',
      ...visible.map((v) => v[0]),
      'label',
      ...(hasPred ? ['prediction', 'model'] : []),
    ]
    const lines = filtered.map((r) =>
      [
        r.split,
        r.no,
        ...visible.map(([, i]) => r.values[i]),
        r.label,
        ...(hasPred ? [r.pred, run.id] : []),
      ].join(','),
    )
    saveFile(
      'smart-sort-' + (hasPred ? run.id : set) + '-' + split + '.csv',
      '\uFEFF' + [header.join(','), ...lines].join('\r\n') + '\r\n',
    )
  }
  Promise.all((split === 'all' ? ['train', 'valid', 'test'] : [split]).map((s) => readData(set, s, run)))
    .then((data) => {
      if (!body.isConnected) return
      rows = data.flat()
      loaded = true
      update()
    })
    .catch((e) => {
      console.error(e)
      if (body.isConnected) {
        $('dataHint').textContent = 'Không đọc được dữ liệu'
        body.innerHTML =
          '<div class="loading">Không mở được CSV. <button class="btn" id="retryData">Thử lại</button></div>'
        $('retryData').onclick = () => showData(set, split, label, outcome, run.id)
      }
    })
}
document.addEventListener('click', (e) => {
  const el = $('chooseCols')
  if (el?.open && !el.contains(e.target)) el.open = false
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('chooseCols')) $('chooseCols').open = false
})
