import json
import os
import sys

os.environ.setdefault("MPLCONFIGDIR", os.path.join(os.environ.get("TEMP", "."), "mpl_cache"))
os.environ.setdefault("LOKY_MAX_CPU_COUNT", "4")

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
import xgboost as xgb
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import (
    HistGradientBoostingClassifier,
    RandomForestClassifier,
    StackingClassifier,
)
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    classification_report,
    confusion_matrix,
    f1_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

MODEL_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(MODEL_DIR)
STATIC_DIR = os.path.join(PROJECT_DIR, "static")

if MODEL_DIR not in sys.path:
    sys.path.insert(0, MODEL_DIR)

from features import BASE_FEATURES, CATEGORICAL_FEATURES, add_derived_features


def build_preprocessor(feature_columns):
    num_cols = [c for c in feature_columns if c not in CATEGORICAL_FEATURES]
    return ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL_FEATURES),
            ("num", "passthrough", num_cols),
        ]
    )


def find_optimal_threshold(y_true, probs):
    thresholds = np.linspace(0.10, 0.70, 61)
    best_t = 0.50
    best_f1 = -1.0
    for t in thresholds:
        score = f1_score(y_true, (probs >= t).astype(int), zero_division=0)
        if score > best_f1:
            best_f1 = score
            best_t = float(round(t, 2))
    return best_t


def save_confusion_matrix(y_true, y_pred, title, output_path):
    cm = confusion_matrix(y_true, y_pred)
    fig, ax = plt.subplots(figsize=(6, 5))
    sns.heatmap(
        cm,
        annot=True,
        fmt="d",
        cmap="Blues",
        cbar=False,
        xticklabels=["Not Fraudulent (0)", "Fraudulent (1)"],
        yticklabels=["Not Fraudulent (0)", "Fraudulent (1)"],
        ax=ax,
    )
    ax.set_title(title, fontsize=13, fontweight="bold", pad=12)
    ax.set_xlabel("Predicted Label", fontsize=11)
    ax.set_ylabel("True Label", fontsize=11)
    plt.tight_layout()
    fig.savefig(output_path, dpi=150)
    plt.close(fig)


def evaluate_model(name, badge, pipeline, X_train, y_train, X_test, y_test, cv, cm_filename):
    oof_probs = cross_val_predict(pipeline, X_train, y_train, cv=cv, method="predict_proba", n_jobs=-1)[:, 1]
    threshold = find_optimal_threshold(y_train, oof_probs)

    pipeline.fit(X_train, y_train)
    train_probs = pipeline.predict_proba(X_train)[:, 1]
    test_probs = pipeline.predict_proba(X_test)[:, 1]

    train_preds = (train_probs >= threshold).astype(int)
    test_preds = (test_probs >= threshold).astype(int)

    train_acc = round(float(accuracy_score(y_train, train_preds) * 100), 1)
    test_acc = round(float(accuracy_score(y_test, test_preds) * 100), 1)
    roc_auc = round(float(roc_auc_score(y_test, test_probs)), 4)
    pr_auc = round(float(average_precision_score(y_test, test_probs)), 4)

    report = classification_report(y_test, test_preds, output_dict=True, zero_division=0)
    save_confusion_matrix(
        y_test,
        test_preds,
        f"{name} Confusion Matrix (Threshold = {threshold:.2f})",
        os.path.join(STATIC_DIR, cm_filename),
    )

    metrics = {
        "name": name,
        "badge": badge,
        "trainAccuracy": train_acc,
        "testAccuracy": test_acc,
        "rocAuc": roc_auc,
        "prAuc": pr_auc,
        "threshold": threshold,
        "confusionMatrixUrl": f"/static/{cm_filename}",
        "classes": [
            {
                "label": "0 (Not Fraudulent)",
                "recall": round(float(report["0"]["recall"]), 2),
                "f1": round(float(report["0"]["f1-score"]), 2),
                "precision": round(float(report["0"]["precision"]), 2),
            },
            {
                "label": "1 (Fraudulent)",
                "recall": round(float(report["1"]["recall"]), 2),
                "f1": round(float(report["1"]["f1-score"]), 2),
                "precision": round(float(report["1"]["precision"]), 2),
            },
        ],
    }
    return {"pipeline": pipeline, "threshold": threshold, "model_name": name}, metrics


def main():
    csv_path = os.path.join(MODEL_DIR, "Fraudulent_E-Commerce_Transaction_Data_2.csv")
    df = pd.read_csv(csv_path)
    df["Address Match"] = (df["Shipping Address"] == df["Billing Address"]).astype(int)

    X = df[BASE_FEATURES].copy()
    y = df["Is Fraudulent"].astype(int)

    total_rows = int(len(df))
    legit_count = int((y == 0).sum())
    fraud_count = int((y == 1).sum())

    # Stratified split BEFORE any feature fitting or threshold tuning (prevents data leakage)
    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )

    X_train = add_derived_features(X_train_raw)
    X_test = add_derived_features(X_test_raw)

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    xgb_pipe = Pipeline([
        ("prep", build_preprocessor(X_train.columns)),
        ("clf", xgb.XGBClassifier(
            n_estimators=250,
            max_depth=4,
            learning_rate=0.05,
            subsample=0.85,
            colsample_bytree=0.85,
            min_child_weight=3,
            eval_metric="aucpr",
            random_state=42,
            n_jobs=-1,
        )),
    ])

    stack_pipe = Pipeline([
        ("prep", build_preprocessor(X_train.columns)),
        ("clf", StackingClassifier(
            estimators=[
                ("xgb", xgb.XGBClassifier(
                    n_estimators=220,
                    max_depth=4,
                    learning_rate=0.05,
                    subsample=0.85,
                    colsample_bytree=0.85,
                    min_child_weight=3,
                    eval_metric="aucpr",
                    random_state=42,
                    n_jobs=1,
                )),
                ("hgb", HistGradientBoostingClassifier(
                    max_iter=200,
                    max_depth=5,
                    learning_rate=0.05,
                    min_samples_leaf=20,
                    random_state=42,
                )),
                ("rf", RandomForestClassifier(
                    n_estimators=250,
                    max_depth=12,
                    min_samples_leaf=5,
                    random_state=42,
                    n_jobs=1,
                )),
            ],
            final_estimator=LogisticRegression(max_iter=1000, random_state=42),
            cv=5,
            n_jobs=-1,
        )),
    ])

    stack_bundle, stack_metrics = evaluate_model(
        name="StackingClassifier",
        badge="Recommended · Highest AUC",
        pipeline=stack_pipe,
        X_train=X_train,
        y_train=y_train,
        X_test=X_test,
        y_test=y_test,
        cv=cv,
        cm_filename="output1.png",
    )

    xg_bundle, xg_metrics = evaluate_model(
        name="XGBClassifier",
        badge="Fast Gradient Boost",
        pipeline=xgb_pipe,
        X_train=X_train,
        y_train=y_train,
        X_test=X_test,
        y_test=y_test,
        cv=cv,
        cm_filename="output.png",
    )

    # Save retrained bundles to both project root and model/ directory
    for target_dir in (PROJECT_DIR, MODEL_DIR):
        joblib.dump(xg_bundle, os.path.join(target_dir, "fraud_xg.pkl"))
        joblib.dump(stack_bundle, os.path.join(target_dir, "fraud_stack.pkl"))

    legit_pct = round(legit_count * 100.0 / total_rows, 1)
    fraud_pct = round(100.0 - legit_pct, 1)

    metrics_payload = {
        "dataset": {
            "totalRows": total_rows,
            "legitCount": legit_count,
            "fraudCount": fraud_count,
            "legitPct": legit_pct,
            "fraudPct": fraud_pct,
            "trainRows": int(len(X_train)),
            "testRows": int(len(X_test)),
        },
        "models": [stack_metrics, xg_metrics],
        "accuracyComparison": [
            {
                "model": stack_metrics["name"],
                "trainAccuracy": stack_metrics["trainAccuracy"],
                "testAccuracy": stack_metrics["testAccuracy"],
                "rocAucPct": round(stack_metrics["rocAuc"] * 100, 1),
            },
            {
                "model": xg_metrics["name"],
                "trainAccuracy": xg_metrics["trainAccuracy"],
                "testAccuracy": xg_metrics["testAccuracy"],
                "rocAucPct": round(xg_metrics["rocAuc"] * 100, 1),
            },
        ],
        "classDistribution": [
            {"name": "Not Fraudulent", "value": legit_pct, "count": legit_count, "color": "#10b981"},
            {"name": "Fraudulent", "value": fraud_pct, "count": fraud_count, "color": "#f43f5e"},
        ],
    }

    with open(os.path.join(MODEL_DIR, "metrics.json"), "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)

    accuracy_txt = (
        "E-Commerce Fraud Detection Based on Machine Learning (Leak-Free Stratified Pipeline)\n\n"
        "****************************************************\n"
        f"Dataset: {total_rows} transactions ({legit_count} legitimate / {fraud_count} fraudulent)\n"
        "****************************************************\n"
        f"Algorithm / Model Used: StackingClassifier (Threshold: {stack_metrics['threshold']})\n"
        f"Accuracy Train Score: {stack_metrics['trainAccuracy']}% | Test Score: {stack_metrics['testAccuracy']}%\n"
        f"ROC-AUC: {stack_metrics['rocAuc']} | PR-AUC: {stack_metrics['prAuc']}\n"
        "****************************************************\n"
        f"Algorithm / Model Used: XGBClassifier (Threshold: {xg_metrics['threshold']})\n"
        f"Accuracy Train Score: {xg_metrics['trainAccuracy']}% | Test Score: {xg_metrics['testAccuracy']}%\n"
        f"ROC-AUC: {xg_metrics['rocAuc']} | PR-AUC: {xg_metrics['prAuc']}\n"
        "****************************************************\n"
    )
    with open(os.path.join(PROJECT_DIR, "Accuracy.txt"), "w", encoding="utf-8") as f:
        f.write(accuracy_txt)

    print("Training complete!")
    print(json.dumps(metrics_payload, indent=2))


if __name__ == "__main__":
    main()
