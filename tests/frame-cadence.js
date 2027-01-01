export function range(data) {
  const a = data.sort((a, b) => a - b)
  return [0.5, 0.95, 1].map((q) => Math.round(a[Math.ceil(q * a.length) - 1] * 10) / 10)
}

export function callbackStats(rows) {
  const ms = []
  let withDraw = 0, skipped = 0
  for (let i=1; i<rows.length; i++) {
    if (!rows[i] || !rows[i-1]) continue // pause or panel boundary
    const [time,calls] = rows[i]
    ms.push(time-rows[i-1][0])
    if (calls > 0) withDraw++
    else if (calls === 0) skipped++
  }
  const span = ms.reduce((a,b)=>a+b,0)
  const rate = n => span > 0 ? +(1000*n/span).toFixed(1) : null
  return { intervals:ms.length, hz:rate(ms.length), frameMs:ms.length ? range(ms) : [],
    ...(withDraw+skipped ? {withDraw,skipped,drawHz:rate(withDraw)} : {}) }
}
