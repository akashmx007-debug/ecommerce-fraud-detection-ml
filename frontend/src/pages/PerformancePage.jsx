import { useCallback, useEffect, useState } from 'react'
import { Activity, AlertCircle, Award, RefreshCw } from 'lucide-react'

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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#3A2C1A]">Model Accuracy &amp; Evaluation</h1>
        <p className="mt-1 text-sm text-[#6E5A42]">
          Compare how well each classifier identifies fraudulent vs. safe orders on held-out test data.
        </p>
      </div>

      <details className="rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] px-5 py-3.5 text-sm text-[#3A2C1A] shadow-2xs">
        <summary className="cursor-pointer font-semibold text-[#3A2C1A] select-none">
          How to read these metrics (plain-English guide)
        </summary>
        <div className="mt-3 grid gap-3 border-t border-[#EFE3C9] pt-3 text-xs leading-relaxed text-[#6E5A42] sm:grid-cols-2">
          <p>
            <strong className="text-[#3A2C1A]">Precision:</strong> When the model flags an order as fraud, how often is
            it actually fraud? Higher precision means fewer false alarms.
          </p>
          <p>
            <strong className="text-[#3A2C1A]">Recall:</strong> Out of all real fraud cases in the test set, how many
            did the model catch? Higher recall means fewer missed fraudsters.
          </p>
          <p>
            <strong className="text-[#3A2C1A]">ROC-AUC &amp; PR-AUC:</strong> Overall ranking quality across thresholds
            (closer to 1.0 is stronger; PR-AUC focuses specifically on the rare fraud class).
          </p>
          <p>
            <strong className="text-[#3A2C1A]">Confusion Matrix:</strong> Shows exact counts of True Safe, False Alarms,
            Missed Fraud, and Caught Fraud on the test split.
          </p>
        </div>
      </details>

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
            onClick={fetchPerformance}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5B8AF] bg-white px-3 py-1.5 text-xs font-semibold text-[#943326] hover:bg-[#FFFBF2]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-96 animate-pulse rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] p-6" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {models.map((model) => (
            <article
              key={model.name}
              className="flex flex-col rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] p-6 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3C9] pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EBD2AE] bg-[#FBF0DE] text-[#D98A3D]">
                    <Activity className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#3A2C1A]">{model.name}</h2>
                    <p className="text-xs text-[#78634A]">Binary Fraud Classifier</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E8D28B] bg-[#F7ECC5] px-3 py-1 text-xs font-semibold text-[#694F10]">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{model.badge}</span>
                </span>
              </div>

              {/* Accuracy & AUC Metrics */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#EFE3C9] bg-[#F8F1E1] p-3">
                  <p className="text-[11px] font-medium text-[#78634A]">Train Accuracy</p>
                  <p className="mt-1 tabular-nums text-lg font-bold text-[#3A2C1A]">{model.trainAccuracy}%</p>
                </div>
                <div className="rounded-xl border border-[#D4DFB4] bg-[#EEF3DC] p-3">
                  <p className="text-[11px] font-medium text-[#3B5926]">Test Accuracy</p>
                  <p className="mt-1 tabular-nums text-lg font-bold text-[#355E2E]">{model.testAccuracy}%</p>
                </div>
                <div className="rounded-xl border border-[#EBD2AE] bg-[#FBF0DE] p-3">
                  <p className="text-[11px] font-medium text-[#9A571A]">ROC-AUC</p>
                  <p className="mt-1 tabular-nums text-lg font-bold text-[#9A571A]">
                    {model.rocAuc !== undefined ? model.rocAuc.toFixed(3) : '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EFE3C9] bg-[#F8F1E1] p-3">
                  <p className="text-[11px] font-medium text-[#78634A]">PR-AUC / Thr</p>
                  <p className="mt-1 tabular-nums text-sm font-bold text-[#3A2C1A]">
                    {model.prAuc !== undefined ? model.prAuc.toFixed(3) : '—'}{' '}
                    <span className="text-xs font-medium text-[#78634A]">
                      ({model.threshold !== undefined ? `${Math.round(model.threshold * 100)}%` : '50%'})
                    </span>
                  </p>
                </div>
              </div>

              {/* Classification Metrics Table */}
              <div className="mt-5 overflow-hidden rounded-xl border border-[#EFE3C9]">
                <table className="min-w-full divide-y divide-[#EFE3C9] text-sm">
                  <thead className="bg-[#F8F1E1]">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-[#6E5A42]">
                        Class
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-[#6E5A42]">
                        Recall
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-[#6E5A42]">
                        F1-Score
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-[#6E5A42]">
                        Precision
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE3C9]/70 bg-white">
                    {model.classes.map((cls) => (
                      <tr key={cls.label}>
                        <td className="px-4 py-3 font-medium text-[#3A2C1A]">{cls.label}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-[#6E5A42]">{cls.recall.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-[#6E5A42]">{cls.f1.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-[#6E5A42]">{cls.precision.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Confusion Matrix */}
              <figure className="mt-5">
                <figcaption className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#78634A]">
                  Confusion Matrix
                </figcaption>
                <div className="overflow-hidden rounded-xl border border-[#EFE3C9] bg-[#FFFBF2] p-2">
                  <img
                    src={model.confusionMatrixUrl}
                    alt={`${model.name} confusion matrix`}
                    loading="lazy"
                    className="mx-auto max-h-[340px] w-full object-contain rounded-lg"
                  />
                </div>
              </figure>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
