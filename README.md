# FraudGuard ML — E-Commerce Fraud Detection & Explainability Platform

**Stop Fraudulent Orders Before They Ship.**

FraudGuard ML is an end-to-end machine learning web application for detecting fraudulent e-commerce transactions in real time and in bulk. It combines a leak-free `scikit-learn` / `XGBoost` ensemble pipeline, out-of-fold calibrated decision thresholds, **TreeSHAP** per-transaction explanations, a **Flask + Waitress** REST API, and a responsive **React 18 + Tailwind CSS** dashboard.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=flat&logo=vercel)](https://e-commerce-fraud-detection-ml.vercel.app)
[![Backend Health](https://img.shields.io/badge/API-Render-46E3B7?style=flat&logo=render&logoColor=white)](https://ecommerce-fraud-detection-ml-1.onrender.com/api/health)
[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=flat&logo=python&logoColor=white)](https://www.python.org/)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)

- **Live App:** https://e-commerce-fraud-detection-ml.vercel.app
- **Backend Health Endpoint:** https://ecommerce-fraud-detection-ml-1.onrender.com/api/health
- **GitHub Repository:** https://github.com/akashmx007-debug/ecommerce-fraud-detection-ml

> **Note:** The Render backend runs on the free tier and spins down after 15 minutes of inactivity. The first API request after an idle period can take ~30–50 seconds while the container wakes up.

---

## Screenshots

### Home Overview — Live Model Benchmarks & Workflow
![FraudGuard ML Homepage](docs/screenshots/home.jpg)

### Single Order Risk Check — Real-Time Verdict & TreeSHAP Risk Drivers
![Single Order Risk Check with Fraudulent Verdict and TreeSHAP Drivers](docs/screenshots/prediction-shap.jpg)

<table>
  <tr>
    <td align="center" width="50%"><strong>Bulk CSV Fraud Scanner</strong></td>
    <td align="center" width="50%"><strong>Model Accuracy &amp; Evaluation</strong></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/bulk-scanner.jpg" alt="Bulk CSV Fraud Scanner" /></td>
    <td align="center"><img src="docs/screenshots/model-accuracy.jpg" alt="Model Accuracy and Evaluation Comparison" /></td>
  </tr>
</table>

---

## Key Features

- **Single Order Risk Check:** Screen individual transactions (manually or via sample presets from `test_data/test_data.csv`) for an instant *Fraudulent / Not Fraudulent* verdict, fraud probability score, and calibrated decision threshold.
- **Explainable Predictions (TreeSHAP):** Uses XGBoost native `pred_contribs=True` log-odds attribution aggregated back into human-readable feature groups to rank the **top 6 risk drivers** per transaction (exact attributions for `XGBClassifier`, XGBoost base-learner proxy drivers for `StackingClassifier`).
- **Bulk CSV Fraud Scanner:** Preview uploaded CSV datasets (or the built-in sample dataset `upload.csv`), run batch scoring against either model, inspect summary counts/rates, and download scored CSV outputs.
- **PDF Risk Reports:** Export client-side transaction risk verdicts directly as downloadable PDFs using `jsPDF`.
- **Model Accuracy & EDA Insights:** View real evaluation metrics (accuracy, precision, recall, F1, ROC-AUC, PR-AUC), confusion matrices, class distribution, and 8 exploratory data analysis charts powered by Recharts and generated matplotlib/seaborn plots.
- **Session Authentication:** Protected scoring and upload endpoints secured with `HttpOnly`, `SameSite=Lax` Flask session cookies and Werkzeug password hashing.

---

## Architecture

```mermaid
flowchart LR
    User["Browser"] --> Vercel["Vercel CDN\nReact 18 + Vite + Tailwind CSS"]
    Vercel -->|"/api/* & /static/*\n(same-origin rewrites)"| Render["Render Web Service\nFlask + Waitress (0.0.0.0:$PORT)"]
    Render --> Auth["Session Auth\n(HttpOnly, SameSite=Lax)"]
    Render --> Loader["Thread-Safe Lazy Loader\n& Background Warm-up"]
    Loader --> Models["fraud_stack.pkl & fraud_xg.pkl\n+ XGBoost TreeSHAP"]
```

Using Vercel reverse-proxy rewrites (`frontend/vercel.json`) keeps `/api/*` and `/static/*` on the same origin as the React SPA, so cookie-based authentication works without cross-site cookie or CORS issues.

---

## Machine Learning Pipeline & Model Performance

### Dataset
- **Total rows:** `23,634` e-commerce transactions
  - Legitimate (`0`): `22,412` (`94.8%`)
  - Fraudulent (`1`): `1,222` (`5.2%`)
- **Leak-free split:** Stratified `80/20` train/test split (`18,907` train / `4,727` test) performed *before* preprocessing fitting and threshold tuning.

### Feature Engineering (`model/features.py`)
Nine base transaction inputs (`Transaction Amount`, `Payment Method`, `Product Category`, `Quantity`, `Customer Age`, `Device Used`, `Account Age Days`, `Transaction Hour`, `Address Match`) are expanded with **5 derived domain features**:
- `Amount_Per_Unit` = `Transaction Amount / Quantity`
- `Log_Amount` = `log1p(Transaction Amount)`
- `Amount_Per_Acct_Day` = `Transaction Amount / (Account Age Days + 1)`
- `Is_New_Account` = `1` if `Account Age Days <= 30` else `0`
- `Is_Off_Hours` = `1` if `0 <= Transaction Hour <= 5` else `0`

Preprocessing uses a `scikit-learn` `ColumnTransformer` with `OneHotEncoder(handle_unknown="ignore", sparse_output=False)` for categorical columns and passthrough for numeric columns inside a unified `Pipeline`.

### Evaluation & Threshold Calibration (`model/train.py`)
Models are evaluated with **5-fold `StratifiedKFold`** cross-validation. Decision thresholds are tuned out-of-fold (`cross_val_predict`) over `[0.10, 0.70]` to maximize **fraud-class F1**, addressing class imbalance without touching the holdout test set.

Verified holdout metrics from `model/metrics.json` (`4,727` test transactions):

| Model | Threshold | Train Acc. | Test Acc. | ROC-AUC | PR-AUC | Fraud Precision | Fraud Recall | Fraud F1 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **StackingClassifier** *(XGBoost + HistGradientBoosting + RandomForest → LogisticRegression)* | `0.15` | `95.2%` | **`94.1%`** | **`0.8298`** | **`0.3977`** | `0.42` | `0.39` | **`0.41`** |
| **XGBClassifier** *(`eval_metric="aucpr"`)* | `0.19` | `94.6%` | `93.5%` | `0.8287` | `0.3911` | `0.38` | **`0.42`** | `0.40` |

> Non-fraudulent class (`0`) achieves `0.97` precision / `0.97` F1 on both models (`0.97` recall for `StackingClassifier`, `0.96` recall for `XGBClassifier`).

### Confusion Matrices (Holdout Test Set: 4,727 Transactions)

<table>
  <tr>
    <td align="center"><strong>StackingClassifier (Threshold = 0.15)</strong></td>
    <td align="center"><strong>XGBClassifier (Threshold = 0.19)</strong></td>
  </tr>
  <tr>
    <td align="center"><img src="static/output1.png" alt="StackingClassifier Confusion Matrix (Threshold = 0.15)" width="420" /></td>
    <td align="center"><img src="static/output.png" alt="XGBClassifier Confusion Matrix (Threshold = 0.19)" width="420" /></td>
  </tr>
  <tr>
    <td align="center">TN: <code>4,352</code> · FP: <code>131</code> · FN: <code>148</code> · TP: <code>96</code></td>
    <td align="center">TN: <code>4,318</code> · FP: <code>165</code> · FN: <code>141</code> · TP: <code>103</code></td>
  </tr>
</table>

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **ML & Data** | Python 3.12, scikit-learn 1.5.0, XGBoost 2.1.1 (`xgboost-cpu` on Linux), pandas 2.2.2, NumPy 1.26.4, joblib |
| **Backend API** | Flask 3.0.3, Waitress (WSGI), Werkzeug security |
| **Frontend UI** | React 18, Vite 6 (code-splitting), React Router 7, Tailwind CSS v4, Recharts, Lucide React, jsPDF |
| **Testing & Dev** | pytest (`23` automated tests), matplotlib, seaborn (training/EDA in `requirements-dev.txt`) |
| **Deployment** | Vercel (Frontend SPA + reverse proxy), Render (Python Web Service) |

---

## Project Structure

```text
E-Commerce Fraud/
├── app.py                   # Flask app, REST API, auth, lazy ML loader & TreeSHAP attribution
├── wsgi.py                  # Production Waitress entrypoint (binds 0.0.0.0:$PORT)
├── render.yaml              # Render Web Service Blueprint configuration
├── requirements.txt         # Lean runtime dependencies (uses xgboost-cpu on Linux)
├── requirements-dev.txt     # Local dev, training & pytest dependencies
├── .env.example             # Environment variable template
├── fraud_stack.pkl          # Trained StackingClassifier pipeline + threshold bundle
├── fraud_xg.pkl             # Trained XGBClassifier pipeline + threshold bundle
├── upload.csv               # Built-in sample transaction dataset for batch preview/scoring
├── Accuracy.txt             # Recorded benchmark summary
├── model/
│   ├── features.py          # Shared base feature list & derived feature engineering
│   ├── train.py             # Leak-free stratified training, CV calibration & export script
│   ├── metrics.json         # Evaluation metrics served by /api/performance & /api/charts
│   └── model.ipynb          # Exploratory analysis & modeling notebook
├── frontend/
│   ├── package.json         # React 18, Vite, Tailwind CSS v4, Recharts, jsPDF
│   ├── vite.config.js       # Dev proxy (/api, /static -> 127.0.0.1:5000) & chunk splitting
│   ├── vercel.json          # SPA fallback + /api/* & /static/* rewrites to Render
│   └── src/                 # Pages (Home, Login, Upload, Prediction, Performance, Analytics)
├── static/                  # Hero image & generated confusion matrices / EDA plots
├── docs/screenshots/        # Live UI screenshots embedded in README
├── templates/               # Legacy Flask HTML fallback templates
├── test_data/test_data.csv  # Sample transactions used for quick presets
└── tests/
    ├── conftest.py          # Pytest Flask client & authenticated session fixtures
    ├── test_api.py          # API, auth, validation, prediction & batch CSV tests
    └── test_features.py     # Unit tests for derived feature engineering
```

---

## API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Service health, SPA build flag, and model warmup status (`modelsReady`) |
| `POST` | `/api/login` | Public | Authenticates user and sets `HttpOnly` session cookie |
| `POST` | `/api/logout` | Public | Clears the active session |
| `GET` | `/api/me` | Protected | Returns current authenticated user info (`401` if signed out) |
| `POST` | `/api/predict` | Protected | Scores one JSON transaction and returns probability, verdict, and top 6 TreeSHAP drivers |
| `POST` | `/api/preview` | Protected | Previews up to 250 rows of an uploaded CSV or built-in sample dataset |
| `POST` | `/api/predict-batch` | Protected | Batch-scores a CSV (`?download=1` returns the scored CSV attachment) |
| `GET` | `/api/sample-transactions` | Protected | Returns preset rows from `test_data/test_data.csv` |
| `GET` | `/api/performance` | Public | Returns dataset summary and model metrics from `model/metrics.json` |
| `GET` | `/api/charts` | Public | Returns comparison series, class distribution, and EDA plot metadata |

---

## Local Development

### 1. Backend Setup (Python 3.12)

```bash
git clone https://github.com/akashmx007-debug/ecommerce-fraud-detection-ml.git
cd ecommerce-fraud-detection-ml

python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux:        source .venv/bin/activate

pip install -r requirements-dev.txt
```

Optionally copy `.env.example` to `.env` or set environment variables directly (see [Environment Variables](#environment-variables)). Start the backend:

```bash
python wsgi.py
```

By default Waitress serves the API (and built SPA from `frontend/dist/`) at `http://127.0.0.1:5000`.

### 2. Frontend Setup (Node.js 18+)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api` and `/static` requests to `http://127.0.0.1:5000`.

To build the production bundle served directly by Flask:

```bash
cd frontend
npm run build
```

---

## Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `FLASK_SECRET_KEY` | Generated `.flask_secret` | Random 64-char hex secret for signing session cookies |
| `FLASK_COOKIE_SECURE` | `0` | Set to `1` in production (HTTPS) |
| `FLASK_HOST` | `127.0.0.1` (`0.0.0.0` if `PORT` is set) | Bind interface for Waitress |
| `FLASK_PORT` / `PORT` | `5000` | Server port (`PORT` is automatically injected by Render) |
| `ADMIN_USERNAME` | `admin` | Analyst login username |
| `ADMIN_PASSWORD` | `admin` | Analyst login password (hashed in memory at startup if `ADMIN_PASSWORD_HASH` is unset) |
| `ADMIN_PASSWORD_HASH` | — | Preferred Werkzeug password hash (`scrypt:...`) for production |
| `PYTHONUNBUFFERED` | — | Set to `1` on Render for unbuffered startup logs |

> Always override `FLASK_SECRET_KEY`, `FLASK_COOKIE_SECURE=1`, and `ADMIN_USERNAME` + `ADMIN_PASSWORD` / `ADMIN_PASSWORD_HASH` in production.

---

## Running Tests

```bash
python -m pytest -v
```

Runs `23` automated tests covering health/security headers, SPA routes, login/logout lifecycle, auth protection, single-transaction scoring for both models, input validation, batch CSV upload/scoring/download, metrics/charts endpoints, and derived feature engineering.

---

## Production Deployment Optimization

Deploying scikit-learn + XGBoost to Render's Free tier (`0.1 CPU`, `512 MB RAM`) originally produced a **730 MiB** build slug (due to Linux `xgboost` pulling `nvidia-nccl-cu12` plus dev plotting packages) and exceeded startup timeout when unpickling models synchronously before opening `$PORT`.

Two targeted optimizations resolved this:
1. **Lean Linux runtime dependencies (`requirements.txt`):** Switched Linux installs to `xgboost-cpu==2.1.1` (eliminating the `336.6 MB` CUDA NCCL wheel) and moved `matplotlib`, `seaborn`, and `pytest` to `requirements-dev.txt`, reducing the Render build slug from **730 MiB to 144 MiB (~80% smaller)**.
2. **Fast port binding & lazy background loading (`app.py`, `wsgi.py`):** Deferred `pandas`, `xgboost`, `joblib`, and `.pkl` bundle loading behind a thread-safe `ensure_models_loaded()` loader with a daemon warm-up thread (`delay_seconds=2.0`) and `n_jobs = 1` / `LOKY_MAX_CPU_COUNT=1`. `import app` dropped from `26.30s` to `0.38s` locally, allowing Waitress to bind `0.0.0.0:$PORT` in seconds on Render while keeping `/api/health` immediately responsive.

### Deploying Your Own Copy
- **Render (Backend):** Connect this repository as a Python Web Service (or Blueprint via `render.yaml`) with `PYTHON_VERSION=3.12.0`, `PYTHONUNBUFFERED=1`, `FLASK_COOKIE_SECURE=1`, a generated `FLASK_SECRET_KEY`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD`. Build command: `pip install -r requirements.txt`. Start command: `python wsgi.py`. Health check path: `/api/health`. *(Tip: add `frontend/**` under **Ignored Paths** so UI-only commits do not rebuild the backend.)*
- **Vercel (Frontend):** Import this repository with **Root Directory** set to `frontend` and **Framework Preset** set to `Vite`. Update the destination URL in `frontend/vercel.json` to match your Render service URL.
