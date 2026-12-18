"""Model pipelines and hyper-parameter grids for the two candidate models."""
from __future__ import annotations

from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

LOGISTIC = "logistic_regression"
FOREST = "random_forest"
SEED = 42


def build_pipeline(name: str) -> Pipeline:
    """Preprocessing and classifier in one Pipeline, so fitting only ever sees training data."""
    if name == LOGISTIC:
        prep = Pipeline([("impute", SimpleImputer(strategy="median")), ("scale", StandardScaler())])
        model = LogisticRegression(max_iter=5000, solver="lbfgs", random_state=SEED)
    elif name == FOREST:
        # Trees do not need scaling; imputation keeps the pipeline robust to missing values.
        prep = Pipeline([("impute", SimpleImputer(strategy="median"))])
        model = RandomForestClassifier(random_state=SEED, n_jobs=-1, max_features="sqrt")
    else:
        raise ValueError(f"unknown model {name!r}")
    pipe = Pipeline([("prep", prep), ("model", model)])
    pipe.set_output(transform="pandas")
    return pipe


def param_grid(name: str) -> dict[str, list]:
    # class_weight=None keeps probabilities close to real frequencies; "balanced" is tried too
    # to handle the ~20% minority class. Validation Brier/ECE show whether that hurt calibration.
    if name == LOGISTIC:
        return {"model__C": [0.01, 0.1, 1.0, 10.0], "model__class_weight": [None, "balanced"]}
    if name == FOREST:
        return {
            "model__n_estimators": [200, 400],
            "model__max_depth": [4, 6, 8, None],
            "model__min_samples_leaf": [5, 20, 50],
            "model__class_weight": [None, "balanced_subsample"],
        }
    raise ValueError(f"unknown model {name!r}")
