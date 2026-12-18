import numpy as np
import pandas as pd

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

CATEGORICAL_FEATURES = [
    "Payment Method",
    "Product Category",
    "Device Used",
]


def add_derived_features(frame: pd.DataFrame) -> pd.DataFrame:
    """Derive non-leaky domain features from the 9 base transaction inputs."""
    out = frame[BASE_FEATURES].copy()
    amount = pd.to_numeric(out["Transaction Amount"], errors="coerce").fillna(0.0).clip(lower=0.0)
    quantity = pd.to_numeric(out["Quantity"], errors="coerce").fillna(1.0).clip(lower=1.0)
    account_age = pd.to_numeric(out["Account Age Days"], errors="coerce").fillna(0.0).clip(lower=0.0)
    tx_hour = pd.to_numeric(out["Transaction Hour"], errors="coerce").fillna(0.0)

    out["Transaction Amount"] = amount
    out["Quantity"] = quantity
    out["Customer Age"] = pd.to_numeric(out["Customer Age"], errors="coerce").fillna(0.0)
    out["Account Age Days"] = account_age
    out["Transaction Hour"] = tx_hour
    out["Address Match"] = pd.to_numeric(out["Address Match"], errors="coerce").fillna(0).astype(int)

    out["Amount_Per_Unit"] = amount / quantity
    out["Log_Amount"] = np.log1p(amount)
    out["Amount_Per_Acct_Day"] = amount / (account_age + 1.0)
    out["Is_New_Account"] = (account_age <= 30).astype(int)
    out["Is_Off_Hours"] = ((tx_hour >= 0) & (tx_hour <= 5)).astype(int)
    return out
