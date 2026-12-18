import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { jsPDF } from 'jspdf'
import { useAuth } from '../context/AuthContext'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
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
    tone: 'gold',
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#3A2C1A]">Check Single Order</h1>
          <p className="mt-1 text-sm text-[#6E5A42]">
            Pick a quick scenario below or fill out the order details to check fraud risk in real time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setForm(INITIAL_FORM)
            setResult(null)
            setError('')
          }}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#DFCCA8] bg-[#FFFDF8] px-3.5 py-2 text-sm font-medium text-[#6E5A42] hover:bg-[#F7EFE0] hover:text-[#3A2C1A] min-h-[42px]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Clear Form</span>
        </button>
      </div>

      {/* Quick Presets & Real Test Cases */}
      <section
        aria-label="Quick scenarios and sample test cases"
        className="space-y-3 rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] p-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#856F54] mr-1">
            <Sparkles className="h-3.5 w-3.5 text-[#D98A3D]" aria-hidden="true" />
            1-Click Try It:
          </span>
          {SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => loadValues(preset.values, true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#EFE3C9] bg-[#F8F1E1] px-3 py-1.5 text-xs font-semibold text-[#3A2C1A] transition-colors hover:border-[#D98A3D] hover:bg-[#FBF0DE] min-h-[36px]"
            >
              <span>{preset.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  preset.tone === 'fraud'
                    ? 'bg-[#FAE3DF] text-[#943326]'
                    : preset.tone === 'gold'
                    ? 'bg-[#F7ECC5] text-[#694F10]'
                    : 'bg-[#EEF3DC] text-[#355E2E]'
                }`}
              >
                {preset.badge}
              </span>
            </button>
          ))}
        </div>

        {samples.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#EFE3C9] pt-3">
            <span className="text-xs font-medium text-[#78634A] mr-1">Dataset samples:</span>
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EFE3C9] bg-white px-2.5 py-1 text-xs font-medium text-[#3A2C1A] transition-colors hover:border-[#D98A3D] hover:bg-[#FBF0DE] min-h-[32px]"
              >
                <span>Case #{s.id}</span>
                <span className="tabular-nums text-[#78634A]">${s.Transaction_Amount}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    s.label.toLowerCase() === 'fraudulent'
                      ? 'bg-[#FAE3DF] text-[#943326]'
                      : 'bg-[#EEF3DC] text-[#355E2E]'
                  }`}
                >
                  {s.label}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          aria-labelledby="prediction-form-heading"
          className="space-y-6 rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] p-6 shadow-xs lg:col-span-7"
        >
          <h2 id="prediction-form-heading" className="text-base font-semibold text-[#3A2C1A]">
            Order Details
          </h2>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#E5B8AF] bg-[#FAE3DF] px-4 py-3 text-sm text-[#943326]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C94A38]" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold uppercase tracking-wider text-[#856F54]">
              1. Purchase &amp; Payment
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="Transaction_Amount" className="block text-sm font-medium text-[#3A2C1A] mb-1">
                  Order Total <span className="text-[#C94A38]" aria-hidden="true">*</span>
                </label>
                <span id="amount-hint" className="block text-xs text-[#78634A] mb-1.5">
                  Total charged amount in USD
                </span>
                <div className="relative">
                  <span
                    className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-[#856F54]"
                    aria-hidden="true"
                  >
                    $
                  </span>
                  <input
                    id="Transaction_Amount"
                    name="Transaction_Amount"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    aria-describedby="amount-hint"
                    value={form.Transaction_Amount}
                    onChange={(e) => updateField('Transaction_Amount', e.target.value)}
                    placeholder="52.72"
                    className="w-full min-h-[46px] rounded-xl border border-[#DFCCA8] bg-white py-2 pr-3.5 pl-8 text-[#3A2C1A] focus:border-[#D98A3D] focus:outline-none focus:ring-2 focus:ring-[#D98A3D]/25"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="Quantity" className="block text-sm font-medium text-[#3A2C1A] mb-1">
                  Item Quantity <span className="text-[#C94A38]" aria-hidden="true">*</span>
                </label>
                <span id="quantity-hint" className="block text-xs text-[#78634A] mb-1.5">
                  Number of items in cart (1+)
                </span>
                <input
                  id="Quantity"
                  name="Quantity"
                  type="number"
                  step="1"
                  min="1"
                  required
                  aria-describedby="quantity-hint"
                  value={form.Quantity}
                  onChange={(e) => updateField('Quantity', e.target.value)}
                  placeholder="1"
                  className="w-full min-h-[46px] rounded-xl border border-[#DFCCA8] bg-white px-3.5 py-2 text-[#3A2C1A] focus:border-[#D98A3D] focus:outline-none focus:ring-2 focus:ring-[#D98A3D]/25"
                />
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-[#3A2C1A] mb-2">
                Payment Method <span className="text-[#C94A38]" aria-hidden="true">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PAYMENT_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-center text-sm font-medium transition-colors min-h-[44px] ${
                      form.Payment_Method === opt.value
                        ? 'border-[#D98A3D] bg-[#FBF0DE] text-[#9A571A] ring-1 ring-[#D98A3D]'
                        : 'border-[#EFE3C9] bg-white text-[#6E5A42] hover:bg-[#F8F1E1]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="Payment_Method"
                      value={opt.value}
                      checked={form.Payment_Method === opt.value}
                      onChange={(e) => updateField('Payment_Method', e.target.value)}
                      className="sr-only"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-[#3A2C1A] mb-2">
                Product Category <span className="text-[#C94A38]" aria-hidden="true">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {CATEGORY_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-center text-sm font-medium transition-colors min-h-[44px] ${
                      form.Product_Category === opt.value
                        ? 'border-[#D98A3D] bg-[#FBF0DE] text-[#9A571A] ring-1 ring-[#D98A3D]'
                        : 'border-[#EFE3C9] bg-white text-[#6E5A42] hover:bg-[#F8F1E1]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="Product_Category"
                      value={opt.value}
                      checked={form.Product_Category === opt.value}
                      onChange={(e) => updateField('Product_Category', e.target.value)}
                      className="sr-only"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4 border-t border-[#EFE3C9] pt-5">
            <legend className="text-xs font-semibold uppercase tracking-wider text-[#856F54]">
              2. Customer &amp; Checkout Context
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="Customer_Age" className="block text-sm font-medium text-[#3A2C1A] mb-1">
                  Customer Age <span className="text-[#C94A38]" aria-hidden="true">*</span>
                </label>
                <span id="age-hint" className="block text-xs text-[#78634A] mb-1.5">
                  Age in years (18–100)
                </span>
                <div className="relative">
                  <input
                    id="Customer_Age"
                    name="Customer_Age"
                    type="number"
                    min="1"
                    max="120"
                    required
                    aria-describedby="age-hint"
                    value={form.Customer_Age}
                    onChange={(e) => updateField('Customer_Age', e.target.value)}
                    placeholder="34"
                    className="w-full min-h-[46px] rounded-xl border border-[#DFCCA8] bg-white py-2 pr-14 pl-3.5 text-[#3A2C1A] focus:border-[#D98A3D] focus:outline-none focus:ring-2 focus:ring-[#D98A3D]/25"
                  />
                  <span
                    className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-[#856F54]"
                    aria-hidden="true"
                  >
                    years
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="Account_Age_Days" className="block text-sm font-medium text-[#3A2C1A] mb-1">
                  Account Age <span className="text-[#C94A38]" aria-hidden="true">*</span>
                </label>
                <span id="acc-hint" className="block text-xs text-[#78634A] mb-1.5">
                  How long ago the customer signed up
                </span>
                <div className="relative">
                  <input
                    id="Account_Age_Days"
                    name="Account_Age_Days"
                    type="number"
                    min="0"
                    required
                    aria-describedby="acc-hint"
                    value={form.Account_Age_Days}
                    onChange={(e) => updateField('Account_Age_Days', e.target.value)}
                    placeholder="180"
                    className="w-full min-h-[46px] rounded-xl border border-[#DFCCA8] bg-white py-2 pr-12 pl-3.5 text-[#3A2C1A] focus:border-[#D98A3D] focus:outline-none focus:ring-2 focus:ring-[#D98A3D]/25"
                  />
                  <span
                    className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-[#856F54]"
                    aria-hidden="true"
                  >
                    days
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#EFE3C9] bg-[#F8F1E1] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label htmlFor="Transaction_Hour" className="text-sm font-medium text-[#3A2C1A]">
                  Time of Checkout <span className="text-[#C94A38]" aria-hidden="true">*</span>
                </label>
                <span className="rounded-full border border-[#EBD2AE] bg-[#FFFBF2] px-2.5 py-0.5 text-xs font-semibold text-[#9A571A] tabular-nums">
                  {formatHourLabel(form.Transaction_Hour)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0"
                  max="23"
                  aria-label="Checkout hour slider"
                  value={form.Transaction_Hour === '' ? 12 : Number(form.Transaction_Hour)}
                  onChange={(e) => updateField('Transaction_Hour', e.target.value)}
                  className="flex-1 accent-[#D98A3D] cursor-pointer"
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
                  className="w-20 min-h-[42px] rounded-xl border border-[#DFCCA8] bg-white px-3 py-1.5 text-center text-sm font-semibold text-[#3A2C1A] tabular-nums focus:border-[#D98A3D] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="block text-sm font-medium text-[#3A2C1A] mb-2">
                  Device Used <span className="text-[#C94A38]" aria-hidden="true">*</span>
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {DEVICE_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors min-h-[44px] ${
                        form.Device_Used === opt.value
                          ? 'border-[#D98A3D] bg-[#FBF0DE] text-[#9A571A] ring-1 ring-[#D98A3D]'
                          : 'border-[#EFE3C9] bg-white text-[#6E5A42] hover:bg-[#F8F1E1]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="Device_Used"
                        value={opt.value}
                        checked={form.Device_Used === opt.value}
                        onChange={(e) => updateField('Device_Used', e.target.value)}
                        className="sr-only"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-[#3A2C1A] mb-2">
                  Shipping = Billing Address? <span className="text-[#C94A38]" aria-hidden="true">*</span>
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {ADDRESS_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-center text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
                        form.Address_Match === opt.value
                          ? 'border-[#D98A3D] bg-[#FBF0DE] text-[#9A571A] ring-1 ring-[#D98A3D]'
                          : 'border-[#EFE3C9] bg-white text-[#6E5A42] hover:bg-[#F8F1E1]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="Address_Match"
                        value={opt.value}
                        checked={form.Address_Match === opt.value}
                        onChange={(e) => updateField('Address_Match', e.target.value)}
                        className="sr-only"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-3 border-t border-[#EFE3C9] pt-5">
            <legend className="text-xs font-semibold uppercase tracking-wider text-[#856F54]">
              3. Choose Model
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {modelOptions.map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer flex-col justify-center rounded-xl border px-4 py-3 text-sm transition-colors min-h-[54px] ${
                    form.Model === opt.value
                      ? 'border-[#D98A3D] bg-[#FBF0DE] text-[#3A2C1A] ring-1 ring-[#D98A3D]'
                      : 'border-[#EFE3C9] bg-white text-[#6E5A42] hover:bg-[#F8F1E1]'
                  }`}
                >
                  <input
                    type="radio"
                    name="Model"
                    value={opt.value}
                    checked={form.Model === opt.value}
                    onChange={(e) => updateField('Model', e.target.value)}
                    className="sr-only"
                  />
                  <span className="font-semibold">{opt.label}</span>
                  {opt.subLabel && <span className="text-[11px] text-[#78634A] mt-0.5">{opt.subLabel}</span>}
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D98A3D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#C2762B] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Checking Order...' : 'Check Order Risk'}</span>
          </button>
        </form>

        {/* Verdict Column */}
        <section aria-live="polite" aria-labelledby="verdict-heading" className="lg:col-span-5">
          <div className="sticky top-20 rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] p-6 shadow-xs">
            <h2 id="verdict-heading" className="text-base font-semibold text-[#3A2C1A]">
              Risk Verdict
            </h2>

            {!result ? (
              <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DFCCA8] bg-[#F8F1E1]/60 px-6 py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#EBD2AE] bg-[#FBF0DE] text-[#D98A3D]">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#3A2C1A]">Ready to Screen an Order</p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#6E5A42]">
                  Click any <span className="font-semibold text-[#3A2C1A]">1-Click Try It</span> scenario at the top or
                  fill out the order form and click <span className="font-semibold text-[#3A2C1A]">Check Order Risk</span>.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                <div
                  className={`rounded-xl border p-4 ${
                    result.isFraudulent
                      ? 'border-[#E5B8AF] bg-[#FAE3DF] text-[#943326]'
                      : 'border-[#C9DBAA] bg-[#EEF3DC] text-[#355E2E]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {result.isFraudulent ? (
                        <ShieldAlert className="h-7 w-7 shrink-0 text-[#C94A38]" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-7 w-7 shrink-0 text-[#4D7C3F]" aria-hidden="true" />
                      )}
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Verdict</p>
                        <p className="text-xl font-extrabold">{result.prediction}</p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-white/85 px-2.5 py-1 text-xs font-semibold text-[#3A2C1A]">
                      {result.model}
                    </span>
                  </div>

                  <p className="mt-3 rounded-lg bg-white/75 px-3 py-2 text-xs font-medium">
                    {result.isFraudulent
                      ? 'Recommended Action: Hold shipment and verify customer identity or billing details.'
                      : 'Recommended Action: Looks safe — transaction aligns with normal customer behavior.'}
                  </p>

                  {result.fraudProbability !== null && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>
                          Fraud Risk Score
                          {result.thresholdPct !== undefined && (
                            <span className="ml-1 font-normal opacity-80">(Flagged above {result.thresholdPct}%)</span>
                          )}
                        </span>
                        <span className="tabular-nums">{result.fraudProbability}%</span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white/80">
                        <div
                          className={`h-full rounded-full transition-all ${
                            result.isFraudulent ? 'bg-[#C94A38]' : 'bg-[#4D7C3F]'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(2, result.fraudProbability))}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {result.featureContributions?.drivers?.length > 0 && (() => {
                  const fc = result.featureContributions
                  const maxAbs = Math.max(...fc.drivers.map((d) => Math.abs(d.contribution)), 0.05)
                  return (
                    <div className="space-y-2.5">
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#856F54]">
                          Why the Model Gave This Score
                        </h3>
                        <p className="mt-0.5 text-[11px] text-[#78634A]">
                          Clay-red bars raise fraud risk; olive-green bars lower it ({fc.source}).
                        </p>
                      </div>
                      <ul className="space-y-2">
                        {fc.drivers.map((driver) => {
                          const isRiskUp = driver.direction === 'risk_up'
                          const widthPct = Math.max(8, Math.round((Math.abs(driver.contribution) / maxAbs) * 100))
                          const signedVal = `${driver.contribution >= 0 ? '+' : ''}${driver.contribution.toFixed(2)}`
                          return (
                            <li
                              key={driver.feature}
                              className="rounded-xl border border-[#EFE3C9] bg-[#F8F1E1]/80 px-3 py-2"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-[#3A2C1A]">
                                  {driver.feature}
                                  {driver.displayValue && (
                                    <span className="ml-1.5 font-normal text-[#78634A] capitalize">
                                      ({driver.displayValue})
                                    </span>
                                  )}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                                    isRiskUp ? 'text-[#943326]' : 'text-[#355E2E]'
                                  }`}
                                >
                                  {isRiskUp ? (
                                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  ) : (
                                    <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                  <span>{getImpactTag(driver.contribution)}</span>
                                  <span className="text-[10px] opacity-75">({signedVal})</span>
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE3C9]">
                                <div
                                  className={`h-full rounded-full ${isRiskUp ? 'bg-[#C94A38]' : 'bg-[#5E8B4D]'}`}
                                  style={{ width: `${widthPct}%` }}
                                />
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )
                })()}

                <div className="overflow-hidden rounded-xl border border-[#EFE3C9]">
                  <table className="min-w-full divide-y divide-[#EFE3C9] text-sm">
                    <thead className="bg-[#F8F1E1]">
                      <tr>
                        <th scope="col" className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-[#6E5A42]">
                          Order Field
                        </th>
                        <th scope="col" className="px-4 py-2.5 text-right text-xs font-semibold uppercase text-[#6E5A42]">
                          Value
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE3C9]/70 bg-white">
                      {[
                        ['Order Total', `$${result.summary.Transaction_Amount}`],
                        ['Payment Method', result.summary.Payment_Method],
                        ['Product Category', result.summary.Product_Category],
                        ['Quantity', result.summary.Quantity],
                        ['Customer Age', `${result.summary.Customer_Age} yrs`],
                        ['Device Used', result.summary.Device_Used],
                        ['Account Age', `${result.summary.Account_Age_Days} days`],
                        ['Checkout Time', formatHourLabel(result.summary.Transaction_Hour)],
                        ['Address Match', result.summary.Address_Match],
                      ].map(([k, v]) => (
                        <tr key={k}>
                          <td className="px-4 py-2.5 text-[#6E5A42]">{k}</td>
                          <td className="px-4 py-2.5 text-right font-medium text-[#3A2C1A] tabular-nums capitalize">
                            {v}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#DFCCA8] bg-white px-4 py-2.5 text-sm font-semibold text-[#3A2C1A] shadow-xs transition-colors hover:bg-[#F7EFE0]"
                >
                  <Download className="h-4 w-4 text-[#D98A3D]" aria-hidden="true" />
                  <span>Download PDF Report</span>
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Recent Evaluations History */}
      {history.length > 0 && (
        <section aria-labelledby="history-heading" className="rounded-2xl border border-[#EFE3C9] bg-[#FFFDF8] p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#78634A]" aria-hidden="true" />
              <h2 id="history-heading" className="text-base font-semibold text-[#3A2C1A]">
                Recent Checks (Click to Reopen)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setHistory([])
                sessionStorage.removeItem(HISTORY_KEY)
              }}
              className="text-xs font-medium text-[#78634A] hover:text-[#3A2C1A]"
            >
              Clear history
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setForm(item.formSnapshot)
                  setResult(item.result)
                }}
                className="flex flex-col justify-between rounded-xl border border-[#EFE3C9] bg-[#F8F1E1]/80 p-3.5 text-left transition-colors hover:border-[#D98A3D] hover:bg-[#FBF0DE]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="tabular-nums text-sm font-bold text-[#3A2C1A]">
                    ${item.formSnapshot.Transaction_Amount}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      item.result.isFraudulent
                        ? 'bg-[#FAE3DF] text-[#943326]'
                        : 'bg-[#EEF3DC] text-[#355E2E]'
                    }`}
                  >
                    {item.result.prediction} ({item.result.fraudProbability}%)
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#6E5A42] capitalize">
                  {item.result.summary.Payment_Method} · {item.result.summary.Device_Used} · {item.result.model}
                </p>
                <p className="mt-1 text-[11px] text-[#856F54]">{item.timestamp}</p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
