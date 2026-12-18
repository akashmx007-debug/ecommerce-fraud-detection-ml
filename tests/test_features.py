import pandas as pd
import pytest
from features import BASE_FEATURES, add_derived_features


def test_add_derived_features_computes_expected_columns_and_guards_zero_quantity():
    df = pd.DataFrame(
        [
            [200.0, "PayPal", "electronics", 0, 28, "mobile", 0, 3, 0],
            [100.0, "credit card", "clothing", 4, 40, "desktop", 180, 14, 1],
        ],
        columns=BASE_FEATURES,
    )

    out = add_derived_features(df)

    expected_cols = BASE_FEATURES + [
        "Amount_Per_Unit",
        "Log_Amount",
        "Amount_Per_Acct_Day",
        "Is_New_Account",
        "Is_Off_Hours",
    ]
    assert list(out.columns) == expected_cols

    # Row 0: Quantity clipped to 1, new account (<=30), off-hours (3)
    assert out.loc[0, "Quantity"] == 1.0
    assert out.loc[0, "Amount_Per_Unit"] == pytest.approx(200.0)
    assert out.loc[0, "Amount_Per_Acct_Day"] == pytest.approx(200.0)
    assert out.loc[0, "Is_New_Account"] == 1
    assert out.loc[0, "Is_Off_Hours"] == 1

    # Row 1: Established account (180), daytime (14)
    assert out.loc[1, "Amount_Per_Unit"] == pytest.approx(25.0)
    assert out.loc[1, "Is_New_Account"] == 0
    assert out.loc[1, "Is_Off_Hours"] == 0
