import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Award, RefreshCw } from 'lucide-react'

const METRIC_GUIDE = [
  [
    'Precision',
    'When the model flags an order as fraud, how often is it actually fraud? Higher precision means fewer false alarms.',
  ],
  [
    'Recall',
    'Out of all real fraud cases in the test set, how many did the model catch? Higher recall means fewer missed fraudsters.',
  ],
  [
    'ROC-AUC & PR-AUC',
    'Overall ranking quality across thresholds (closer to 1.0 is stronger; PR-AUC focuses specifically on the rare fraud class).',
  ],
  [
    'Confusion Matrix',
    'Shows exact counts of True Safe, False Alarms, Missed Fraud, and Caught Fraud on the test split.',
  ],
]

const MODEL_METRICS = [
  { label: 'Train Accuracy', text: (m) => `${m.trainAccuracy}%`, percent: (m) => m.trainAccuracy },
  { label: 'Test Accuracy', text: (m) => `${m.testAccuracy}%`, percent: (m) => m.testAccuracy },
  { label: 'ROC-AUC', text: (m) => m.rocAuc?.toFixed(3) ?? '—', percent: (m) => (m.rocAuc ?? 0) * 100 },
  { label: 'PR-AUC', text: (m) => m.prAuc?.toFixed(3) ?? '—', percent: (m) => (m.prAuc ?? 0) * 100 },
  {
    label: 'Threshold',
    text: (m) => `${Math.round((m.threshold ?? 0.5) * 100)}%`,
    percent: (m) => (m.threshold ?? 0.5) * 100,
  },
]

const CLASS_METRICS = [
  { label: 'Recall', key: 'recall' },
  { label: 'F1-Score', key: 'f1' },
  { label: 'Precision', key: 'precision' },
]

function Meter({ percent, color }) {
  return (
    <span className="meter">
      <i style={{ width: `${percent}%`, background: color }} />
    </span>
  )
}

export default function PerformancePage() {
  const [models, setModels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchPerformance = useCallback(() => {
    setLoading(true)
    setError('')
    fetch('/api/performance')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load model metrics.')
        return res.json()
      })
      .then((data) => setModels(data.models || []))
      .catch((err) => setError(err.message || 'Unable to load performance metrics.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchPerformance()
  }, [fetchPerformance])

  return (
    <>
      {/* Tints the saved matrix images to match the app. The image files are unchanged. */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="matrix-tint" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values=".3 .59 .11 0 0  .3 .59 .11 0 0  .3 .59 .11 0 0  0 0 0 1 0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues=".14 .27 .42 .6 .84 1" />
            <feFuncG type="table" tableValues=".1 .2 .34 .52 .8 1" />
            <feFuncB type="table" tableValues=".06 .13 .25 .43 .74 1" />
          </feComponentTransfer>
        </filter>
      </svg>

      <div className="page-head">
        <div>
          <h1>Model Accuracy &amp; Evaluation</h1>
          <p>Compare how well each classifier identifies fraudulent vs. safe orders on held-out test data.</p>
        </div>
      </div>

      <details className="metric-guide">
        <summary>How to read these metrics (plain-English guide)</summary>
        <div>
          {METRIC_GUIDE.map(([term, meaning]) => (
            <p key={term}>
              <strong>{term}:</strong> {meaning}
            </p>
          ))}
        </div>
      </details>

      {error && (
        <div role="alert" className="notice">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
          <button type="button" onClick={fetchPerformance} className="btn">
            <RefreshCw size={15} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="compare-loading" role="status" aria-label="Loading model metrics">
          <span className="skeleton h-20" />
          <span className="skeleton h-72" />
          <span className="skeleton h-72" />
        </div>
      ) : (
        models.length > 0 && (
          <table className="compare" style={{ '--models': models.length }}>
            <thead>
              <tr>
                <td />
                {models.map((model) => (
                  <th key={model.name} scope="col">
                    <h2>{model.name}</h2>
                    <small className="block">Binary Fraud Classifier</small>
                    <span className="tag tag-amber">
                      <Award size={14} aria-hidden="true" />
                      {model.badge}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MODEL_METRICS.map(({ label, text, percent }) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {models.map((model) => (
                    <td key={model.name}>
                      <div className="metric">
                        <b>{text(model)}</b>
                        <Meter percent={percent(model)} />
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
              {CLASS_METRICS.map(({ label, key }) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {models.map((model) => (
                    <td key={model.name}>
                      <div className="class-metrics">
                        {model.classes.map((cls) => (
                          <div key={cls.label}>
                            <span>{cls.label}</span>
                            <Meter
                              percent={cls[key] * 100}
                              color={cls.label.startsWith('1') ? 'var(--fraud)' : 'var(--safe)'}
                            />
                            <b>{cls[key].toFixed(2)}</b>
                          </div>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="is-figure">
                <th scope="row">Confusion Matrix</th>
                {models.map((model) => (
                  <td key={model.name}>
                    <img
                      src={model.confusionMatrixUrl}
                      alt={`${model.name} confusion matrix`}
                      loading="lazy"
                      style={{ filter: 'url(#matrix-tint)' }}
                    />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        )
      )}
    </>
  )
}
