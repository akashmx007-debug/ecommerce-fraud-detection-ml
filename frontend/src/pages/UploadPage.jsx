import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  Play,
  Search,
  ShieldAlert,
  UploadCloud,
} from 'lucide-react'

const PAGE_SIZE_OPTIONS = [10, 25, 50]

const PAYMENT_MAP = { paypal: '0', 'credit card': '1', 'debit card': '2', 'bank transfer': '3' }
const CATEGORY_MAP = {
  electronics: '0',
  'toys & games': '1',
  clothing: '2',
  'home & garden': '3',
  'health & beauty': '4',
}
const DEVICE_MAP = { desktop: '0', tablet: '1', mobile: '2' }

function mapRowToPrefill(row, selectedModel) {
  const hasBase =
    row['Transaction Amount'] !== undefined &&
    row['Payment Method'] !== undefined &&
    row['Product Category'] !== undefined &&
    row['Quantity'] !== undefined &&
    row['Customer Age'] !== undefined &&
    row['Device Used'] !== undefined &&
    row['Account Age Days'] !== undefined &&
    row['Transaction Hour'] !== undefined
  if (!hasBase) return null

  let addrMatch = '1'
  if (row['Address Match'] !== undefined) {
    const raw = String(row['Address Match']).trim().toLowerCase()
    addrMatch = ['1', 'yes', 'true'].includes(raw) ? '1' : '0'
  } else if (row['Shipping Address'] !== undefined && row['Billing Address'] !== undefined) {
    addrMatch =
      String(row['Shipping Address']).trim() === String(row['Billing Address']).trim() ? '1' : '0'
  }

  return {
    Transaction_Amount: String(row['Transaction Amount']),
    Payment_Method: PAYMENT_MAP[String(row['Payment Method']).trim().toLowerCase()] || '0',
    Product_Category: CATEGORY_MAP[String(row['Product Category']).trim().toLowerCase()] || '0',
    Quantity: String(row['Quantity']),
    Customer_Age: String(row['Customer Age']),
    Device_Used: DEVICE_MAP[String(row['Device Used']).trim().toLowerCase()] || '0',
    Account_Age_Days: String(row['Account Age Days']),
    Transaction_Hour: String(row['Transaction Hour']),
    Address_Match: addrMatch,
    Model: selectedModel,
  }
}

export default function UploadPage() {
  const fileInputRef = useRef(null)
  const navigate = useNavigate()
  const { clearSession } = useAuth()

  const [dragActive, setDragActive] = useState(false)
  const [loading, setLoading] = useState(false)
  const [scoring, setScoring] = useState(false)
  const [error, setError] = useState('')
  const [dataset, setDataset] = useState(null)
  const [sourceRef, setSourceRef] = useState(null)
  const [selectedModel, setSelectedModel] = useState('StackingClassifier')
  const [batchResult, setBatchResult] = useState(null)
  const [flaggedOnly, setFlaggedOnly] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  const currentStep = batchResult ? 3 : dataset ? 2 : 1

  const uploadFileOrSample = async ({ file, sample }) => {
    setError('')
    setLoading(true)
    setBatchResult(null)
    setFlaggedOnly(false)
    try {
      const formData = new FormData()
      if (file) {
        formData.append('datasetfile', file)
      } else if (sample) {
        formData.append('sample', sample)
      }

      const res = await fetch('/api/preview', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })
      if (res.status === 401) {
        clearSession()
        navigate('/login')
        return
      }
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load dataset')
      }
      setDataset(data)
      setSourceRef(file ? { file } : { sample })
      setSearchQuery('')
      setCurrentPage(1)
    } catch (err) {
      setError(err.message || 'Unable to preview CSV file.')
    } finally {
      setLoading(false)
    }
  }

  const runBatchScoring = async () => {
    if (!sourceRef) return
    setError('')
    setScoring(true)
    try {
      const formData = new FormData()
      formData.append('model', selectedModel)
      if (sourceRef.file) {
        formData.append('datasetfile', sourceRef.file)
      } else if (sourceRef.sample) {
        formData.append('sample', sourceRef.sample)
      }

      const res = await fetch('/api/predict-batch', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })
      if (res.status === 401) {
        clearSession()
        navigate('/login')
        return
      }
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Batch scoring failed')
      }
      setBatchResult(data)
      setFlaggedOnly(false)
      setCurrentPage(1)
    } catch (err) {
      setError(err.message || 'Unable to run batch scoring.')
    } finally {
      setScoring(false)
    }
  }

  const exportScoredCsv = () => {
    if (!batchResult?.csvContent) return
    const blob = new Blob([batchResult.csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const baseName = (batchResult.fileName || 'dataset').replace(/\.csv$/i, '')
    link.href = url
    link.download = `${baseName}_scored_${batchResult.model}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      uploadFileOrSample({ file })
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      uploadFileOrSample({ file })
    }
  }

  const activeColumns = useMemo(() => {
    if (batchResult?.columns) {
      const cols = batchResult.columns
      const priority = cols.filter((c) => c === 'Predicted_Label' || c === 'Fraud_Probability_Pct')
      const rest = cols.filter((c) => c !== 'Predicted_Label' && c !== 'Fraud_Probability_Pct')
      return [...priority, ...rest]
    }
    return dataset?.columns || []
  }, [batchResult, dataset])

  const canInspectRows = useMemo(() => {
    const cols = dataset?.columns || []
    return cols.includes('Transaction Amount') && cols.includes('Payment Method')
  }, [dataset])

  const filteredRows = useMemo(() => {
    const sourceRows = batchResult?.rows || dataset?.rows || []
    let rows = sourceRows
    if (batchResult && flaggedOnly) {
      rows = rows.filter((r) => r.Predicted_Label === 'Fraudulent')
    }
    const q = searchQuery.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((row) =>
      Object.values(row).some((val) => String(val).toLowerCase().includes(q))
    )
  }, [batchResult, dataset, flaggedOnly, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const pagedRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#3A2C1A]">Scan CSV Dataset</h1>
        <p className="mt-1 text-sm text-[#6E5A42]">
          Upload an order CSV spreadsheet, scan every row for fraud, and inspect or export flagged transactions.
        </p>
      </div>

      {/* 3-Step Friendly Progress Strip */}
      <nav aria-label="Dataset scanning progress" className="grid gap-3 sm:grid-cols-3">
        {[
          { num: 1, title: '1. Choose a CSV File', desc: 'Upload your file or pick a sample' },
          { num: 2, title: '2. Scan All Orders', desc: 'Run the fraud classifier on every row' },
          { num: 3, title: '3. Inspect or Export', desc: 'Filter flagged orders or save CSV' },
        ].map((step) => {
          const done = currentStep > step.num
          const active = currentStep === step.num
          return (
            <div
              key={step.num}
              className={`rounded-xl border px-4 py-3 transition-colors ${
                active
                  ? 'border-[#D98A3D] bg-[#FBF0DE]'
                  : done
                  ? 'border-[#C9DBAA] bg-[#EEF3DC]'
                  : 'border-[#EFE3C9] bg-[#FFFDF8]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold ${
                    active ? 'text-[#9A571A]' : done ? 'text-[#355E2E]' : 'text-[#78634A]'
                  }`}
                >
                  {step.title}
                </span>
                {done && <CheckCircle2 className="h-4 w-4 text-[#4D7C3F]" aria-hidden="true" />}
              </div>
              <p className="mt-0.5 text-xs text-[#6E5A42]">{step.desc}</p>
            </div>
          )
        })}
      </nav>

      {/* Upload Dropzone Card */}
      <section aria-labelledby="upload-heading" className="rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] p-6 shadow-xs">
        <h2 id="upload-heading" className="text-base font-semibold text-[#3A2C1A]">
          Select Transaction CSV
        </h2>

        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition-colors ${
            dragActive
              ? 'border-[#D98A3D] bg-[#FBF0DE]/80'
              : 'border-[#DFCCA8] bg-[#F8F1E1]/60 hover:border-[#D98A3D]'
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#EBD2AE] bg-[#FBF0DE] text-[#D98A3D]">
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#3A2C1A]">Drag and drop your CSV spreadsheet here</p>
          <p className="mt-1 text-xs text-[#78634A]">
            Or try one of the included datasets below in a single click
          </p>

          <input
            ref={fileInputRef}
            id="datasetfile"
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="sr-only"
          />

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={loading || scoring}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#D98A3D] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#C2762B] disabled:opacity-60 min-h-[44px]"
            >
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Loading CSV...' : 'Browse CSV File'}</span>
            </button>

            <button
              type="button"
              disabled={loading || scoring}
              onClick={() => uploadFileOrSample({ sample: 'test' })}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DFCCA8] bg-white px-4 py-2.5 text-sm font-medium text-[#3A2C1A] hover:bg-[#F7EFE0] disabled:opacity-60 min-h-[44px]"
            >
              <Database className="h-4 w-4 text-[#856F54]" aria-hidden="true" />
              <span>Load Quick Sample (8 orders)</span>
            </button>

            <button
              type="button"
              disabled={loading || scoring}
              onClick={() => uploadFileOrSample({ sample: 'upload' })}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DFCCA8] bg-white px-4 py-2.5 text-sm font-medium text-[#3A2C1A] hover:bg-[#F7EFE0] disabled:opacity-60 min-h-[44px]"
            >
              <Database className="h-4 w-4 text-[#856F54]" aria-hidden="true" />
              <span>Load Full Dataset (4,249 orders)</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#E5B8AF] bg-[#FAE3DF] px-4 py-3 text-sm text-[#943326]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C94A38]" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Dataset Preview & Batch Scoring */}
      {dataset && (
        <section aria-labelledby="preview-heading" className="space-y-4">
          <div className="flex flex-col gap-4 rounded-2xl border border-[#EBD2AE] bg-[#FBF0DE]/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D98A3D] text-white">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#3A2C1A]">Ready to Scan for Fraud</h2>
                <p className="text-xs text-[#6E5A42]">
                  Run the selected classifier across all {dataset.totalRows.toLocaleString()} orders in{' '}
                  <span className="font-semibold text-[#3A2C1A]">{dataset.fileName}</span>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label htmlFor="batch-model" className="sr-only">
                Scoring Model
              </label>
              <select
                id="batch-model"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="min-h-[42px] rounded-xl border border-[#DFCCA8] bg-white px-3 py-2 text-sm font-medium text-[#3A2C1A] focus:border-[#D98A3D] focus:outline-none"
              >
                <option value="StackingClassifier">Smart Ensemble (StackingClassifier)</option>
                <option value="XGBClassifier">Fast Boosted Tree (XGBClassifier)</option>
              </select>

              <button
                type="button"
                disabled={scoring}
                onClick={runBatchScoring}
                className="inline-flex items-center gap-2 rounded-xl bg-[#D98A3D] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#C2762B] disabled:opacity-60 min-h-[42px]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{scoring ? 'Scanning...' : 'Scan All Orders'}</span>
              </button>

              {batchResult && (
                <button
                  type="button"
                  onClick={exportScoredCsv}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#C9DBAA] bg-[#EEF3DC] px-4 py-2 text-sm font-semibold text-[#355E2E] shadow-xs transition-colors hover:bg-[#E1EBC7] min-h-[42px]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download Scored CSV</span>
                </button>
              )}
            </div>
          </div>

          {batchResult ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#EFE3C9] bg-[#FFFDF8] p-4 shadow-xs">
                <p className="text-xs font-medium text-[#78634A]">Orders Scanned</p>
                <p className="mt-1 tabular-nums text-xl font-bold text-[#3A2C1A]">
                  {batchResult.totalRows.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5B8AF] bg-[#FAE3DF]/70 p-4 shadow-xs">
                <p className="text-xs font-medium text-[#943326]">Flagged as Fraud</p>
                <p className="mt-1 tabular-nums text-xl font-bold text-[#943326]">
                  {batchResult.flaggedCount.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-[#C9DBAA] bg-[#EEF3DC]/80 p-4 shadow-xs">
                <p className="text-xs font-medium text-[#355E2E]">Look Safe</p>
                <p className="mt-1 tabular-nums text-xl font-bold text-[#355E2E]">
                  {batchResult.safeCount.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-[#EFE3C9] bg-[#FFFDF8] p-4 shadow-xs">
                <p className="text-xs font-medium text-[#78634A]">Flagged Rate (Thr {batchResult.thresholdPct}%)</p>
                <p className="mt-1 tabular-nums text-xl font-bold text-[#9A571A]">{batchResult.fraudRatePct}%</p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#EFE3C9] bg-[#FFFDF8] p-4 shadow-xs">
                <p className="text-xs font-medium text-[#78634A]">Loaded File</p>
                <p className="mt-1 truncate text-base font-bold text-[#3A2C1A]">{dataset.fileName}</p>
              </div>
              <div className="rounded-xl border border-[#EFE3C9] bg-[#FFFDF8] p-4 shadow-xs">
                <p className="text-xs font-medium text-[#78634A]">Total Orders</p>
                <p className="mt-1 tabular-nums text-xl font-bold text-[#3A2C1A]">
                  {dataset.totalRows.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-[#EFE3C9] bg-[#FFFDF8] p-4 shadow-xs">
                <p className="text-xs font-medium text-[#78634A]">Columns</p>
                <p className="mt-1 tabular-nums text-xl font-bold text-[#3A2C1A]">{dataset.totalColumns}</p>
              </div>
              <div className="rounded-xl border border-[#EFE3C9] bg-[#FFFDF8] p-4 shadow-xs">
                <p className="text-xs font-medium text-[#78634A]">Existing Labels</p>
                {dataset.fraudCount !== null ? (
                  <p className="mt-1 tabular-nums text-sm font-semibold text-[#3A2C1A]">
                    <span className="text-[#943326]">{dataset.fraudCount.toLocaleString()} Fraud</span> ·{' '}
                    <span className="text-[#355E2E]">{dataset.legitCount.toLocaleString()} Safe</span>
                  </p>
                ) : (
                  <p className="mt-1 text-sm font-medium text-[#78634A]">Unlabeled CSV</p>
                )}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] shadow-xs">
            <div className="flex flex-col gap-3 border-b border-[#EFE3C9] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#4D7C3F]" aria-hidden="true" />
                <h2 id="preview-heading" className="text-base font-semibold text-[#3A2C1A]">
                  {batchResult
                    ? `Scan Results (${batchResult.displayedRows} of ${batchResult.totalRows.toLocaleString()} shown)`
                    : `Preview (${dataset.displayedRows} of ${dataset.totalRows.toLocaleString()} shown)`}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {batchResult && (
                  <button
                    type="button"
                    aria-pressed={flaggedOnly}
                    onClick={() => {
                      setFlaggedOnly((prev) => !prev)
                      setCurrentPage(1)
                    }}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold transition-colors min-h-[40px] ${
                      flaggedOnly
                        ? 'bg-[#C94A38] text-white'
                        : 'border border-[#DFCCA8] bg-white text-[#6E5A42] hover:bg-[#F7EFE0]'
                    }`}
                  >
                    {flaggedOnly ? 'Showing Flagged Only' : 'Show Flagged Only'}
                  </button>
                )}

                <search className="relative">
                  <label htmlFor="table-search" className="sr-only">
                    Filter rows
                  </label>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#856F54]"
                    aria-hidden="true"
                  />
                  <input
                    id="table-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setCurrentPage(1)
                    }}
                    placeholder="Search orders..."
                    className="min-h-[40px] rounded-xl border border-[#DFCCA8] bg-white py-1.5 pr-3 pl-9 text-sm text-[#3A2C1A] placeholder:text-[#9C876E] focus:border-[#D98A3D] focus:outline-none focus:ring-2 focus:ring-[#D98A3D]/25"
                  />
                </search>

                <div className="flex items-center gap-2 text-sm text-[#6E5A42]">
                  <label htmlFor="page-size" className="font-medium">
                    Rows:
                  </label>
                  <select
                    id="page-size"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value))
                      setCurrentPage(1)
                    }}
                    className="min-h-[40px] rounded-xl border border-[#DFCCA8] bg-white px-2.5 py-1.5 text-sm text-[#3A2C1A] focus:border-[#D98A3D] focus:outline-none"
                  >
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#EFE3C9] text-left text-sm">
                <thead className="bg-[#F8F1E1]">
                  <tr>
                    {canInspectRows && (
                      <th
                        scope="col"
                        className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#6E5A42]"
                      >
                        Inspect
                      </th>
                    )}
                    {activeColumns.map((col) => (
                      <th
                        key={col}
                        scope="col"
                        className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#6E5A42]"
                      >
                        {col.replace(/_/g, ' ')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3C9]/70 bg-white">
                  {pagedRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={activeColumns.length + (canInspectRows ? 1 : 0)}
                        className="px-4 py-8 text-center text-sm text-[#78634A]"
                      >
                        No matching orders found.
                      </td>
                    </tr>
                  ) : (
                    pagedRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#FFFBF2]">
                        {canInspectRows && (
                          <td className="whitespace-nowrap px-4 py-3">
                            <button
                              type="button"
                              onClick={() => {
                                const prefill = mapRowToPrefill(row, selectedModel)
                                if (prefill) navigate('/prediction', { state: { prefill } })
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#EBD2AE] bg-[#FBF0DE] px-2.5 py-1 text-xs font-semibold text-[#9A571A] hover:bg-[#EFE3C9] min-h-[32px]"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Inspect</span>
                            </button>
                          </td>
                        )}
                        {activeColumns.map((col) => (
                          <td
                            key={col}
                            className="max-w-[240px] truncate whitespace-nowrap px-4 py-3 text-[#3A2C1A] tabular-nums"
                            title={row[col]}
                          >
                            {col === 'Predicted_Label' || col === 'Is Fraudulent' ? (
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  ['1', 'fraudulent', 'true', 'yes'].includes(String(row[col]).toLowerCase())
                                    ? 'bg-[#FAE3DF] text-[#943326] ring-1 ring-[#E5B8AF]'
                                    : 'bg-[#EEF3DC] text-[#355E2E] ring-1 ring-[#C9DBAA]'
                                }`}
                              >
                                {row[col]}
                              </span>
                            ) : col === 'Fraud_Probability_Pct' ? (
                              <span className="font-semibold text-[#3A2C1A]">{row[col]}%</span>
                            ) : (
                              row[col]
                            )}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EFE3C9] px-4 py-3 sm:flex-row">
              <p className="text-xs text-[#6E5A42] tabular-nums">
                Showing {filteredRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filteredRows.length)} of {filteredRows.length} matching rows
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DFCCA8] bg-white px-3 py-1.5 text-xs font-medium text-[#3A2C1A] hover:bg-[#F7EFE0] disabled:cursor-not-allowed disabled:opacity-50 min-h-[36px]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <span className="tabular-nums text-xs font-medium text-[#3A2C1A]">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DFCCA8] bg-white px-3 py-1.5 text-xs font-medium text-[#3A2C1A] hover:bg-[#F7EFE0] disabled:cursor-not-allowed disabled:opacity-50 min-h-[36px]"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
