import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertCircle, Maximize2, RefreshCw, X } from 'lucide-react'

const CATEGORIES = ['All', 'Categorical', 'Temporal', 'Account', 'Demographic', 'Transaction']

const CLASS_COLOR_MAP = {
  'Not Fraudulent': '#5E8B4D',
  Fraudulent: '#C94A38',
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#3A2C1A]">Visual Charts &amp; Dataset Insights</h1>
        <p className="mt-1 text-sm text-[#6E5A42]">
          Compare model accuracy, view fraud vs. safe transaction balance, and click any chart to expand it.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#E5B8AF] bg-[#FAE3DF] px-4 py-3 text-sm text-[#943326]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#C94A38]" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchCharts}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5B8AF] bg-white px-3 py-1.5 text-xs font-semibold text-[#943326] hover:bg-[#FFFBF2]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {loading && !data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8]" />
          <div className="h-80 animate-pulse rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8]" />
        </div>
      )}

      {/* Interactive Recharts Row */}
      {data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] p-6 shadow-xs">
            <h2 className="text-base font-semibold text-[#3A2C1A]">Model Accuracy Comparison (%)</h2>
            <p className="mt-0.5 text-xs text-[#78634A]">Training vs Test accuracy across both classifiers</p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.accuracyComparison} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE3C9" />
                  <XAxis dataKey="model" tick={{ fontSize: 12, fill: '#6E5A42' }} />
                  <YAxis domain={[80, 100]} tick={{ fontSize: 12, fill: '#6E5A42' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="trainAccuracy" name="Train Accuracy" fill="#E0B43E" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="testAccuracy" name="Test Accuracy" fill="#D98A3D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] p-6 shadow-xs">
            <h2 className="text-base font-semibold text-[#3A2C1A]">Dataset Class Distribution</h2>
            <p className="mt-0.5 text-xs text-[#78634A]">Share of Not Fraudulent vs Fraudulent transactions</p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.classDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={96}
                    paddingAngle={4}
                    label={({ name, value }) => `${name}: ${value}%`}
                  >
                    {data.classDistribution.map((entry) => (
                      <Cell key={entry.name} fill={CLASS_COLOR_MAP[entry.name] || entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* EDA Gallery */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-[#3A2C1A]">Feature Distribution Plots</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter charts by category">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
                  selectedCategory === cat
                    ? 'bg-[#D98A3D] text-white'
                    : 'border border-[#EFE3C9] bg-[#FFFDF8] text-[#6E5A42] hover:bg-[#F7EFE0]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {filteredPlots.map((plot) => (
            <figure
              key={plot.title}
              className="group rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] p-5 shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2 pb-3">
                <div>
                  <span className="inline-block rounded-md bg-[#F8F1E1] px-2 py-0.5 text-[11px] font-semibold text-[#6E5A42] border border-[#EFE3C9]">
                    {plot.category}
                  </span>
                  <figcaption className="mt-1 text-sm font-bold text-[#3A2C1A]">{plot.title}</figcaption>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePlot(plot)}
                  aria-label={`Expand ${plot.title}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#EFE3C9] bg-white text-[#78634A] hover:bg-[#F7EFE0] hover:text-[#3A2C1A]"
                >
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#EFE3C9] bg-[#FFFBF2] p-2">
                <img
                  src={plot.imageUrl}
                  alt={plot.title}
                  loading="lazy"
                  className="h-72 w-full object-contain"
                />
              </div>
            </figure>
          ))}
        </div>
      </section>

      {/* Native Dialog Lightbox */}
      <dialog
        ref={dialogRef}
        onClose={() => setActivePlot(null)}
        className="m-auto w-full max-w-4xl rounded-2xl border border-[#EFE3C9] bg-[#FFFBF2] p-0 shadow-2xl backdrop:bg-[#3A2C1A]/55 backdrop:backdrop-blur-xs"
      >
        {activePlot && (
          <div className="p-6">
            <div className="flex items-center justify-between border-b border-[#EFE3C9] pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D98A3D]">
                  {activePlot.category}
                </span>
                <h3 className="text-lg font-bold text-[#3A2C1A]">{activePlot.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePlot(null)}
                aria-label="Close expanded chart"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#EFE3C9] bg-white text-[#6E5A42] hover:bg-[#F7EFE0]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#EFE3C9] bg-white p-3">
              <img
                src={activePlot.imageUrl}
                alt={activePlot.title}
                className="mx-auto max-h-[70vh] w-full object-contain"
              />
            </div>
          </div>
        )}
      </dialog>
    </div>
  )
}
