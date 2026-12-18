import io
import pandas as pd
import pytest


VALID_HIGH_RISK = {
    "Transaction_Amount": "1450.00",
    "Payment_Method": "1",
    "Product_Category": "0",
    "Quantity": "4",
    "Customer_Age": "26",
    "Device_Used": "2",
    "Account_Age_Days": "3",
    "Transaction_Hour": "3",
    "Address_Match": "0",
    "Model": "StackingClassifier",
}

VALID_LOW_RISK = {
    "Transaction_Amount": "18.45",
    "Payment_Method": "1",
    "Product_Category": "0",
    "Quantity": "4",
    "Customer_Age": "39",
    "Device_Used": "1",
    "Account_Age_Days": "244",
    "Transaction_Hour": "10",
    "Address_Match": "1",
    "Model": "StackingClassifier",
}


def test_health_and_security_headers(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"
    assert data["spaBuilt"] is True
    assert set(data["modelsLoaded"]) == {"StackingClassifier", "XGBClassifier"}
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "SAMEORIGIN"
    assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"


@pytest.mark.parametrize("route", ["/", "/login", "/upload", "/prediction", "/performance", "/chart"])
def test_spa_routes_return_html(client, route):
    res = client.get(route)
    assert res.status_code == 200
    assert b'id="root"' in res.data
    assert b"Stop Fraudulent Orders Before They Ship" in res.data


def test_auth_required_on_protected_routes(client):
    assert client.get("/api/me").status_code == 401
    assert client.get("/api/sample-transactions").status_code == 401
    assert client.post("/api/preview", json={"sample": "test"}).status_code == 401
    assert client.post("/api/predict", json=VALID_LOW_RISK).status_code == 401
    assert client.post("/api/predict-batch", data={"sample": "test"}).status_code == 401
    assert client.post("/preview", data={}).status_code == 401
    assert client.post("/predict", data=VALID_LOW_RISK).status_code == 401


def test_login_logout_lifecycle(client):
    bad = client.post("/api/login", json={"username": "admin", "password": "wrong"})
    assert bad.status_code == 401

    ok = client.post("/api/login", json={"username": "admin", "password": "admin"})
    assert ok.status_code == 200
    assert ok.get_json()["ok"] is True
    cookie_header = ok.headers.get("Set-Cookie", "")
    assert "HttpOnly" in cookie_header and "SameSite=Lax" in cookie_header

    me = client.get("/api/me")
    assert me.status_code == 200
    assert me.get_json()["user"]["username"] == "admin"

    out = client.post("/api/logout")
    assert out.status_code == 200
    assert client.get("/api/me").status_code == 401


@pytest.mark.parametrize("model_name", ["StackingClassifier", "XGBClassifier"])
def test_single_prediction_high_and_low_risk(auth_client, model_name):
    r_high = auth_client.post("/api/predict", json={**VALID_HIGH_RISK, "Model": model_name})
    assert r_high.status_code == 200
    high_data = r_high.get_json()
    assert high_data["isFraudulent"] is True
    assert high_data["prediction"] == "Fraudulent"
    assert high_data["fraudProbability"] >= high_data["thresholdPct"]
    fc = high_data["featureContributions"]
    assert fc["isProxy"] is (model_name != "XGBClassifier")
    assert isinstance(fc["baseValue"], float)
    assert len(fc["drivers"]) == 6
    mags = [abs(d["contribution"]) for d in fc["drivers"]]
    assert mags == sorted(mags, reverse=True)
    assert any(d["direction"] == "risk_up" and d["contribution"] > 0 for d in fc["drivers"])

    r_low = auth_client.post("/api/predict", json={**VALID_LOW_RISK, "Model": model_name})
    assert r_low.status_code == 200
    low_data = r_low.get_json()
    assert low_data["isFraudulent"] is False
    assert low_data["prediction"] == "Not Fraudulent"


@pytest.mark.parametrize(
    "overrides",
    [
        {"Transaction_Amount": "-10"},
        {"Quantity": "0"},
        {"Customer_Age": "150"},
        {"Account_Age_Days": "-1"},
        {"Transaction_Hour": "24"},
        {"Transaction_Amount": "abc"},
        {"Model": "UnknownModel"},
        {"Payment_Method": "99"},
    ],
)
def test_single_prediction_rejects_invalid_inputs(auth_client, overrides):
    payload = {**VALID_LOW_RISK, **overrides}
    res = auth_client.post("/api/predict", json=payload)
    assert res.status_code == 400
    assert "error" in res.get_json()


def test_preview_and_batch_scoring_csv_upload_and_download(auth_client):
    csv_bytes = (
        "Transaction Amount,Payment Method,Product Category,Quantity,Customer Age,"
        "Device Used,Account Age Days,Transaction Hour,Address Match\n"
        "1450.0,credit card,electronics,4,26,mobile,3,3,No\n"
        "18.45,credit card,electronics,4,39,tablet,244,10,Yes\n"
    ).encode("utf-8")

    preview_res = auth_client.post(
        "/api/preview",
        data={"datasetfile": (io.BytesIO(csv_bytes), "mini.csv")},
        content_type="multipart/form-data",
    )
    assert preview_res.status_code == 200
    assert preview_res.get_json()["totalRows"] == 2

    batch_res = auth_client.post(
        "/api/predict-batch",
        data={"datasetfile": (io.BytesIO(csv_bytes), "mini.csv"), "model": "StackingClassifier"},
        content_type="multipart/form-data",
    )
    assert batch_res.status_code == 200
    bj = batch_res.get_json()
    assert bj["totalRows"] == 2
    assert bj["flaggedCount"] == 1
    assert bj["safeCount"] == 1

    dl_res = auth_client.post(
        "/api/predict-batch?download=1",
        data={"datasetfile": (io.BytesIO(csv_bytes), "mini.csv"), "model": "XGBClassifier"},
        content_type="multipart/form-data",
    )
    assert dl_res.status_code == 200
    assert "text/csv" in dl_res.mimetype
    df_out = pd.read_csv(io.StringIO(dl_res.data.decode("utf-8")))
    assert len(df_out) == 2
    assert {"Predicted_Label", "Fraud_Probability_Pct"}.issubset(df_out.columns)


def test_batch_scoring_rejects_missing_columns(auth_client):
    no_addr_csv = b"ColA,ColB\n1,2\n"
    res = auth_client.post(
        "/api/predict-batch",
        data={"datasetfile": (io.BytesIO(no_addr_csv), "bad.csv")},
        content_type="multipart/form-data",
    )
    assert res.status_code == 400
    assert "address match" in res.get_json()["error"].lower()

    missing_cols_csv = b"Address Match,Transaction Amount\nYes,100\n"
    res2 = auth_client.post(
        "/api/predict-batch",
        data={"datasetfile": (io.BytesIO(missing_cols_csv), "bad2.csv")},
        content_type="multipart/form-data",
    )
    assert res2.status_code == 400
    assert "missing required feature columns" in res2.get_json()["error"].lower()


def test_performance_and_charts_endpoints(client):
    perf = client.get("/api/performance")
    assert perf.status_code == 200
    models = perf.get_json()["models"]
    assert len(models) == 2
    assert {"rocAuc", "prAuc", "threshold"}.issubset(models[0].keys())

    charts = client.get("/api/charts")
    assert charts.status_code == 200
    cj = charts.get_json()
    assert cj["classDistribution"][0]["value"] == 94.8
    assert len(cj["edaPlots"]) == 8
    assert client.get("/static/img/hero-containers.jpg").status_code == 200
