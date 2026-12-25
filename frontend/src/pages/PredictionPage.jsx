import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { jsPDF } from 'jspdf'
import { useAuth } from '../context/AuthContext'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'

const PAYMENT_OPTIONS = [
  { value: '0', label: 'PayPal' },
  { value: '1', label: 'Credit Card' },
  { value: '2', label: 'Debit Card' },
  { value: '3', label: 'Bank Transfer' },
]

const CATEGORY_OPTIONS = [
  { value: '0', label: 'Electronics' },
  { value: '1', label: 'Toys & Games' },
  { value: '2', label: 'Clothing' },
  { value: '3', label: 'Home & Garden' },
  { value: '4', label: 'Health & Beauty' },
]

const DEVICE_OPTIONS = [
  { value: '0', label: 'Desktop' },
  { value: '1', label: 'Tablet' },
  { value: '2', label: 'Mobile' },
]

const ADDRESS_OPTIONS = [
  { value: '1', label: 'Yes (Matches Billing)' },
  { value: '0', label: 'No (Mismatch)' },
]

const SCENARIO_PRESETS = [
  {
    id: 'safe',
    label: 'Safe Everyday Order',
    badge: 'Low Risk',
    tone: 'safe',
    values: {
      Transaction_Amount: '45.50',
      Payment_Method: '1',
      Product_Category: '2',
      Quantity: '1',
      Customer_Age: '36',
      Device_Used: '0',
      Account_Age_Days: '320',
      Transaction_Hour: '14',
      Address_Match: '1',
    },
  },
  {
    id: 'new_account',
    label: 'Suspicious New Account',
    badge: 'High Risk',
    tone: 'fraud',
    values: {
      Transaction_Amount: '890.00',
      Payment_Method: '1',
      Product_Category: '0',
      Quantity: '3',
      Customer_Age: '24',
      Device_Used: '2',
      Account_Age_Days: '2',
      Transaction_Hour: '3',
      Address_Match: '0',
    },
  },
  {
    id: 'late_night',
    label: 'High-Value Late Night',
    badge: 'Review',
    tone: 'amber',
    values: {
      Transaction_Amount: '620.00',
      Payment_Method: '0',
      Product_Category: '0',
      Quantity: '2',
      Customer_Age: '29',
      Device_Used: '2',
      Account_Age_Days: '14',
      Transaction_Hour: '2',
      Address_Match: '1',
    },
  },
]

const DEFAULT_MODEL_OPTIONS = [
  { value: 'StackingClassifier', label: 'Smart Ensemble (StackingClassifier)' },
  { value: 'XGBClassifier', label: 'Fast Boosted Tree (XGBClassifier)' },
]

const INITIAL_FORM = {
  Transaction_Amount: '',
  Payment_Method: '0',
  Product_Category: '0',
  Quantity: '1',
  Customer_Age: '',
  Device_Used: '0',
  Account_Age_Days: '',
  Transaction_Hour: '12',
  Address_Match: '1',
  Model: 'StackingClassifier',
}

const HISTORY_KEY = 'fraudguard_recent_predictions'

function formatHourLabel(hourRaw) {
  const h = Number(hourRaw)
  if (Number.isNaN(h) || h < 0 || h > 23) return 'Enter 0–23'
  const period = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  const partOfDay =
    h <= 5 ? 'Late Night' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : h < 21 ? 'Evening' : 'Night'
  return `${h12}:00 ${period} · ${partOfDay}`
}

function getImpactTag(contribution) {
  const abs = Math.abs(contribution)
  if (contribution >= 0) {
    return abs >= 0.75 ? 'Raises Risk (Strong)' : 'Raises Risk'
  }
  return abs >= 0.75 ? 'Lowers Risk (Strong)' : 'Lowers Risk'
}

// The API sends names in lower case ("credit card"), next to values that must stay as they are ("2 days")
function titleCase(text) {
  return /\d/.test(text) ? text : String(text).replace(/(^|\s)[a-z]/g, (letter) => letter.toUpperCase())
}

// Scrolls to a panel only when it changed out of sight, e.g. after submitting from the bottom of the form on a phone
function revealIfHidden(element) {
  const top = element?.getBoundingClientRect().top
  if (top === undefined || (top >= 0 && top < window.innerHeight * 0.7)) return
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' })
}

function Required() {
  return (
    <span className="field-required" aria-hidden="true">
      *
    </span>
  )
}

function NumberField({ name, label, hint, unit, currency, value, onChange, ...inputProps }) {
  return (
    <div>
      <label htmlFor={name} className="field-label">
        {label} <Required />
      </label>
      <div className="input-wrap">
        {(unit || currency) && (
          <span className={currency ? 'input-unit input-currency' : 'input-unit'} aria-hidden="true">
            {currency || unit}
          </span>
        )}
        <input
          id={name}
          name={name}
          type="number"
          required
          aria-describedby={`${name}-hint`}
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          className="input"
          {...inputProps}
        />
      </div>
      <p id={`${name}-hint`} className="field-hint">
        {hint}
      </p>
    </div>
  )
}

function ChoiceGroup({ name, label, showLabel = true, options, value, onChange, half = false, className = '' }) {
  const labelProps = showLabel ? { 'aria-labelledby': `${name}-label` } : { 'aria-label': label }
  return (
    <div className={half ? 'field-half' : 'field-wide'}>
      {showLabel && (
        <span id={`${name}-label`} className="field-label">
          {label} <Required />
        </span>
      )}
      <div role="radiogroup" {...labelProps} className={`choices ${className}`}>
        {options.map((opt) => (
          <label key={opt.value}>
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={value === opt.value}
              onChange={(e) => onChange(name, e.target.value)}
            />
            <span>
              {opt.label}
              {opt.subLabel && <small>{opt.subLabel}</small>}
            </span>
          </label>
        ))}
      </div>
    </div>
  )
}

function VerdictTag({ fraud, children }) {
  const Icon = fraud ? ShieldAlert : CheckCircle2
  return (
    <span className={fraud ? 'tag tag-fraud' : 'tag tag-safe'}>
      <Icon size={14} aria-hidden="true" />
      {children}
    </span>
  )
}

function RiskScore({ score, threshold }) {
  const hasThreshold = threshold !== undefined
  // The caption hangs under the marker, and flips to its left when the marker is near the right edge
  const caption = threshold > 55 ? { paddingRight: `${100 - threshold}%`, textAlign: 'right' } : { paddingLeft: `${threshold}%` }
  return (
    <>
      <div
        className="risk-gauge"
        role="img"
        aria-label={`${score}% on a scale of 0 to 100${hasThreshold ? `, flagged above ${threshold}%` : ''}`}
      >
        <i style={{ width: `${Math.min(100, Math.max(2, score))}%` }} />
        {hasThreshold && <b style={{ left: `${threshold}%` }} />}
      </div>
      {hasThreshold && (
        <p className="risk-threshold" style={caption}>
          Flagged above {threshold}%
        </p>
      )}
    </>
  )
}

function RiskDrivers({ drivers, source }) {
  const maxAbs = Math.max(...drivers.map((d) => Math.abs(d.contribution)), 0.05)
  return (
    <div>
      <h3 className="text-base font-semibold">Why the Model Gave This Score</h3>
      <ul className="drivers">
        {drivers.map((driver) => {
          const size = Math.abs(driver.contribution)
          return (
            <li key={driver.feature} className={driver.direction === 'risk_up' ? 'driver-up' : 'driver-down'}>
              <span>
                <strong>{driver.feature}</strong> {driver.displayValue && <em>{titleCase(driver.displayValue)}</em>}
              </span>
              <span className="driver-value">
                {driver.contribution >= 0 ? '+' : '−'}
                {size.toFixed(2)}
              </span>
              <span className="driver-bar">
                <i style={{ width: `${Math.max(4, (size / maxAbs) * 100)}%` }} />
                <small>{getImpactTag(driver.contribution)}</small>
              </span>
            </li>
          )
        })}
      </ul>
      <small>{source}</small>
    </div>
  )
}

export default function PredictionPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { clearSession } = useAuth()
  const [form, setForm] = useState(INITIAL_FORM)
  const [samples, setSamples] = useState([])
  const [modelOptions, setModelOptions] = useState(DEFAULT_MODEL_OPTIONS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const verdictRef = useRef(null)
  const errorRef = useRef(null)
  const [history, setHistory] = useState(() => {
    try {
      const saved = sessionStorage.getItem(HISTORY_KEY)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const scorePayload = useCallback(
    async (payloadToScore) => {
      setError('')
      setLoading(true)
      try {
        const res = await fetch('/api/predict', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payloadToScore),
        })
        if (res.status === 401) {
          clearSession()
          navigate('/login')
          return
        }
        const data = await res.json()
        if (!res.ok) {
          throw new Error(data.error || 'Prediction failed')
        }
        setResult(data)
        const entry = {
          id: Date.now(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          formSnapshot: { ...payloadToScore },
          result: data,
        }
        setHistory((prev) => {
          const next = [entry, ...prev].slice(0, 6)
          try {
            sessionStorage.setItem(HISTORY_KEY, JSON.stringify(next))
          } catch {}
          return next
        })
      } catch (err) {
        setError(err.message || 'Unable to score transaction.')
      } finally {
        setLoading(false)
      }
    },
    [clearSession, navigate]
  )

  useEffect(() => {
    fetch('/api/sample-transactions', { credentials: 'include' })
      .then((res) => {
        if (res.status === 401) {
          clearSession()
          navigate('/login')
          return { samples: [] }
        }
        return res.ok ? res.json() : { samples: [] }
      })
      .then((data) => setSamples(data.samples || []))
      .catch(() => {})

    fetch('/api/performance')
      .then((res) => (res.ok ? res.json() : { models: [] }))
      .then((data) => {
        if (data.models?.length) {
          setModelOptions(
            data.models.map((m) => ({
              value: m.name,
              label:
                m.name === 'StackingClassifier'
                  ? `Smart Ensemble · ${m.testAccuracy}% Accurate`
                  : `Fast Boosted Tree · ${m.testAccuracy}% Accurate`,
              subLabel: `${m.name} (ROC-AUC ${m.rocAuc?.toFixed(2) ?? '—'})`,
            }))
          )
        }
      })
      .catch(() => {})
  }, [clearSession, navigate])

  useEffect(() => {
    const prefill = location.state?.prefill
    if (prefill) {
      const merged = { ...INITIAL_FORM, ...prefill }
      setForm(merged)
      scorePayload(merged)
    }
  }, [location.state, scorePayload])

  useEffect(() => {
    if (result) revealIfHidden(verdictRef.current)
  }, [result])

  useEffect(() => {
    if (error) revealIfHidden(errorRef.current)
  }, [error])

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    if (error) setError('')
  }

  const loadValues = (values, autoRun = false) => {
    const merged = { ...form, ...values }
    setForm(merged)
    setError('')
    setResult(null)
    if (autoRun) {
      scorePayload(merged)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await scorePayload(form)
  }

  const handleDownloadPdf = () => {
    if (!result) return
    const doc = new jsPDF()
    doc.setFontSize(18)
    doc.setTextColor(58, 44, 26)
    doc.text('Stop Fraudulent Orders Before They Ship', 14, 20)
    doc.setFontSize(11)
    doc.setTextColor(110, 90, 66)
    doc.text(`FraudGuard ML Report · Generated ${new Date().toLocaleString()}`, 14, 28)

    doc.setFontSize(13)
    if (result.isFraudulent) {
      doc.setTextColor(201, 74, 56)
    } else {
      doc.setTextColor(77, 124, 63)
    }
    doc.text(`Verdict: ${result.prediction}`, 14, 40)

    doc.setFontSize(11)
    doc.setTextColor(58, 44, 26)
    if (result.fraudProbability !== null) {
      doc.text(`Estimated Fraud Probability: ${result.fraudProbability}%`, 14, 48)
    }
    doc.text(`Model Used: ${result.model}`, 14, 56)

    const rows = [
      ['Transaction Amount', `$${result.summary.Transaction_Amount}`],
      ['Payment Method', result.summary.Payment_Method],
      ['Product Category', result.summary.Product_Category],
      ['Quantity', String(result.summary.Quantity)],
      ['Customer Age', String(result.summary.Customer_Age)],
      ['Device Used', result.summary.Device_Used],
      ['Account Age Days', String(result.summary.Account_Age_Days)],
      ['Transaction Hour', String(result.summary.Transaction_Hour)],
      ['Address Match', result.summary.Address_Match],
    ]

    let y = 70
    doc.setFontSize(11)
    doc.setFillColor(239, 227, 201)
    doc.rect(14, y - 6, 182, 8, 'F')
    doc.text('Feature', 18, y)
    doc.text('Value', 110, y)
    y += 8

    rows.forEach(([label, value], i) => {
      if (i % 2 === 1) {
        doc.setFillColor(255, 251, 242)
        doc.rect(14, y - 5, 182, 8, 'F')
      }
      doc.text(label, 18, y)
      doc.text(value, 110, y)
      y += 8
    })

    doc.save('Fraudulent.pdf')
  }

  const checkoutHour = form.Transaction_Hour === '' ? 12 : Number(form.Transaction_Hour)
  const fraudTone = { '--tone': 'var(--fraud)' }
  const safeTone = { '--tone': 'var(--safe)' }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Check Single Order</h1>
          <p>Pick a quick scenario below or fill out the order details to check fraud risk in real time.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(INITIAL_FORM)
            setResult(null)
            setError('')
          }}
          className="btn"
        >
          <RotateCcw size={16} aria-hidden="true" />
          Clear Form
        </button>
      </div>

      {/* Quick presets and real test cases */}
      <section aria-label="Quick scenarios and sample test cases" className="quick-try">
        <span>1-Click Try It</span>
        <div className="chip-row">
          {SCENARIO_PRESETS.map((preset) => (
            <button key={preset.id} type="button" onClick={() => loadValues(preset.values, true)} className="chip">
              {preset.label}
              <span className={`tag tag-${preset.tone}`}>{preset.badge}</span>
            </button>
          ))}
        </div>

        {samples.length > 0 && (
          <>
            <span>Dataset samples</span>
            <div className="chip-row">
              {samples.slice(0, 5).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    loadValues(
                      {
                        Transaction_Amount: s.Transaction_Amount,
                        Payment_Method: s.Payment_Method,
                        Product_Category: s.Product_Category,
                        Quantity: s.Quantity,
                        Customer_Age: s.Customer_Age,
                        Device_Used: s.Device_Used,
                        Account_Age_Days: s.Account_Age_Days,
                        Transaction_Hour: s.Transaction_Hour,
                        Address_Match: s.Address_Match,
                      },
                      false
                    )
                  }
                  className="chip chip-quiet"
                >
                  <span>
                    Case #{s.id} <b>${s.Transaction_Amount}</b>
                  </span>
                  <span className={s.label.toLowerCase() === 'fraudulent' ? 'tag tag-fraud' : 'tag tag-safe'}>
                    {s.label}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      <div className={result || loading ? 'check-layout has-verdict' : 'check-layout'}>
        <form onSubmit={handleSubmit} aria-labelledby="prediction-form-heading" className="order-form">
          <h2 id="prediction-form-heading">Order Details</h2>

          {error && (
            <div ref={errorRef} role="alert" className="notice" style={{ scrollMarginTop: 76 }}>
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <fieldset>
            <legend>1. Purchase &amp; Payment</legend>
            <NumberField
              name="Transaction_Amount"
              label="Order Total"
              hint="Total charged amount in USD"
              currency="$"
              step="0.01"
              min="0"
              placeholder="52.72"
              value={form.Transaction_Amount}
              onChange={updateField}
            />
            <NumberField
              name="Quantity"
              label="Item Quantity"
              hint="Number of items in cart (1+)"
              step="1"
              min="1"
              placeholder="1"
              value={form.Quantity}
              onChange={updateField}
            />
            <ChoiceGroup
              name="Payment_Method"
              label="Payment Method"
              options={PAYMENT_OPTIONS}
              value={form.Payment_Method}
              onChange={updateField}
            />
            <ChoiceGroup
              name="Product_Category"
              label="Product Category"
              options={CATEGORY_OPTIONS}
              value={form.Product_Category}
              onChange={updateField}
              className="choices-five"
            />
          </fieldset>

          <fieldset>
            <legend>2. Customer &amp; Checkout Context</legend>
            <NumberField
              name="Customer_Age"
              label="Customer Age"
              hint="Age in years (18–100)"
              unit="years"
              min="1"
              max="120"
              placeholder="34"
              value={form.Customer_Age}
              onChange={updateField}
            />
            <NumberField
              name="Account_Age_Days"
              label="Account Age"
              hint="How long ago the customer signed up"
              unit="days"
              min="0"
              placeholder="180"
              value={form.Account_Age_Days}
              onChange={updateField}
            />
            <div className="field-wide">
              <div className="row-between">
                <label htmlFor="Transaction_Hour" className="field-label">
                  Time of Checkout <Required />
                </label>
                <span className="hour-label">{formatHourLabel(form.Transaction_Hour)}</span>
              </div>
              <div className="hour-row">
                <input
                  type="range"
                  min="0"
                  max="23"
                  aria-label="Checkout hour slider"
                  value={checkoutHour}
                  onChange={(e) => updateField('Transaction_Hour', e.target.value)}
                  className="slider"
                  style={{ '--fill': `${Math.min(100, Math.max(0, (checkoutHour / 23) * 100))}%` }}
                />
                <input
                  id="Transaction_Hour"
                  name="Transaction_Hour"
                  type="number"
                  min="0"
                  max="23"
                  required
                  value={form.Transaction_Hour}
                  onChange={(e) => updateField('Transaction_Hour', e.target.value)}
                  className="input"
                />
              </div>
              <div className="hour-marks" aria-hidden="true">
                <span>12 AM</span>
                <span>6 AM</span>
                <span>12 PM</span>
                <span>6 PM</span>
                <span>11 PM</span>
              </div>
            </div>
            <ChoiceGroup
              name="Device_Used"
              label="Device Used"
              options={DEVICE_OPTIONS}
              value={form.Device_Used}
              onChange={updateField}
              half
            />
            <ChoiceGroup
              name="Address_Match"
              label="Shipping = Billing Address?"
              options={ADDRESS_OPTIONS}
              value={form.Address_Match}
              onChange={updateField}
              half
            />
          </fieldset>

          <fieldset>
            <legend>3. Choose Model</legend>
            <ChoiceGroup
              name="Model"
              label="Choose Model"
              showLabel={false}
              options={modelOptions}
              value={form.Model}
              onChange={updateField}
            />
          </fieldset>

          <button type="submit" disabled={loading} className="btn btn-primary">
            <ShieldAlert size={17} aria-hidden="true" />
            {loading ? 'Checking Order...' : 'Check Order Risk'}
          </button>
        </form>

        <section ref={verdictRef} aria-live="polite" aria-labelledby="verdict-heading" className="verdict">
          {loading ? (
            <>
              <h2 id="verdict-heading">Risk Verdict</h2>
              <div className="verdict-body">
                <span className="sr-only">Checking order...</span>
                <span className="skeleton h-28" />
                <span className="skeleton h-4 w-3/4" />
                <span className="skeleton h-4 w-11/12" />
                <span className="skeleton h-4 w-3/5" />
                <span className="skeleton h-4 w-4/5" />
                <span className="skeleton h-28" />
              </div>
            </>
          ) : !result ? (
            <>
              <h2 id="verdict-heading">Risk Verdict</h2>
              <div className="verdict-empty">
                <ShieldCheck size={46} aria-hidden="true" />
                <strong>Ready to Screen an Order</strong>
                <p>
                  Click any <b>1-Click Try It</b> scenario at the top or fill out the order form and click{' '}
                  <b>Check Order Risk</b>.
                </p>
              </div>
            </>
          ) : (
            <div style={result.isFraudulent ? fraudTone : safeTone}>
              <div className="verdict-block">
                <div className="row-between">
                  <div>
                    <h2 id="verdict-heading">Risk Verdict</h2>
                    <p className="verdict-value">{result.prediction}</p>
                  </div>
                  {result.fraudProbability !== null && (
                    <div className="verdict-score">
                      <p>Fraud Risk Score</p>
                      <p className="verdict-value">{result.fraudProbability}%</p>
                    </div>
                  )}
                </div>
                {result.fraudProbability !== null && (
                  <RiskScore score={result.fraudProbability} threshold={result.thresholdPct} />
                )}
              </div>

              <div className="verdict-body">
                <p className="verdict-action">
                  {result.isFraudulent ? (
                    <ShieldAlert size={20} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={20} aria-hidden="true" />
                  )}
                  <span>
                    <strong>Recommended Action:</strong>{' '}
                    {result.isFraudulent
                      ? 'Hold shipment and verify customer identity or billing details.'
                      : 'Looks safe — transaction aligns with normal customer behavior.'}
                  </span>
                </p>

                {result.featureContributions?.drivers?.length > 0 && (
                  <RiskDrivers
                    drivers={result.featureContributions.drivers}
                    source={result.featureContributions.source}
                  />
                )}

                <dl className="order-summary">
                  {[
                    ['Order Total', `$${result.summary.Transaction_Amount}`],
                    ['Payment Method', titleCase(result.summary.Payment_Method)],
                    ['Product Category', titleCase(result.summary.Product_Category)],
                    ['Quantity', result.summary.Quantity],
                    ['Customer Age', `${result.summary.Customer_Age} yrs`],
                    ['Device Used', titleCase(result.summary.Device_Used)],
                    ['Account Age', `${result.summary.Account_Age_Days} days`],
                    ['Checkout Time', formatHourLabel(result.summary.Transaction_Hour)],
                    ['Address Match', result.summary.Address_Match],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <small>Scored by {result.model}</small>

                <button type="button" onClick={handleDownloadPdf} className="btn">
                  <Download size={17} aria-hidden="true" />
                  Download PDF Report
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Recent evaluations, kept for this browser session */}
      {history.length > 0 && (
        <section aria-labelledby="history-heading" className="history">
          <div className="row-between">
            <h2 id="history-heading">Recent Checks (Click to Reopen)</h2>
            <button
              type="button"
              onClick={() => {
                setHistory([])
                sessionStorage.removeItem(HISTORY_KEY)
              }}
              className="btn-text"
            >
              Clear history
            </button>
          </div>

          <ul>
            {history.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    setForm(item.formSnapshot)
                    setResult(item.result)
                    revealIfHidden(verdictRef.current)
                  }}
                >
                  <b>${item.formSnapshot.Transaction_Amount}</b>
                  <span className="history-verdict">
                    <VerdictTag fraud={item.result.isFraudulent}>{item.result.prediction}</VerdictTag>
                    {item.result.fraudProbability !== null && `${item.result.fraudProbability}%`}
                  </span>
                  <small>
                    {titleCase(item.result.summary.Payment_Method)} · {titleCase(item.result.summary.Device_Used)}
                  </small>
                  <small className="history-model">{item.result.model}</small>
                  <small className="history-time">{item.timestamp}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
