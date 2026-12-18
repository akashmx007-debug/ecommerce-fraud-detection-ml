import io
from functools import wraps
import json
import os
import secrets
import sys
import threading
import time
from flask import Flask, Response, request, jsonify, render_template, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

os.environ.setdefault("LOKY_MAX_CPU_COUNT", "1")
os.environ.setdefault("OMP_NUM_THREADS", "1")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "model")
FRONTEND_DIST_DIR = os.path.join(BASE_DIR, "frontend", "dist")

if MODEL_DIR not in sys.path:
    sys.path.insert(0, MODEL_DIR)

BASE_FEATURES = [
    "Transaction Amount",
    "Payment Method",
    "Product Category",
    "Quantity",
    "Customer Age",
    "Device Used",
    "Account Age Days",
    "Transaction Hour",
    "Address Match",
]

app = Flask(
    __name__,
    static_folder=os.path.join(BASE_DIR, "static"),
    template_folder=os.path.join(BASE_DIR, "templates"),
)


def _load_or_create_secret_key():
    env_key = os.environ.get("FLASK_SECRET_KEY")
    if env_key:
        return env_key
    secret_file = os.path.join(BASE_DIR, ".flask_secret")
    if os.path.isfile(secret_file):
        with open(secret_file, "r", encoding="utf-8") as f:
            key = f.read().strip()
            if key:
                return key
    key = secrets.token_hex(32)
    with open(secret_file, "w", encoding="utf-8") as f:
        f.write(key)
    return key


app.config["SECRET_KEY"] = _load_or_create_secret_key()
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = os.environ.get("FLASK_COOKIE_SECURE", "0") == "1"
app.config["MAX_CONTENT_LENGTH"] = 32 * 1024 * 1024  # 32 MB upload limit

ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD_HASH = os.environ.get("ADMIN_PASSWORD_HASH") or generate_password_hash(
    os.environ.get("ADMIN_PASSWORD", "admin")
)
USERS = {
    ADMIN_USERNAME: {
        "password_hash": ADMIN_PASSWORD_HASH,
        "role": "Risk Operations Analyst",
    }
}


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("user"):
            return jsonify({"error": "Authentication required."}), 401
        return fn(*args, **kwargs)

    return wrapper


@app.after_request
def add_security_headers(response):
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response

_PD_LOCK = threading.Lock()
_MODEL_LOCK = threading.Lock()
_ml_state = {
    "pd": None,
    "xgb": None,
    "add_derived_features": None,
    "xgboost_bundle": None,
    "stacking_bundle": None,
    "warmup_started": False,
}


def _get_pd_and_features():
    """Import pandas and shared feature helpers lazily to keep app boot fast."""
    if _ml_state["pd"] is None:
        with _PD_LOCK:
            if _ml_state["pd"] is None:
                import pandas as pd
                from features import add_derived_features

                _ml_state["add_derived_features"] = add_derived_features
                _ml_state["pd"] = pd
    return _ml_state["pd"], _ml_state["add_derived_features"]


def ensure_models_loaded():
    """Load and cache trained ML bundles once on demand or during background warmup."""
    if _ml_state["xgboost_bundle"] is not None and _ml_state["stacking_bundle"] is not None:
        return _ml_state["xgboost_bundle"], _ml_state["stacking_bundle"]
    with _MODEL_LOCK:
        if _ml_state["xgboost_bundle"] is None or _ml_state["stacking_bundle"] is None:
            import joblib
            import xgboost as xgb

            _ml_state["xgb"] = xgb
            _get_pd_and_features()
            if _ml_state["xgboost_bundle"] is None:
                _ml_state["xgboost_bundle"] = joblib.load(os.path.join(BASE_DIR, "fraud_xg.pkl"))
            if _ml_state["stacking_bundle"] is None:
                bundle = joblib.load(os.path.join(BASE_DIR, "fraud_stack.pkl"))
                pipeline = bundle.get("pipeline") if isinstance(bundle, dict) else bundle
                clf = getattr(pipeline, "named_steps", {}).get("clf")
                if hasattr(clf, "n_jobs"):
                    clf.n_jobs = 1
                _ml_state["stacking_bundle"] = bundle
            print("[FraudGuard] ML models loaded and ready.", flush=True)
    return _ml_state["xgboost_bundle"], _ml_state["stacking_bundle"]


def start_model_warmup(delay_seconds=2.0):
    """Preload ML models asynchronously after the web server binds its port."""
    if _ml_state["warmup_started"]:
        return
    _ml_state["warmup_started"] = True

    def _warm():
        try:
            if delay_seconds > 0:
                time.sleep(delay_seconds)
            ensure_models_loaded()
        except Exception as exc:
            print(f"[FraudGuard] Background model warmup failed: {exc}", flush=True)

    threading.Thread(target=_warm, daemon=True, name="model-warmup").start()

PAYMENT_METHODS = {
    "0": "PayPal",
    "1": "credit card",
    "2": "debit card",
    "3": "bank transfer",
}

PRODUCT_CATEGORIES = {
    "0": "electronics",
    "1": "toys & games",
    "2": "clothing",
    "3": "home & garden",
    "4": "health & beauty",
}

DEVICES_USED = {
    "0": "desktop",
    "1": "tablet",
    "2": "mobile",
}

ADDRESS_MATCH_MAP = {
    "0": "No",
    "1": "Yes",
}

REVERSE_PAYMENT = {v.lower(): k for k, v in PAYMENT_METHODS.items()}
REVERSE_CATEGORY = {v.lower(): k for k, v in PRODUCT_CATEGORIES.items()}
REVERSE_DEVICE = {v.lower(): k for k, v in DEVICES_USED.items()}
REVERSE_ADDRESS = {v.lower(): k for k, v in ADDRESS_MATCH_MAP.items()}


def load_metrics():
    metrics_path = os.path.join(MODEL_DIR, "metrics.json")
    if os.path.isfile(metrics_path):
        with open(metrics_path, "r", encoding="utf-8") as f:
            return json.load(f)
    return {
        "models": [],
        "accuracyComparison": [],
        "classDistribution": [],
    }


def has_built_spa():
    return os.path.isfile(os.path.join(FRONTEND_DIST_DIR, "index.html"))


def serve_spa_or_template(template_name):
    if has_built_spa():
        return send_from_directory(FRONTEND_DIST_DIR, "index.html")
    return render_template(template_name)


def get_model_and_threshold(model_name):
    if model_name not in ("XGBClassifier", "StackingClassifier"):
        raise ValueError("Model must be XGBClassifier or StackingClassifier.")
    xgboost_bundle, stacking_bundle = ensure_models_loaded()
    bundle = xgboost_bundle if model_name == "XGBClassifier" else stacking_bundle
    if isinstance(bundle, dict) and "pipeline" in bundle:
        return bundle["pipeline"], float(bundle.get("threshold", 0.5))
    return bundle, 0.5


def build_feature_contributions(pipeline, fe_df, raw_row, model_name):
    """Compute grouped per-prediction TreeSHAP log-odds contributions from the XGBoost booster."""
    ensure_models_loaded()
    xgb = _ml_state["xgb"]
    prep = pipeline.named_steps["prep"]
    clf = pipeline.named_steps["clf"]

    if model_name == "XGBClassifier":
        xgb_clf = clf
        is_proxy = False
        source = "Exact XGBoost Feature Contributions (TreeSHAP log-odds)"
    else:
        xgb_clf = clf.named_estimators_["xgb"]
        is_proxy = True
        source = "XGBoost Base-Learner Drivers (Stacking Proxy)"

    x_transformed = prep.transform(fe_df)
    feature_names = prep.get_feature_names_out()
    contribs = xgb_clf.get_booster().predict(xgb.DMatrix(x_transformed), pred_contribs=True)[0]

    amount_val = float(raw_row["Transaction Amount"])
    qty_val = int(float(raw_row["Quantity"]))
    age_val = int(float(raw_row["Customer Age"]))
    acct_age_val = int(float(raw_row["Account Age Days"]))
    hour_val = int(float(raw_row["Transaction Hour"]))
    addr_label = "Yes" if int(raw_row["Address Match"]) == 1 else "No"

    display_values = {
        "Payment Method": str(raw_row["Payment Method"]),
        "Product Category": str(raw_row["Product Category"]),
        "Device Used": str(raw_row["Device Used"]),
        "Transaction Amount": f"${amount_val:.2f}",
        "Quantity": str(qty_val),
        "Customer Age": f"{age_val} yrs",
        "Account Age Days": f"{acct_age_val} days",
        "Transaction Hour": f"{hour_val:02d}:00",
        "Address Match": addr_label,
        "Amount per Unit": f"${float(fe_df['Amount_Per_Unit'].iloc[0]):.2f}",
        "Spend vs. Account Age": f"${float(fe_df['Amount_Per_Acct_Day'].iloc[0]):.2f}/day",
    }

    name_to_group = {
        "num__Transaction Amount": "Transaction Amount",
        "num__Log_Amount": "Transaction Amount",
        "num__Quantity": "Quantity",
        "num__Customer Age": "Customer Age",
        "num__Account Age Days": "Account Age Days",
        "num__Is_New_Account": "Account Age Days",
        "num__Transaction Hour": "Transaction Hour",
        "num__Is_Off_Hours": "Transaction Hour",
        "num__Address Match": "Address Match",
        "num__Amount_Per_Unit": "Amount per Unit",
        "num__Amount_Per_Acct_Day": "Spend vs. Account Age",
    }

    grouped = {}
    for fname, cval in zip(feature_names, contribs[:-1]):
        if fname.startswith("cat__Payment Method_"):
            group = "Payment Method"
        elif fname.startswith("cat__Product Category_"):
            group = "Product Category"
        elif fname.startswith("cat__Device Used_"):
            group = "Device Used"
        else:
            group = name_to_group.get(fname, fname)
        grouped[group] = grouped.get(group, 0.0) + float(cval)

    ranked = sorted(grouped.items(), key=lambda item: abs(item[1]), reverse=True)[:6]
    drivers = [
        {
            "feature": group,
            "displayValue": display_values.get(group, ""),
            "contribution": round(val, 3),
            "direction": "risk_up" if val >= 0 else "risk_down",
        }
        for group, val in ranked
    ]

    return {
        "source": source,
        "isProxy": is_proxy,
        "baseValue": round(float(contribs[-1]), 3),
        "drivers": drivers,
    }


def prepare_batch_dataframe(df):
    """Normalize uploaded CSV columns into the 9 base features expected by the ML pipeline."""
    work = df.copy()
    if "Address Match" not in work.columns:
        if "Shipping Address" in work.columns and "Billing Address" in work.columns:
            work["Address Match"] = (
                work["Shipping Address"].astype(str).str.strip()
                == work["Billing Address"].astype(str).str.strip()
            ).astype(int)
        else:
            raise ValueError("CSV must contain 'Address Match' or both 'Shipping Address' and 'Billing Address'.")
    else:
        work["Address Match"] = (
            work["Address Match"]
            .astype(str)
            .str.strip()
            .str.lower()
            .map({"1": 1, "yes": 1, "true": 1, "0": 0, "no": 0, "false": 0})
            .fillna(0)
            .astype(int)
        )

    missing = [col for col in BASE_FEATURES if col not in work.columns]
    if missing:
        raise ValueError(f"CSV is missing required feature columns: {', '.join(missing)}")

    work["Payment Method"] = work["Payment Method"].astype(str).str.strip()
    work["Product Category"] = work["Product Category"].astype(str).str.strip()
    work["Device Used"] = work["Device Used"].astype(str).str.strip()
    return work


def load_uploaded_or_sample_csv(missing_msg="No CSV file uploaded."):
    """Load either a workspace sample CSV or an uploaded multipart CSV file."""
    pd, _ = _get_pd_and_features()
    sample = request.form.get("sample") or (request.get_json(silent=True) or {}).get("sample")
    if sample == "upload":
        return pd.read_csv(os.path.join(BASE_DIR, "upload.csv"), encoding="unicode_escape"), "upload.csv"
    if sample == "test":
        return pd.read_csv(os.path.join(BASE_DIR, "test_data", "test_data.csv"), encoding="unicode_escape"), "test_data.csv"
    if sample is not None:
        raise ValueError(f"Unknown sample dataset '{sample}'.")
    if "datasetfile" not in request.files:
        raise ValueError(missing_msg)
    dataset = request.files["datasetfile"]
    if not dataset.filename:
        raise ValueError("Please select a CSV file.")
    return pd.read_csv(dataset, encoding="unicode_escape"), dataset.filename


def run_fraud_prediction(payload):
    """Validate inputs, apply shared feature engineering, and score with calibrated threshold."""
    required_fields = [
        "Transaction_Amount",
        "Payment_Method",
        "Product_Category",
        "Quantity",
        "Customer_Age",
        "Device_Used",
        "Account_Age_Days",
        "Transaction_Hour",
        "Address_Match",
        "Model",
    ]
    missing = [f for f in required_fields if payload.get(f) in (None, "")]
    if missing:
        raise ValueError(f"Missing required fields: {', '.join(missing)}")

    payment_code = str(payload["Payment_Method"])
    category_code = str(payload["Product_Category"])
    device_code = str(payload["Device_Used"])
    address_code = str(payload["Address_Match"])
    model_name = str(payload["Model"])

    if payment_code not in PAYMENT_METHODS:
        raise ValueError("Invalid Payment_Method value.")
    if category_code not in PRODUCT_CATEGORIES:
        raise ValueError("Invalid Product_Category value.")
    if device_code not in DEVICES_USED:
        raise ValueError("Invalid Device_Used value.")
    if address_code not in ADDRESS_MATCH_MAP:
        raise ValueError("Invalid Address_Match value.")
    if model_name not in ("XGBClassifier", "StackingClassifier"):
        raise ValueError("Model must be XGBClassifier or StackingClassifier.")

    try:
        amount = float(payload["Transaction_Amount"])
        quantity = float(payload["Quantity"])
        customer_age = float(payload["Customer_Age"])
        account_age_days = float(payload["Account_Age_Days"])
        transaction_hour = float(payload["Transaction_Hour"])
    except (TypeError, ValueError) as exc:
        raise ValueError("Numeric transaction fields must be valid numbers.") from exc

    if amount < 0:
        raise ValueError("Transaction_Amount must be 0 or greater.")
    if quantity < 1:
        raise ValueError("Quantity must be 1 or greater.")
    if not (1 <= customer_age <= 120):
        raise ValueError("Customer_Age must be between 1 and 120.")
    if account_age_days < 0:
        raise ValueError("Account_Age_Days must be 0 or greater.")
    if not (0 <= transaction_hour <= 23):
        raise ValueError("Transaction_Hour must be between 0 and 23.")

    pd, add_derived_features = _get_pd_and_features()
    raw_df = pd.DataFrame(
        [
            [
                amount,
                PAYMENT_METHODS[payment_code],
                PRODUCT_CATEGORIES[category_code],
                quantity,
                customer_age,
                DEVICES_USED[device_code],
                account_age_days,
                transaction_hour,
                int(address_code),
            ]
        ],
        columns=BASE_FEATURES,
    )
    fe_df = add_derived_features(raw_df)

    pipeline, threshold = get_model_and_threshold(model_name)

    fraud_prob = float(pipeline.predict_proba(fe_df)[0][1])
    is_fraudulent = fraud_prob >= threshold
    results = "Fraudulent" if is_fraudulent else "Not Fraudulent"

    return {
        "prediction": results,
        "isFraudulent": is_fraudulent,
        "fraudProbability": round(fraud_prob * 100, 2),
        "thresholdPct": round(threshold * 100, 1),
        "model": model_name,
        "featureContributions": build_feature_contributions(pipeline, fe_df, raw_df.iloc[0], model_name),
        "summary": {
            "Transaction_Amount": payload["Transaction_Amount"],
            "Payment_Method": PAYMENT_METHODS[payment_code],
            "Product_Category": PRODUCT_CATEGORIES[category_code],
            "Quantity": payload["Quantity"],
            "Customer_Age": payload["Customer_Age"],
            "Device_Used": DEVICES_USED[device_code],
            "Account_Age_Days": payload["Account_Age_Days"],
            "Transaction_Hour": payload["Transaction_Hour"],
            "Address_Match": ADDRESS_MATCH_MAP[address_code],
        },
    }


def serialize_dataframe(df, max_rows=250):
    total_rows = int(len(df))
    total_columns = int(len(df.columns))

    fraud_count = None
    legit_count = None
    if "Is Fraudulent" in df.columns:
        col = df["Is Fraudulent"].astype(str).str.strip().str.lower()
        fraud_count = int(col.isin(["1", "fraudulent", "true", "yes"]).sum())
        legit_count = int(total_rows - fraud_count)

    preview_df = df.head(max_rows).copy()
    preview_df = preview_df.fillna("-")
    for col in preview_df.columns:
        preview_df[col] = preview_df[col].astype(str)

    return {
        "columns": list(preview_df.columns),
        "rows": preview_df.to_dict(orient="records"),
        "totalRows": total_rows,
        "displayedRows": int(len(preview_df)),
        "totalColumns": total_columns,
        "fraudCount": fraud_count,
        "legitCount": legit_count,
    }


# ---------------------------------------------------------------------------
# SPA / Legacy Template Routes
# ---------------------------------------------------------------------------

@app.route("/assets/<path:filename>")
def frontend_assets(filename):
    assets_dir = os.path.join(FRONTEND_DIST_DIR, "assets")
    if os.path.isdir(assets_dir):
        return send_from_directory(assets_dir, filename)
    return jsonify({"error": "Frontend assets not built"}), 404


@app.route("/")
@app.route("/index")
def index():
    return serve_spa_or_template("index.html")


@app.route("/login")
def login():
    return serve_spa_or_template("login.html")


@app.route("/upload")
def upload():
    return serve_spa_or_template("upload.html")


@app.route("/prediction")
def prediction():
    return serve_spa_or_template("prediction.html")


@app.route("/performance")
def performance():
    return serve_spa_or_template("performance.html")


@app.route("/chart")
@app.route("/analytics")
def chart():
    return serve_spa_or_template("chart.html")


@app.route("/preview", methods=["POST"])
@login_required
def preview():
    try:
        df, _ = load_uploaded_or_sample_csv("No CSV file uploaded.")
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    if "Id" in df.columns:
        df.set_index("Id", inplace=True)
    return render_template("preview.html", df_view=df)


@app.route("/predict", methods=["POST"])
@login_required
def predict():
    try:
        res = run_fraud_prediction(request.form)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    s = res["summary"]
    return render_template(
        "result.html",
        prediction_text=res["prediction"],
        model=res["model"],
        Transaction_Amount=s["Transaction_Amount"],
        Pay=s["Payment_Method"],
        prod=s["Product_Category"],
        Quantity=s["Quantity"],
        Customer_Age=s["Customer_Age"],
        Devi=s["Device_Used"],
        Account_Age_Days=s["Account_Age_Days"],
        Transaction_Hour=s["Transaction_Hour"],
        Address=s["Address_Match"],
    )


# ---------------------------------------------------------------------------
# JSON API Routes for React Frontend
# ---------------------------------------------------------------------------

@app.route("/api/health", methods=["GET"])
def api_health():
    return jsonify({
        "status": "ok",
        "spaBuilt": has_built_spa(),
        "modelsLoaded": ["StackingClassifier", "XGBClassifier"],
        "modelsReady": _ml_state["xgboost_bundle"] is not None and _ml_state["stacking_bundle"] is not None,
    })

@app.route("/api/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))
    record = USERS.get(username)
    if record and check_password_hash(record["password_hash"], password):
        session.clear()
        user_info = {"username": username, "role": record["role"]}
        session["user"] = user_info
        return jsonify({"ok": True, "user": user_info})
    return jsonify({"ok": False, "error": "Invalid credentials."}), 401


@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


@app.route("/api/me", methods=["GET"])
def api_me():
    user = session.get("user")
    if not user:
        return jsonify({"authenticated": False}), 401
    return jsonify({"authenticated": True, "user": user})


@app.route("/api/preview", methods=["POST"])
@login_required
def api_preview():
    try:
        df, file_name = load_uploaded_or_sample_csv("No CSV file uploaded.")
        data = serialize_dataframe(df)
        data["fileName"] = file_name
        return jsonify(data)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        return jsonify({"error": f"Failed to parse CSV file: {exc}"}), 400


@app.route("/api/predict-batch", methods=["POST"])
@login_required
def api_predict_batch():
    try:
        model_name = request.form.get("model") or (request.get_json(silent=True) or {}).get("model") or "StackingClassifier"
        download_csv = request.args.get("download") == "1"
        df, file_name = load_uploaded_or_sample_csv("No CSV file uploaded for batch scoring.")

        work = prepare_batch_dataframe(df)
        _, add_derived_features = _get_pd_and_features()
        fe_df = add_derived_features(work)
        pipeline, threshold = get_model_and_threshold(model_name)

        probs = pipeline.predict_proba(fe_df)[:, 1]
        is_fraud = probs >= threshold

        scored = df.copy()
        scored["Predicted_Label"] = ["Fraudulent" if flag else "Not Fraudulent" for flag in is_fraud]
        scored["Fraud_Probability_Pct"] = [round(float(p) * 100, 2) for p in probs]

        if download_csv:
            base_name = os.path.splitext(os.path.basename(file_name))[0]
            csv_buffer = io.StringIO()
            scored.to_csv(csv_buffer, index=False)
            return Response(
                csv_buffer.getvalue(),
                mimetype="text/csv; charset=utf-8",
                headers={
                    "Content-Disposition": f'attachment; filename="{base_name}_scored_{model_name}.csv"'
                },
            )

        total_rows = int(len(scored))
        flagged_count = int(is_fraud.sum())
        safe_count = int(total_rows - flagged_count)

        preview_scored = scored.head(250).fillna("-").copy()
        for col in preview_scored.columns:
            preview_scored[col] = preview_scored[col].astype(str)

        return jsonify({
            "fileName": file_name,
            "model": model_name,
            "thresholdPct": round(threshold * 100, 1),
            "totalRows": total_rows,
            "displayedRows": int(len(preview_scored)),
            "flaggedCount": flagged_count,
            "safeCount": safe_count,
            "fraudRatePct": round((flagged_count * 100.0 / total_rows) if total_rows else 0.0, 2),
            "columns": list(preview_scored.columns),
            "rows": preview_scored.to_dict(orient="records"),
            "csvContent": scored.to_csv(index=False),
        })
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        return jsonify({"error": f"Batch scoring failed: {exc}"}), 500


@app.route("/api/predict", methods=["POST"])
@login_required
def api_predict():
    payload = request.get_json(silent=True)
    if payload is None:
        return jsonify({"error": "Expected JSON request body."}), 400
    try:
        result = run_fraud_prediction(payload)
        return jsonify(result)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        return jsonify({"error": f"Prediction failed: {exc}"}), 500


@app.route("/api/sample-transactions", methods=["GET"])
@login_required
def api_sample_transactions():
    pd, _ = _get_pd_and_features()
    csv_path = os.path.join(BASE_DIR, "test_data", "test_data.csv")
    df = pd.read_csv(csv_path, encoding="unicode_escape")
    samples = []
    for idx, row in df.iterrows():
        samples.append({
            "id": int(idx) + 1,
            "label": str(row.get("Is Fraudulent", "")),
            "Transaction_Amount": str(row["Transaction Amount"]),
            "Payment_Method": REVERSE_PAYMENT.get(str(row["Payment Method"]).strip().lower(), "0"),
            "Payment_Method_Label": str(row["Payment Method"]),
            "Product_Category": REVERSE_CATEGORY.get(str(row["Product Category"]).strip().lower(), "0"),
            "Product_Category_Label": str(row["Product Category"]),
            "Quantity": str(row["Quantity"]),
            "Customer_Age": str(row["Customer Age"]),
            "Device_Used": REVERSE_DEVICE.get(str(row["Device Used"]).strip().lower(), "0"),
            "Device_Used_Label": str(row["Device Used"]),
            "Account_Age_Days": str(row["Account Age Days"]),
            "Transaction_Hour": str(row["Transaction Hour"]),
            "Address_Match": REVERSE_ADDRESS.get(str(row["Address Match"]).strip().lower(), "1"),
            "Address_Match_Label": str(row["Address Match"]),
        })
    return jsonify({"samples": samples})


@app.route("/api/performance", methods=["GET"])
def api_performance():
    metrics = load_metrics()
    return jsonify({
        "dataset": metrics.get("dataset"),
        "models": metrics.get("models", []),
    })


@app.route("/api/charts", methods=["GET"])
def api_charts():
    metrics = load_metrics()
    return jsonify({
        "dataset": metrics.get("dataset"),
        "accuracyComparison": metrics.get("accuracyComparison", []),
        "classDistribution": metrics.get("classDistribution", []),
        "edaPlots": [
            {"title": "Payment Method Count", "imageUrl": "/static/payment.png", "category": "Categorical"},
            {"title": "Product Category Distribution", "imageUrl": "/static/category.png", "category": "Categorical"},
            {"title": "Device Used Count", "imageUrl": "/static/device.png", "category": "Categorical"},
            {"title": "Transaction Hour Distribution", "imageUrl": "/static/hour.png", "category": "Temporal"},
            {"title": "Account Age (Days)", "imageUrl": "/static/accage.png", "category": "Account"},
            {"title": "Customer Age Density", "imageUrl": "/static/cage.png", "category": "Demographic"},
            {"title": "Quantity Density", "imageUrl": "/static/quantity.png", "category": "Transaction"},
            {"title": "Transaction Amount Density", "imageUrl": "/static/amount.png", "category": "Transaction"},
        ],
    })


if __name__ == "__main__":
    render_port = os.environ.get("PORT")
    default_host = "0.0.0.0" if render_port else "127.0.0.1"
    host = os.environ.get("FLASK_HOST", default_host)
    port = int(render_port or os.environ.get("FLASK_PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "0") == "1"
    if debug:
        app.run(host=host, port=port, debug=True)
    else:
        try:
            from waitress import serve

            start_model_warmup(delay_seconds=2.0)
            print(f"Serving FraudGuard ML via Waitress on http://{host}:{port}", flush=True)
            serve(app, host=host, port=port, threads=4)
        except ImportError:
            app.run(host=host, port=port, debug=False)
