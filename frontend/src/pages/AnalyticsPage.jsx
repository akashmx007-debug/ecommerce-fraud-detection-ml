import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertCircle, Maximize2, RefreshCw, X } from 'lucide-react'

const CATEGORIES = ['All', 'Categorical', 'Temporal', 'Account', 'Demographic', 'Transaction']

const CLASS_COLOR_MAP = {
  'Not Fraudulent': '#12766a',
  Fraudulent: '#a93226',
}

const INK = '#2e2316'
const AMBER = '#d98a3d'
const PLOT_TINT = { filter: 'url(#plot-tint)' }

// A dot with its value beside it: test accuracy is solid amber, train accuracy is hollow
function AccuracyDot({ cx, cy, payload, hollow = false }) {
  const { trainAccuracy, testAccuracy, value } = payload
  const onLeft = hollow ? trainAccuracy < testAccuracy : testAccuracy <= trainAccuracy
  return (
    <g>
      <circle cx={cx} cy={cy} r={18} fill="transparent" />
      <circle
        cx={cx}
        cy={cy}
        r={7}
        fill={hollow ? '#fff' : AMBER}
        stroke={hollow ? INK : '#fff'}
        strokeWidth={hollow ? 3 : 2.5}
      />
      <text
        x={cx + (onLeft ? -15 : 15)}
        y={cy}
        dy="0.35em"
        textAnchor={onLeft ? 'end' : 'start'}
        fill={INK}
        fontWeight="600"
      >
        {value}
      </text>
    </g>
  )
}

function ModelName({ y, payload }) {
  return (
    <text x={0} y={y - 26} fill={INK} fontSize={14} fontWeight="600">
      {payload.value}
    </text>
  )
}

function ChartTip({ active, payload, title, lines }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="chart-tip">
      <b>{title(row)}</b>
      {lines(row).map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  )
}

function AccuracyChart({ rows }) {
  const lowest = Math.min(...rows.flatMap((r) => [r.trainAccuracy, r.testAccuracy]))
  // Starts at 90 so the small gap between train and test is readable; goes lower only if a model needs it
  const start = Math.min(90, Math.floor(lowest / 5) * 5)
  const points = (key) => rows.map((r) => ({ ...r, value: r[key] }))
  const summary = rows.map((r) => `${r.model}: train ${r.trainAccuracy}%, test ${r.testAccuracy}%`).join('. ')
  return (
    <div className="accuracy-chart" role="img" aria-label={summary}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 18, right: 44, bottom: 0, left: 10 }}>
          <CartesianGrid horizontal={false} stroke="#ebe4d8" />
          <XAxis
            type="number"
            dataKey="value"
            domain={[start, 100]}
            tickCount={6}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#7a6a55' }}
          />
          <YAxis
            type="category"
            dataKey="model"
            allowDuplicatedCategory={false}
            reversed
            mirror
            axisLine={false}
            tickLine={false}
            tick={<ModelName />}
          />
          <Tooltip
            cursor={false}
            content={
              <ChartTip
                title={(r) => r.model}
                lines={(r) => [`Train Accuracy: ${r.trainAccuracy}%`, `Test Accuracy: ${r.testAccuracy}%`]}
              />
            }
          />
          {rows.map((r) => (
            <ReferenceLine
              key={r.model}
              segment={[
                { x: r.testAccuracy, y: r.model },
                { x: r.trainAccuracy, y: r.model },
              ]}
              stroke={INK}
              strokeWidth={2}
            />
          ))}
          <Scatter
            name="Train Accuracy"
            data={points('trainAccuracy')}
            shape={<AccuracyDot hollow />}
            isAnimationActive={false}
          />
          <Scatter
            name="Test Accuracy"
            data={points('testAccuracy')}
            shape={<AccuracyDot />}
            isAnimationActive={false}
          />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}

function ClassChart({ classes }) {
  const row = Object.fromEntries(classes.map((c) => [c.name, c.value]))
  const summary = classes.map((c) => `${c.name} ${c.value}%`)
  return (
    <div className="class-chart" role="img" aria-label={summary.join(', ')}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart layout="vertical" data={[row]} margin={{ top: 0, right: 0, bottom: 0, left: 0 }} barCategoryGap={0}>
          <XAxis type="number" domain={[0, 'dataMax']} hide />
          <YAxis type="category" hide />
          <Tooltip cursor={false} content={<ChartTip title={() => 'Share of orders'} lines={() => summary} />} />
          {classes.map((c) => (
            <Bar
              key={c.name}
              dataKey={c.name}
              stackId="orders"
              fill={CLASS_COLOR_MAP[c.name] || c.color}
              stroke="#fff"
              strokeWidth={3}
              radius={8}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function AnalyticsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [activePlot, setActivePlot] = useState(null)
  const dialogRef = useRef(null)

  const fetchCharts = useCallback(() => {
    setLoading(true)
    setError('')
    fetch('/api/charts')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load analytics data.')
        return res.json()
      })
      .then(setData)
      .catch((err) => setError(err.message || 'Unable to load analytics charts.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchCharts()
  }, [fetchCharts])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (activePlot && !dialog.open) {
      dialog.showModal()
    } else if (!activePlot && dialog.open) {
      dialog.close()
    }
  }, [activePlot])

  const filteredPlots = useMemo(() => {
    if (!data?.edaPlots) return []
    if (selectedCategory === 'All') return data.edaPlots
    return data.edaPlots.filter((plot) => plot.category === selectedCategory)
  }, [data, selectedCategory])

  return (
    <>
      {/* Tints the saved plots to match the app. The image files are unchanged. */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="plot-tint" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values=".3 .59 .11 0 0  .3 .59 .11 0 0  .3 .59 .11 0 0  0 0 0 1 0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues=".18 .294 .816 .894 .957 1" />
            <feFuncG type="table" tableValues=".137 .2 .514 .682 .875 1" />
            <feFuncB type="table" tableValues=".086 .098 .224 .47 .776 1" />
          </feComponentTransfer>
        </filter>
      </svg>

      <div className="page-head">
        <div>
          <h1>Visual Charts &amp; Dataset Insights</h1>
          <p>Compare model accuracy, view fraud vs. safe transaction balance, and click any chart to expand it.</p>
        </div>
      </div>

      {error && (
        <div role="alert" className="notice">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
          <button type="button" onClick={fetchCharts} className="btn">
            <RefreshCw size={15} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {loading && !data && (
        <div className="chart-pair" role="status" aria-label="Loading charts">
          <span className="skeleton h-72" />
          <span className="skeleton h-72" />
        </div>
      )}

      {data && (
        <div className="chart-pair">
          <section>
            <h2>Model Accuracy Comparison (%)</h2>
            <small>Training vs Test accuracy across both classifiers</small>
            <div className="chart-key">
              <span>
                <i style={{ background: AMBER }} />
                Test Accuracy
              </span>
              <span>
                <i style={{ border: `3px solid ${INK}` }} />
                Train Accuracy
              </span>
            </div>
            <AccuracyChart rows={data.accuracyComparison} />
          </section>

          <section>
            <h2>Dataset Class Distribution</h2>
            <small>Share of Not Fraudulent vs Fraudulent transactions</small>
            <ClassChart classes={data.classDistribution} />
            <ul className="class-list">
              {data.classDistribution.map((c) => (
                <li key={c.name}>
                  <i style={{ background: CLASS_COLOR_MAP[c.name] || c.color }} />
                  {c.name}
                  <b>{c.value}%</b>
                  <small>{c.count?.toLocaleString()}</small>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <section aria-labelledby="plots-heading">
        <div className="plots-head">
          <h2 id="plots-heading">Feature Distribution Plots</h2>
          <div role="group" aria-label="Filter charts by category" className="plot-filter">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={selectedCategory === cat}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="plot-grid">
          {filteredPlots.map((plot) => (
            <figure key={plot.title}>
              <figcaption>
                {plot.title}
                <span className="tag">{plot.category}</span>
                <button
                  type="button"
                  onClick={() => setActivePlot(plot)}
                  aria-label={`Expand ${plot.title}`}
                  className="btn"
                >
                  <Maximize2 size={16} aria-hidden="true" />
                </button>
              </figcaption>
              <div className="plot-frame">
                <img src={plot.imageUrl} alt={plot.title} loading="lazy" style={PLOT_TINT} />
              </div>
            </figure>
          ))}
        </div>
      </section>

      {/* Expanded plot */}
      <dialog
        ref={dialogRef}
        onClose={() => setActivePlot(null)}
        className="dialog dialog-wide"
        aria-labelledby="plot-heading"
      >
        {activePlot && (
          <>
            <div className="dialog-head">
              <div>
                <small>{activePlot.category}</small>
                <h2 id="plot-heading">{activePlot.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePlot(null)}
                aria-label="Close expanded chart"
                className="btn btn-icon"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <img src={activePlot.imageUrl} alt={activePlot.title} style={PLOT_TINT} />
          </>
        )}
      </dialog>
    </>
  )
}
