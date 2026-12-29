const dashboardGroups = [
  ['Word Choice', '#e1edfc', '#275fc2'],
  ['Professional Sentences', '#c6daf8', '#173f88'],
  ['Sentence Starts', '#e1edfc', '#275fc2'],
  ['Writing Craft', '#c6daf8', '#173f88'],
  ['Argument & Accuracy', '#e1edfc', '#275fc2']
]

function dashboardCharts(summary, points, accuracy, now = new Date()) {
  const attempts = summary.reduce((total, skill) => total + skill.attempted, 0)
  const tried = summary.filter(skill => skill.completed).length
  const days = Array.from({length: 7}, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i)
    return {day, count: 0}
  })
  const dayCounts = new Map(days.map(record => [record.day.toDateString(), record]))
  for (const {time} of allLog()) {
    if (!Number.isFinite(time) || time > +now) continue
    const record = dayCounts.get(new Date(time).toDateString())
    if (record) record.count++
  }
  const weeklyTotal = days.reduce((total, day) => total + day.count, 0)
  const peak = Math.max(1, ...days.map(day => day.count))
  const daily = days.map(({day, count}, i) => {
    const label = i === 6 ? 'Today' : day.toLocaleDateString('en-AU', {weekday: 'short'})
    const date = day.toLocaleDateString('en-AU', {weekday:'long', day:'numeric', month:'short'})
    return '<li title="' + date + ' · ' + count + ' attempts"><div class=daily-well><span>' + count +
      '</span><i class=daily-bar aria-hidden=true style="--fill:' + Math.round(count / peak * 35) +
      'px"></i></div><small>' + label + '</small></li>'
  }).join('')
  const coverage = dashboardGroups.map(([title, tint, ink], row) => {
    const count = summary.slice(row * 7, row * 7 + 7).filter(skill => skill.completed).length
    return '<li><span>' + title + '</span><span class=coverage-track aria-hidden=true style="--bar:' + ink +
      ';--fill:' + (count / 7 * 100) + '%"><span></span></span><b>' + count + '/7</b></li>'
  }).join('')
  return '<div class=dashboard-kpis><section class="stat-card points-card"><h2>LIFETIME POINTS</h2><div class=stat-number>' +
    points.toLocaleString('en-AU') + '</div></section>' +
    '<section class="stat-card accuracy-card"><div><h2>ACCURACY · YEARS ' + bands[bandNumber] + '</h2><div class=stat-number>' + accuracy +
    '</div></div><div class=accuracy-ring aria-hidden=true style="--accuracy:' + (parseInt(accuracy, 10) || 0) +
    '%"></div></section><section class=stat-card><h2 title="At least one completed round">Skills completed</h2><div class=stat-number>' + tried +
    ' <small style="display:inline;font-size:.43em;letter-spacing:0">of ' + baseCount +
    '</small></div><div class="coverage-track skill-count-track" aria-hidden=true style="--fill:' +
    (tried / baseCount * 100) + '%"><span></span></div></section></div>' +
    '<div class=dashboard-charts><section class=stat-card><div class=chart-heading><h2>Practice activity · all levels</h2><small>' +
    weeklyTotal + (weeklyTotal === 1 ? ' attempt' : ' attempts') + ' in the last 7 days</small></div><ul class=daily-chart data-peak="' + peak + '" data-mid="' + (peak/2) + '">' +
    daily + '</ul></section><section class=stat-card><div class=chart-heading><h2>Skills completed by group</h2></div><ul class=coverage-list>' +
    coverage + '</ul></section></div>'
}

