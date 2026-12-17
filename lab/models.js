'use strict'
let runs = [],
  active
const runBy = (key) => runs.find((r) => r.id === key)
const shortName = (r) => r.dataset + ' · ' + r.architecture.slice(1, 3).join('–')
const chain = (r) => r.architecture.join(' → ')
const chartKey = (r, type) => r.id + '_' + type
const chartUrl = (g) => (g.path.startsWith('api/') ? '/' + g.path : '/lab/' + g.path)
const modelHref = (r) => '#mo-hinh/' + r.id
const chooseRun = (id, items = runs, el = 'runSelect') =>
  `<select id="${el}" class="runselect" aria-label="Chọn mô hình">${opt(
    items.map((r) => [r.id, 'Bộ ' + r.dataset + ' · ' + r.architecture.join('–')]),
    id,
  )}</select>`
const dataLink = (r, real = 'all', pred = 'all') =>
  '#du-lieu/' + [r.dataset, 'test', real, pred, r.id].join('/')
const trialFile = (r, file) => 'runs/' + r.id + '/' + file
function activateRun(id) {
  active = runBy(id) || runBy(report.default)
  historyRows = records(trialFile(active, 'training/training_history.csv'))
  best = historyRows[active.metrics.best_epoch - 1]
}
const measures = {
  accuracy: ['Accuracy test', (r) => r.test.accuracy, pctFixed, true],
  f1: ['F1 macro', (r) => r.macro, pctFixed, true],
  validloss: ['Loss validation', (r) => r.valid.loss, (v) => num(v, 5), false],
  valacc: ['Accuracy validation', (r) => r.valid.accuracy, pctFixed, true],
  testloss: ['Loss test', (r) => r.test.loss, (v) => num(v, 5), false],
  errors: ['Số mẫu sai', (r) => r.errors, (v) => num(v), false],
  size: ['Số tham số', (r) => r.parameters, (v) => num(v), false],
  epoch: ['Epoch được chọn', (r) => r.metrics.best_epoch, (v) => num(v), false],
}
function pctFixed(v) {
  return pct(v)
}
function scoreMap(defaultMetric = 'accuracy') {
  return `<section class="panel chartcard scoremap"><div class="sectionhead"><h2>So sánh 12 mô hình</h2>
    <select id="scoreMode" aria-label="Chỉ số so sánh">${opt(
      Object.entries(measures).map(([k, v]) => [k, v[0]]),
      defaultMetric,
    )}</select></div>
    <div id="heatgrid" class="heatgrid"></div>
    <div class="underbar"><span class="gradientkey"><span>Thấp</span><i></i><span>Cao</span></span>${location.hash === '#mo-hinh' ? '<button class="textbtn" id="toRanks">Bảng kết quả ↓</button>' : link('#mo-hinh', 'Bảng kết quả')}</div>
  </section>`
}
function paintMap() {
  if (!$('scoreMode')) return
  const mode = $('scoreMode').value
  const [label, get, fmt, bigger] = measures[mode]
  const values = runs.map(get),
    lo = Math.min(...values),
    hi = Math.max(...values)
  const shade = ['#e3f5f2', '#caf0e7', '#9de2d6', '#65d1c0', '#37baaa', '#159886', '#097868', '#075c54']
  let html = `<small>Bộ dữ liệu</small>${[64, 32, 16].map((w) => `<small>${w} → ${w / 2}</small>`).join('')}`
  for (const [s, cols] of Object.entries(report.sets)) {
    html += `<a class="heatrow" href="#du-lieu/${s}"><b>${s}</b><small>${cols.length} cột</small></a>`
    for (const r of runs.filter((x) => x.dataset === s)) {
      const v = get(r),
        tone = Math.round((7 * (v - lo)) / (hi - lo || 1))
      const top =
        ['accuracy', 'validloss', 'valacc', 'testloss', 'f1', 'errors'].includes(mode) &&
        v === (bigger ? hi : lo)
      html += `<a href="${modelHref(r)}" class="heatcell" aria-label="${shortName(r)}, ${label} ${fmt(v)}" title="${chain(r)} · ${label} ${fmt(v)} · Xem kết quả" style="background:${shade[tone]};color:${tone >= 5 ? 'white' : '#0d4144'}">${fmt(v)}${top ? '<i></i>' : ''}</a>`
    }
  }
  $('heatgrid').innerHTML = html
  $('scoreMode').onchange = paintMap
}
function comparePanel() {
  return block(
    'Kết quả theo mô hình',
    `<div class="ranktools">
    <div class="flex"><select id="bySet" aria-label="Lọc bộ dữ liệu">${opt([['all', 'Tất cả bộ dữ liệu'], ...Object.keys(report.sets).map((k) => [k, 'Bộ ' + k])], 'all')}</select>
    <select id="byWidth" aria-label="Lọc tầng ẩn">${opt([['all', 'Tất cả kiến trúc'], ...[64, 32, 16].map((k) => [k, k + ' → ' + k / 2])], 'all')}</select>
    <select id="rankBy" aria-label="Sắp xếp theo chỉ số">${opt(
      Object.entries(measures).map(([k, v]) => [k, 'Xếp theo ' + v[0]]),
      'validloss',
    )}</select></div>
    <button class="textbtn" id="csvCompare">${icon('download', 16)}Xuất CSV</button></div>
    <div id="rankTable"></div>
    <div class="rankfoot"><div class="flex"><button id="checkVisible" class="textbtn">Chọn các hàng đang xem</button><button class="textbtn muted" id="clearCheck">Bỏ chọn</button></div>
    <a class="btn primary" id="predictChecked" href="#du-doan"></a></div>
    <p class="meta">Chọn tên mô hình để xem chi tiết. Thanh dưới accuracy dùng thang 97–100%. Chỉ số train và validation ứng với epoch có validation loss thấp nhất của từng lần chạy. Mỗi mô hình được đánh giá trên cùng 2.250 mẫu test.</p>`,
  )
}
function bindCompare() {
  if (!$('rankTable')) return
  if ($('toRanks'))
    $('toRanks').onclick = () => $('rankTable').closest('section').scrollIntoView({ block: 'start' })
  const selected = new Set([report.default])
  const redrawLearning = bindLearning(selected)
  let visible = []
  function sync() {
    redrawLearning?.()
    const a = $('predictChecked')
    a.textContent = 'Dự đoán với ' + selected.size + ' mô hình'
    if (selected.size) a.href = '#du-doan/' + [...selected].join(',')
    else a.removeAttribute('href')
    a.setAttribute('aria-disabled', String(selected.size === 0))
    document.querySelectorAll('[data-check-run]').forEach((x) => (x.checked = selected.has(x.dataset.checkRun)))
  }
  function show() {
    const s = $('bySet').value,
      w = $('byWidth').value
    const [, get, , higher] = measures[$('rankBy').value]
    visible = runs
      .filter((r) => (s === 'all' || r.dataset === s) && (w === 'all' || r.architecture[1] === +w))
      .sort((a, b) => (get(a) - get(b)) * (higher ? -1 : 1))
    $('rankTable').innerHTML = table(
      [
        'Chọn',
        'Mô hình',
        'Accuracy test',
        'F1 macro',
        'Loss valid',
        'Acc. valid',
        'Loss test',
        'Sai',
        'Epoch tốt / tổng',
        'Tham số',
        'Acc. train',
        'Loss train',
      ],
      visible.map((r) => [
        `<input type="checkbox" data-check-run="${r.id}" aria-label="Chọn ${shortName(r)}">`,
        `<a class="link" href="${modelHref(r)}">${shortName(r)}${icon('outside', 13)}</a>`,
        `<div class="metercell" title="Thang 97–100%"><b>${pct(r.test.accuracy)}</b><i style="width:${((r.test.accuracy - 0.97) / 0.03) * 100}%"></i></div>`,
        pct(r.macro),
        num(r.valid.loss, 6),
        pct(r.valid.accuracy),
        num(r.test.loss, 6),
        `<a class="link" href="${dataLink(r, 'all', 'miss')}">${r.errors}</a>`,
        r.metrics.best_epoch + ' / ' + r.metrics.epochs_run,
        num(r.parameters),
        pct(r.train.accuracy),
        num(r.train.loss, 6),
      ]),
      'rankscroll',
    )
    document.querySelectorAll('[data-check-run]').forEach(
      (cb) =>
        (cb.onchange = () => {
          selected[cb.checked ? 'add' : 'delete'](cb.dataset.checkRun)
          sync()
        }),
    )
    sync()
  }
  for (const id of ['bySet', 'byWidth', 'rankBy'])
    $(id).onchange = () => {
      if (id !== 'rankBy') selected.clear()
      show()
    }
  $('checkVisible').onclick = () => {
    visible.forEach((r) => selected.add(r.id))
    sync()
  }
  $('clearCheck').onclick = () => {
    selected.clear()
    sync()
  }
  $('csvCompare').onclick = () => {
    const h = [
      'model',
      'dataset',
      'inputs',
      'h1',
      'h2',
      'outputs',
      'parameters',
      'best_epoch',
      'epochs_run',
      'train_loss',
      'train_accuracy',
      'valid_loss',
      'valid_accuracy',
      'test_loss',
      'test_accuracy',
      'f1_macro',
      'f1_weighted',
      'test_errors',
    ]
    const rows = visible.map((r) => [
      r.id,
      r.dataset,
      ...r.architecture,
      r.parameters,
      r.metrics.best_epoch,
      r.metrics.epochs_run,
      r.train.loss,
      r.train.accuracy,
      r.valid.loss,
      r.valid.accuracy,
      r.test.loss,
      r.test.accuracy,
      r.macro,
      r.weighted,
      r.errors,
    ])
    saveFile('smart-sort-models.csv', '\uFEFF' + [h, ...rows].map((a) => a.join(',')).join('\r\n'))
  }
  show()
}
function findings() {
  const a = runBy(report.default),
    va = runs.reduce((x, y) => (x.valid.accuracy >= y.valid.accuracy ? x : y))
  const light = runs.reduce((x, y) => (x.parameters < y.parameters ? x : y))
  return `<section class="panel block findings"><h2>Đọc kết quả</h2>
    <a href="${modelHref(a)}"><span class="rankicon">${icon('cross')}</span><span><strong>${shortName(a)} · Loss validation thấp nhất</strong><small>${num(a.valid.loss, 6)} tại epoch ${a.metrics.best_epoch}. Đây là lựa chọn mặc định khi dự đoán.</small></span>${icon('next', 15)}</a>
    <a href="${modelHref(va)}"><span class="rankicon">${icon('medal')}</span><span><strong>${shortName(va)} · Accuracy validation cao nhất</strong><small>Đạt ${pct(va.valid.accuracy)} tại epoch được chọn, với ${va.features.length} đặc trưng đầu vào.</small></span>${icon('next', 15)}</a>
    <a href="${modelHref(light)}"><span class="rankicon">${icon('layers')}</span><span><strong>${shortName(light)} · Ít tham số nhất</strong><small>${light.parameters} tham số, accuracy test ${pct(light.test.accuracy)}. Cần đo riêng tốc độ trên thiết bị triển khai.</small></span>${icon('next', 15)}</a>
  </section>`
}
function scoresByClass(r) {
  const file = trialFile(r, 'test/classification_report.csv')
  const rows = records(file),
    avg = records(trialFile(r, 'test/classification_summary.csv'))
  return block(
    'Kết quả từng thuật toán',
    `<div class="classbars">${rows.map((d, i) => `<div>${tag(i)}<strong>${pct(+d.f1_score)}</strong><div class="track"><div class="fill" style="background:${colors[i]};width:${100 * d.f1_score}%"></div></div><small>F1 · ${d.support} mẫu</small></div>`).join('')}</div>` +
      table(
        ['Nhãn', 'Precision', 'Recall', 'F1-score', 'Số mẫu'],
        [...rows, ...avg].map((d) => [
          d.label || d.metric,
          pct(+d.precision),
          pct(+d.recall),
          pct(+d.f1_score),
          num(+d.support),
        ]),
      ) +
      `<p class="meta">Precision đo tỷ lệ dự đoán đúng trong số lần mô hình chọn nhãn. Recall đo tỷ lệ nhận ra đúng nhãn trong các mẫu thực tế thuộc nhóm. F1 macro cho mỗi nhãn trọng số như nhau.</p>`,
    ib('expand', 'Mở báo cáo gốc', `data-chart="${chartKey(r, 'classification_report')}"`),
  )
}
function matrix(percent = false, r = active) {
  return table(
    ['Thực tế ↓ / Dự đoán →', ...names],
    r.matrix.map((row, i) => [
      names[i],
      ...row.map(
        (v, j) =>
          `<a class="cmcell ${i === j ? 'diag' : ''}" href="${dataLink(r, keys[i], keys[j])}" title="Xem ${v} mẫu">${percent ? pct(v / dotCount(row)) : num(v)}</a>`,
      ),
    ]),
    'matrix',
  )
}
function matrixCard(r) {
  const size = dotCount(report.splits.test.counts)
  return block(
    'Ma trận nhầm lẫn',
    mini([
      ['Accuracy test', pct(r.test.accuracy)],
      ['Đúng', num(size - r.errors)],
      ['Sai', r.errors],
      ['F1 macro', pct(r.macro)],
    ]) +
      `<div id="matrixBox">${matrix(false, r)}</div><div class="figdesc"><p>Hàng là nhãn thực, cột là dự đoán. Chọn một ô để mở các mẫu tương ứng.</p>${link(dataLink(r, 'all', 'miss'), 'Xem ' + r.errors + ' mẫu sai')}</div>`,
    `<div class="flex"><div class="switch"><button data-unit="count" aria-pressed="true">Số mẫu</button><button data-unit="percent" aria-pressed="false">Tỷ lệ hàng</button></div>${ib('expand', 'Mở ma trận gốc', `data-chart="${chartKey(r, 'confusion_matrix')}"`)}</div>`,
  )
}
function bindMatrix() {
  const btns = document.querySelectorAll('[data-unit]')
  btns.forEach(
    (b) =>
      (b.onclick = () => {
        btns.forEach((a) => a.setAttribute('aria-pressed', String(a === b)))
        $('matrixBox').innerHTML = matrix(b.dataset.unit === 'percent')
      }),
  )
}
function learnStats(r) {
  const t = r.config.train
  return block(
    'Huấn luyện và chọn trọng số',
    mini([
      ['Epoch được chọn', r.metrics.best_epoch],
      ['Số epoch thực tế', r.metrics.epochs_run],
      ['Loss validation', num(r.valid.loss, 6)],
      ['Loss test', num(r.test.loss, 6)],
    ]) +
      table(
        ['Tập', 'Số mẫu', 'Cross-entropy', 'Accuracy'],
        ['train', 'valid', 'test'].map((s) => [
          s,
          num(dotCount(report.splits[s].counts)),
          num(r[s].loss, 6),
          pct(r[s].accuracy),
        ]),
      ) +
      `<p>Giới hạn ${num(t.epochs)} epoch. Huấn luyện dừng sau ${t.patience} epoch liên tiếp không cải thiện validation loss. Đường đứt nét đánh dấu bộ trọng số được lưu.</p>
    <div class="params">${[
      ['Learning rate', t.eta],
      ['Batch size', t.batch_size],
      ['L2', t.l2],
      ['Patience', t.patience],
      ['Seed', t.seed],
    ]
      .map(([k, v]) => `<span>${k} <strong>${num(v)}</strong></span>`)
      .join('')}</div>`,
  )
}
function architecture(r) {
  const a = r.architecture
  return block(
    'Kiến trúc mạng MLP',
    `<div class="modelvisual">${network(a[1], a[0])}</div><div class="sectionhead subhead"><h3>${chain(r)}</h3><span class="badge">${num(r.parameters)} tham số</span></div>` +
      table(
        ['Tầng', 'Trọng số', 'Bias', 'Kích hoạt', 'Tham số'],
        a
          .slice(1)
          .map((v, i) => [
            i === 2 ? 'Đầu ra' : 'Ẩn ' + (i + 1),
            a[i] + ' × ' + v,
            v,
            i === 2 ? 'Softmax' : 'ReLU',
            num((a[i] + 1) * v),
          ]),
      ) +
      `<p class="meta">Sơ đồ minh họa rút gọn số nơ-ron. Mỗi tầng có số tham số bằng số đầu vào cộng một, nhân với số đầu ra của tầng.</p>
    <div class="featurechips">${r.features.map((k) => feaName(k)).join('')}</div>`,
    link('#du-lieu/' + r.dataset, 'Bộ ' + r.dataset + ' · ' + r.features.length + ' cột'),
  )
}
function runSources(r, n = 0) {
  const namesForStep = { 9: 'standardization/', 11: 'training/', 12: 'test/' }
  const prefix = trialFile(r, namesForStep[n] || '')
  const csv = Object.keys(report.csv).filter((file) => file.startsWith(prefix))
  const links = {
    0: ['config.json', 'metrics.json', 'training_history.npy', 'confusion_matrix.npy'],
    9: ['config.json'],
    11: ['config.json', 'training_history.npy'],
    12: ['metrics.json', 'confusion_matrix.npy'],
    13: ['config.json'],
  }
  return `<details class="panel block sources"><summary>${icon('table')}Tệp kết quả · ${shortName(r)}</summary>${csv.map((file) => `<div class="fileitem"><code>${file.split('/').pop()}</code><div class="flex"><button class="textbtn" data-csv="${file}">Xem bảng</button>${ib('download', 'Tải CSV', `data-savefile="${file}"`)}</div></div>`).join('')}${(links[n] || []).map((f) => `<div class="fileitem"><code>${f}</code><a class="iconbtn" href="/api/results/${r.id}/${f}" download="${r.id}_${f}" aria-label="Tải ${f}">${icon('download')}</a></div>`).join('')}</details>`
}
function showModels(requested) {
  const r = runBy(requested)
  if (!r) {
    $('view').innerHTML =
      pageTitle(
        'So sánh mô hình',
        '4 bộ đặc trưng × 3 kiến trúc MLP. Chọn một ô để xem chi tiết hoặc đánh dấu nhiều hàng để cùng dự đoán.',
        `<a class="btn primary" href="#du-doan/all">${icon('play', 16)}Thử cả 12 mô hình</a>`,
      ) +
      `<div class="dashboard comparetop">${scoreMap('validloss')}${findings()}</div>` +
      comparePanel() +
      learningPanel() +
      info(
        'Mặc định dùng validation loss để so sánh các cấu hình. Độ chính xác trên test phản ánh mức trùng với nhãn benchmark. Muốn đo lợi ích về thời gian cần tính thêm chi phí trích xuất và suy luận.',
      )
    paintMap()
    bindCompare()
    return
  }
  activateRun(r.id)
  $('view').innerHTML =
    `<a href="#mo-hinh" class="link">${icon('left', 16)}Tất cả mô hình</a>` +
    pageTitle(
      'Bộ ' + r.dataset + ' · ' + chain(r),
      'Mô hình ' + r.id + ' · ' + r.features.length + ' đặc trưng · ' + num(r.parameters) + ' tham số',
      `<div class="flex">${chooseRun(r.id)}<a class="btn primary" href="#du-doan/${r.id}">${icon('play', 16)}Dự đoán</a></div>`,
    ) +
    `<div class="detailgrid">${trainingCard()}${matrixCard(r)}</div><div class="detailgrid">${learnStats(r)}${scoresByClass(r)}</div>` +
    architecture(r) +
    runSources(r) +
    `<div class="stepfoot">${link('#bieu-do/all/all/' + r.id, 'Biểu đồ của mô hình')}${link('#quy-trinh/9/' + r.features[0] + '/' + r.id, 'Xem chuẩn hóa')}</div>`
  $('runSelect').onchange = (e) => (location.hash = '#mo-hinh/' + e.target.value)
  bindTraining()
  bindMatrix()
}

// Compare checkpoints at their true epoch numbers. Lines stop at the last observed value.
let comparisonObserver
function learningPanel() {
  return block(
    'Đối chiếu đường học',
    `<p class="meta">Biểu đồ dùng các mô hình được đánh dấu trong bảng. Mỗi đường dừng tại epoch cuối cùng của lần chạy đó.</p>
    <div id="comparePlot" tabindex="0" aria-label="Các đường học theo epoch. Dùng phím trái hoặc phải để xem từng epoch."></div>
    <div class="traceCaption"><b id="traceEpoch"></b><small id="traceRange"></small></div><div id="traceLegend"></div>`,
    `<div class="flex"><select id="traceMetric" aria-label="Đại lượng theo epoch">${opt(
      [
        ['valid_loss', 'Loss validation'],
        ['valid_accuracy', 'Accuracy validation'],
        ['train_loss', 'Loss train'],
        ['train_accuracy', 'Accuracy train'],
      ],
      'valid_loss',
    )}</select>
    <select id="traceStart" aria-label="Phạm vi epoch"><option value="0">Toàn bộ epoch</option><option value="20">Sau 20 epoch</option><option value="100">Sau 100 epoch</option></select></div>`,
  )
}
function bindLearning(selected) {
  comparisonObserver?.disconnect()
  const root = $('comparePlot')
  if (!root) return
  const palette = [
    '#0b9888',
    '#7a53d7',
    '#cc7a08',
    '#3f7ada',
    '#cd4f72',
    '#72932b',
    '#6647a5',
    '#0082a4',
    '#985b3c',
    '#27654d',
    '#c6371a',
    '#61718c',
  ]
  let step, idx
  const series = runs.map((r, i) => ({
    r,
    color: palette[i],
    points: records(trialFile(r, 'training/training_history.csv')),
  }))
  function draw() {
    const curves = series.filter((c) => selected.has(c.r.id)),
      mode = $('traceMetric').value,
      start = +$('traceStart').value
    const fmt = (v) => (mode.includes('loss') ? num(v, 5) : pct(v, 2))
    if (!curves.length) {
      root.innerHTML = '<span class="meta">Chọn ít nhất một mô hình trong bảng phía trên để xem biểu đồ.</span>'
      $('traceLegend').innerHTML = ''
      $('traceEpoch').textContent = ''
      $('traceRange').textContent = ''
      step = null
      return
    }
    const values = curves.flatMap((c) => c.points.slice(start).map((q) => +q[mode]))
    const hi = Math.max(...values),
      lo = Math.min(...values),
      pad = (hi - lo) * 0.05 || 0.0001
    const min = Math.max(0, lo - pad),
      max = mode.includes('loss') ? hi + pad : Math.min(1, hi + pad)
    const length = Math.max(...curves.map((c) => c.points.length))
    const w = Math.max(root.clientWidth, 220),
      h = root.clientHeight,
      left = 61,
      right = w - 15,
      top = 13,
      btm = h - 30
    const x = (i) => left + ((i - start) * (right - left)) / (length - 1 - start)
    const y = (v) => top + ((max - v) * (btm - top)) / (max - min)
    const ticks = w < 510 ? 4 : 8
    const xticks = Array.from(
      { length: ticks + 1 },
      (_, j) => start + Math.round(((length - 1 - start) * j) / ticks),
    )
    const yticks = Array.from({ length: 6 }, (_, j) => min + ((max - min) * j) / 5)
    root.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g font-size="11" fill="#54677e">
    ${yticks.map((v) => `<text x="${left - 9}" y="${y(v) + 4}" text-anchor="end">${mode.includes('loss') ? num(v, 4) : pct(v, 2)}</text><path d="M${left} ${y(v)} H${right}" stroke="#dbe4ec" stroke-dasharray="4 4"/>`).join('')}
    ${xticks.map((i) => `<text x="${x(i)}" y="${btm + 21}" text-anchor="middle">${i + 1}</text>`).join('')}</g>
    ${curves
      .map(
        (c) =>
          `<path d="${c.points
            .slice(start)
            .map((q, i) => (i ? 'L' : 'M') + x(i + start).toFixed(2) + ' ' + y(+q[mode]).toFixed(2))
            .join(
              '',
            )}" stroke="${c.color}" opacity=".9" stroke-width="${curves.length > 5 ? 1.4 : 2}" fill="none" stroke-linejoin="round"/>`,
      )
      .join('')}
    <g id="traceLine"></g></svg>`
    $('traceLegend').innerHTML = curves
      .map(
        (c) => `<div><i class="dot" style="--clr:${c.color}"></i><span>${shortName(c.r)}</span><b></b></div>`,
      )
      .join('')
    $('traceRange').textContent = 'Từ ' + (start + 1) + ' đến ' + length + ' · ' + curves.length + ' mô hình'
    const cells = $('traceLegend').querySelectorAll('b')
    step = (i) => {
      idx = Math.min(length - 1, Math.max(start, i))
      $('traceEpoch').textContent = 'Epoch ' + (idx + 1)
      $('traceLine').innerHTML =
        `<path d="M${x(idx)} ${top} V${btm}" stroke="#7890a7" stroke-dasharray="3 3"/>` +
        curves
          .map((c, j) => {
            const point = c.points[idx]
            cells[j].textContent = point ? fmt(+point[mode]) : 'Đã dừng'
            return point
              ? `<circle cx="${x(idx)}" cy="${y(+point[mode])}" r="3.6" fill="${c.color}" stroke="white" stroke-width="1"/>`
              : ''
          })
          .join('')
    }
    root.onpointermove = root.onpointerdown = (e) =>
      step?.(
        Math.round(
          start +
            ((length - 1 - start) * (e.clientX - root.getBoundingClientRect().left - left)) / (right - left),
        ),
      )
    step(Math.min(...curves.map((c) => c.r.metrics.best_epoch)) - 1)
  }
  root.onkeydown = (e) => {
    if (step && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      step(idx + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  }
  $('traceMetric').onchange = $('traceStart').onchange = draw
  comparisonObserver = new ResizeObserver(draw)
  comparisonObserver.observe(root)
  draw()
  return draw
}
