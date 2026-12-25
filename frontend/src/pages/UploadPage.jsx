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

const SCAN_STEPS = [
  { title: 'Choose a CSV File', desc: 'Upload your file or pick a sample' },
  { title: 'Scan All Orders', desc: 'Run the fraud classifier on every row' },
  { title: 'Inspect or Export', desc: 'Filter flagged orders or save CSV' },
]

// Columns that decide an order come first in the table; long IDs and addresses follow
const LEADING_COLUMNS = [
  'Transaction Amount',
  'Payment Method',
  'Product Category',
  'Quantity',
  'Customer Age',
  'Device Used',
  'Account Age Days',
  'Transaction Hour',
  'Address Match',
  'Is Fraudulent',
  'Transaction Date',
  'Id',
  'Customer Location',
]
const NUMBER_COLUMNS = new Set([
  'Transaction Amount',
  'Quantity',
  'Customer Age',
  'Account Age Days',
  'Transaction Hour',
  'Id',
])

function isFraudLabel(value) {
  return ['1', 'fraudulent', 'true', 'yes'].includes(String(value).toLowerCase())
}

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

function LabelTag({ value, withIcon = false }) {
  const fraud = isFraudLabel(value)
  const Icon = fraud ? ShieldAlert : CheckCircle2
  return (
    <span className={fraud ? 'tag tag-fraud' : 'tag tag-safe'}>
      {withIcon && <Icon size={14} aria-hidden="true" />}
      {value}
    </span>
  )
}

function Stat({ label, color, text = false, children }) {
  return (
    <div>
      <dt>
        {color && <i style={{ background: color }} />}
        {label}
      </dt>
      <dd className={text ? 'is-text' : undefined}>{children}</dd>
    </div>
  )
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
    // The verdict and score have their own pinned columns, so they are left out here once a scan has run
    const cols = batchResult?.columns
      ? batchResult.columns.filter((c) => c !== 'Predicted_Label' && c !== 'Fraud_Probability_Pct')
      : dataset?.columns || []
    return [...LEADING_COLUMNS.filter((c) => cols.includes(c)), ...cols.filter((c) => !LEADING_COLUMNS.includes(c))]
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

  const busy = loading || scoring

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Scan CSV Dataset</h1>
          <p>Upload an order CSV spreadsheet, scan every row for fraud, and inspect or export flagged transactions.</p>
        </div>
      </div>

      <ol aria-label="Dataset scanning progress" className="steps">
        {SCAN_STEPS.map(({ title, desc }, idx) => {
          const num = idx + 1
          const state = currentStep > num ? 'is-done' : currentStep === num ? 'is-current' : undefined
          return (
            <li key={title} data-step={num} className={state} aria-current={currentStep === num ? 'step' : undefined}>
              <strong>{title}</strong>
              <small>{desc}</small>
            </li>
          )
        })}
      </ol>

      <section
        aria-label="Select Transaction CSV"
        onDragOver={(e) => {
          e.preventDefault()
          setDragActive(true)
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`dropzone${dataset ? ' is-compact' : ''}${dragActive ? ' is-over' : ''}`}
      >
        <UploadCloud size={dataset ? 24 : 34} aria-hidden="true" />
        <strong>Drag and drop your CSV spreadsheet here</strong>
        <p>Or try one of the included datasets below in a single click</p>

        {/* Opened by the Browse button, so it stays out of the tab order */}
        <input
          ref={fileInputRef}
          id="datasetfile"
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
        />

        <div className="btn-row">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className={dataset ? 'btn' : 'btn btn-primary'}
          >
            <FileSpreadsheet size={17} aria-hidden="true" />
            {loading ? 'Loading CSV...' : 'Browse CSV File'}
          </button>
          <button type="button" disabled={busy} onClick={() => uploadFileOrSample({ sample: 'test' })} className="btn">
            <Database size={17} aria-hidden="true" />
            Load Quick Sample (8 orders)
          </button>
          <button type="button" disabled={busy} onClick={() => uploadFileOrSample({ sample: 'upload' })} className="btn">
            <Database size={17} aria-hidden="true" />
            Load Full Dataset (4,249 orders)
          </button>
        </div>
      </section>

      {error && (
        <div role="alert" className="notice">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Dataset preview and batch scoring */}
      {dataset && (
        <section aria-labelledby="preview-heading">
          <div className="scan-bar">
            <div>
              <h2>Ready to Scan for Fraud</h2>
              <p>
                Run the selected classifier across all {dataset.totalRows.toLocaleString()} orders in{' '}
                <strong>{dataset.fileName}</strong>.
              </p>
            </div>
            <div className="btn-row">
              <select
                id="batch-model"
                aria-label="Scoring Model"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="select"
              >
                <option value="StackingClassifier">Smart Ensemble (StackingClassifier)</option>
                <option value="XGBClassifier">Fast Boosted Tree (XGBClassifier)</option>
              </select>
              <button type="button" disabled={scoring} onClick={runBatchScoring} className="btn btn-primary">
                <Play size={16} aria-hidden="true" />
                {scoring ? 'Scanning...' : 'Scan All Orders'}
              </button>
              {batchResult && (
                <button type="button" onClick={exportScoredCsv} className="btn">
                  <Download size={17} aria-hidden="true" />
                  Download Scored CSV
                </button>
              )}
            </div>
          </div>

          {batchResult ? (
            <>
              <dl className="stat-row">
                <Stat label="Orders Scanned">{batchResult.totalRows.toLocaleString()}</Stat>
                <Stat label="Flagged as Fraud" color="var(--fraud)">
                  {batchResult.flaggedCount.toLocaleString()}
                </Stat>
                <Stat label="Look Safe" color="var(--safe)">
                  {batchResult.safeCount.toLocaleString()}
                </Stat>
                <Stat label={`Flagged Rate (Thr ${batchResult.thresholdPct}%)`}>{batchResult.fraudRatePct}%</Stat>
              </dl>
              <div
                className="share-bar"
                role="img"
                aria-label={`${batchResult.flaggedCount} flagged, ${batchResult.safeCount} safe`}
              >
                <i style={{ flex: batchResult.flaggedCount, background: 'var(--fraud)' }} />
                <i style={{ flex: batchResult.safeCount, background: 'var(--safe)' }} />
              </div>
            </>
          ) : (
            <dl className="stat-row">
              <Stat label="Loaded File" text>
                {dataset.fileName}
              </Stat>
              <Stat label="Total Orders">{dataset.totalRows.toLocaleString()}</Stat>
              <Stat label="Columns">{dataset.totalColumns}</Stat>
              <Stat label="Existing Labels" text>
                {dataset.fraudCount !== null
                  ? `${dataset.fraudCount.toLocaleString()} Fraud · ${dataset.legitCount.toLocaleString()} Safe`
                  : 'Unlabeled CSV'}
              </Stat>
            </dl>
          )}

          <div className="table-tools">
            <h2 id="preview-heading">
              {batchResult
                ? `Scan Results (${batchResult.displayedRows} of ${batchResult.totalRows.toLocaleString()} shown)`
                : `Preview (${dataset.displayedRows} of ${dataset.totalRows.toLocaleString()} shown)`}
            </h2>
            {batchResult && (
              <button
                type="button"
                aria-pressed={flaggedOnly}
                onClick={() => {
                  setFlaggedOnly((prev) => !prev)
                  setCurrentPage(1)
                }}
                className="btn"
              >
                {flaggedOnly ? 'Showing Flagged Only' : 'Show Flagged Only'}
              </button>
            )}
            <search className="table-search">
              <Search size={16} aria-hidden="true" />
              <input
                id="table-search"
                type="search"
                aria-label="Filter rows"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search orders..."
                className="input"
              />
            </search>
            <label className="table-size">
              Rows:
              <select
                id="page-size"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value))
                  setCurrentPage(1)
                }}
                className="select"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="table-wrap" tabIndex={0} role="region" aria-label="Order rows">
            <table className={canInspectRows ? 'data-table can-inspect' : 'data-table'}>
              <thead>
                <tr>
                  {canInspectRows && (
                    <th scope="col" className="is-pinned col-inspect">
                      Inspect
                    </th>
                  )}
                  {batchResult && (
                    <>
                      <th scope="col" className="is-pinned col-label">
                        Predicted Label
                      </th>
                      <th scope="col" className="is-pinned col-score">
                        Fraud Probability
                      </th>
                    </>
                  )}
                  {activeColumns.map((col) => (
                    <th key={col} scope="col" className={NUMBER_COLUMNS.has(col) ? 'is-number' : undefined}>
                      {col.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagedRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={activeColumns.length + (canInspectRows ? 1 : 0) + (batchResult ? 2 : 0)}
                      className="table-empty"
                    >
                      No matching orders found.
                    </td>
                  </tr>
                ) : (
                  pagedRows.map((row, idx) => (
                    <tr key={idx}>
                      {canInspectRows && (
                        <td className="is-pinned col-inspect">
                          <button
                            type="button"
                            onClick={() => {
                              const prefill = mapRowToPrefill(row, selectedModel)
                              if (prefill) navigate('/prediction', { state: { prefill } })
                            }}
                            className="btn"
                          >
                            <Eye size={14} aria-hidden="true" />
                            Inspect
                          </button>
                        </td>
                      )}
                      {batchResult && (
                        <>
                          <td className="is-pinned col-label">
                            <LabelTag value={row.Predicted_Label} withIcon />
                          </td>
                          <td className="is-pinned col-score">
                            <span
                              className="score-cell"
                              style={{
                                '--fill': `${row.Fraud_Probability_Pct}%`,
                                '--tone': isFraudLabel(row.Predicted_Label) ? 'var(--fraud)' : 'var(--safe)',
                              }}
                            >
                              <b>{row.Fraud_Probability_Pct}%</b>
                              <i />
                            </span>
                          </td>
                        </>
                      )}
                      {activeColumns.map((col) => (
                        <td key={col} title={row[col]} className={NUMBER_COLUMNS.has(col) ? 'is-number' : undefined}>
                          {col === 'Is Fraudulent' || col === 'Predicted_Label' ? (
                            <LabelTag value={row[col]} />
                          ) : col === 'Fraud_Probability_Pct' ? (
                            `${row[col]}%`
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

          <div className="pager">
            <span>
              Showing {filteredRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredRows.length)} of {filteredRows.length} matching rows
            </span>
            <div>
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="btn"
              >
                <ChevronLeft size={15} aria-hidden="true" />
                Prev
              </button>
              <span>
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="btn"
              >
                Next
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
