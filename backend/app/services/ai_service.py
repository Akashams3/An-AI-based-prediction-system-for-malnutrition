"""
Group / District-Level Malnutrition AI Prediction Service.

Loads the three trained scikit-learn Pipeline models from Prediction_AI/saved_models/:
  - Stunting (%):     Children_under_5_years_who_are_stunted_height-for-age18_percent.joblib
  - Wasting (%):      Children_under_5_years_who_are_wasted_weight-for-height18_percent.joblib
  - Underweight (%):  Children_under_5_years_who_are_underweight_weight-for-age18_percent.joblib
"""

from pathlib import Path
from typing import Any
import joblib
import pandas as pd

ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent
PREDICTION_AI_DIR = ROOT_DIR / "Prediction_AI"
SAVED_MODELS_DIR = PREDICTION_AI_DIR / "saved_models"
DATASET_CSV_PATH = PREDICTION_AI_DIR / "dataset" / "datafile.csv"

MODEL_FILES = {
    "stunting": "Children_under_5_years_who_are_stunted_height-for-age18_percent.joblib",
    "wasting": "Children_under_5_years_who_are_wasted_weight-for-height18_percent.joblib",
    "underweight": "Children_under_5_years_who_are_underweight_weight-for-age18_percent.joblib",
}

# Key modifiable public-health indicators exposed cleanly in the UI
KEY_INDICATOR_META = [
    {
        "key": "Women (age 15-49) who are literate4 (%)",
        "label": "Women Literacy (%)",
        "min": 0,
        "max": 100,
        "goodHigh": True,
    },
    {
        "key": "Population living in households with an improved drinking-water source1 (%)",
        "label": "Improved Drinking Water (%)",
        "min": 0,
        "max": 100,
        "goodHigh": True,
    },
    {
        "key": "Population living in households that use an improved sanitation facility2 (%)",
        "label": "Improved Sanitation (%)",
        "min": 0,
        "max": 100,
        "goodHigh": True,
    },
    {
        "key": "Households using clean fuel for cooking3 (%)",
        "label": "Clean Cooking Fuel (%)",
        "min": 0,
        "max": 100,
        "goodHigh": True,
    },
    {
        "key": "Institutional births (in the 5 years before the survey) (%)",
        "label": "Institutional Births (%)",
        "min": 0,
        "max": 100,
        "goodHigh": True,
    },
    {
        "key": "Mothers who had at least 4 antenatal care visits  (for last birth in the 5 years before the survey) (%)",
        "label": "4+ Antenatal Care Visits (%)",
        "min": 0,
        "max": 100,
        "goodHigh": True,
    },
    {
        "key": "Children age 12-23 months fully vaccinated based on information from either vaccination card or mother's recall11 (%)",
        "label": "Child Full Vaccination (%)",
        "min": 0,
        "max": 100,
        "goodHigh": True,
    },
    {
        "key": "Total children age 6-23 months receiving an adequate diet16, 17  (%)",
        "label": "Children Adequate Diet 6-23m (%)",
        "min": 0,
        "max": 100,
        "goodHigh": True,
    },
    {
        "key": "Children age 6-59 months who are anaemic (<11.0 g/dl)22 (%)",
        "label": "Childhood Anaemia (%)",
        "min": 0,
        "max": 100,
        "goodHigh": False,
    },
    {
        "key": "Prevalence of diarrhoea in the 2 weeks preceding the survey (Children under age 5 years) (%) ",
        "label": "Childhood Diarrhoea Prevalence (%)",
        "min": 0,
        "max": 100,
        "goodHigh": False,
    },
    {
        "key": "Women (age 15-49 years) whose Body Mass Index (BMI) is below normal (BMI <18.5 kg/m2)21 (%)",
        "label": "Maternal Low BMI (<18.5) (%)",
        "min": 0,
        "max": 100,
        "goodHigh": False,
    },
    {
        "key": "Women age 20-24 years married before age 18 years (%)",
        "label": "Early Marriage (<18 yrs) (%)",
        "min": 0,
        "max": 100,
        "goodHigh": False,
    },
]


def classify_group_risk(stunting_pct: float, wasting_pct: float, underweight_pct: float) -> str:
    """
    Maps predicted population prevalence percentages to WHO public-health risk severity.
    """
    if wasting_pct >= 15.0 or stunting_pct >= 30.0 or underweight_pct >= 30.0:
        return "High Risk"
    if wasting_pct >= 10.0 or stunting_pct >= 20.0 or underweight_pct >= 20.0:
        return "Moderate Risk"
    return "Low Risk"


def recommended_followup(risk_level: str) -> str:
    if risk_level == "High Risk":
        return "Immediate district nutrition intervention & bi-weekly monitoring"
    if risk_level == "Moderate Risk":
        return "Monthly community nutrition camp & targeted supplementation"
    return "Quarterly routine growth surveillance"


class GroupPredictionAIService:
    def __init__(self) -> None:
        self._models: dict[str, Any] = {}
        self._feature_names: list[str] = []
        self._medians: dict[str, float] = {}
        self._loaded = False
        self._load_error: str | None = None

    def ensure_loaded(self) -> None:
        if self._loaded:
            return
        try:
            for key, filename in MODEL_FILES.items():
                path = SAVED_MODELS_DIR / filename
                if not path.exists():
                    raise FileNotFoundError(f"Missing model file: {path}")
                self._models[key] = joblib.load(path)

            self._feature_names = list(self._models["stunting"].feature_names_in_)

            if DATASET_CSV_PATH.exists():
                df = pd.read_csv(DATASET_CSV_PATH)
                for col in self._feature_names:
                    if col in df.columns:
                        med = pd.to_numeric(df[col], errors="coerce").median()
                        self._medians[col] = float(med) if pd.notna(med) else 0.0
                    else:
                        self._medians[col] = 0.0
            else:
                self._medians = {col: 0.0 for col in self._feature_names}

            self._loaded = True
            self._load_error = None
        except Exception as exc:
            self._loaded = False
            self._load_error = str(exc)

    @property
    def is_configured(self) -> bool:
        self.ensure_loaded()
        return self._loaded and len(self._models) == 3

    def get_status(self) -> dict:
        self.ensure_loaded()
        return {
            "aiConfigured": self.is_configured,
            "modelVersion": "Prediction_AI-NFHS5-v1",
            "modelsLoaded": {
                k: type(m).__name__ for k, m in self._models.items()
            },
            "featureCount": len(self._feature_names),
            "loadError": self._load_error,
            "message": (
                "Prediction_AI models (Stunting, Wasting, Underweight) are loaded and active."
                if self.is_configured
                else f"Prediction_AI failed to load: {self._load_error}"
            ),
        }

    def get_feature_names(self) -> list[str]:
        self.ensure_loaded()
        return list(self._feature_names)

    def get_medians(self) -> dict[str, float]:
        self.ensure_loaded()
        return dict(self._medians)

    def predict(self, indicators: dict[str, Any]) -> dict:
        self.ensure_loaded()
        if not self.is_configured:
            raise RuntimeError(f"Prediction_AI models unavailable: {self._load_error}")

        row = {}
        for col in self._feature_names:
            val = indicators.get(col)
            if val is None or val == "":
                row[col] = self._medians.get(col, 0.0)
            else:
                try:
                    row[col] = float(val)
                except (TypeError, ValueError):
                    row[col] = self._medians.get(col, 0.0)

        input_df = pd.DataFrame([row], columns=self._feature_names)

        stunting_pct = round(float(self._models["stunting"].predict(input_df)[0]), 2)
        wasting_pct = round(float(self._models["wasting"].predict(input_df)[0]), 2)
        underweight_pct = round(float(self._models["underweight"].predict(input_df)[0]), 2)

        risk_level = classify_group_risk(stunting_pct, wasting_pct, underweight_pct)

        # Build human-readable contributing factors from key indicators
        factors = []
        for meta in KEY_INDICATOR_META:
            col = meta["key"]
            val = row.get(col)
            med = self._medians.get(col, 0.0)
            if val is None:
                continue
            if meta["goodHigh"] and val < med - 5:
                factors.append(f"Low {meta['label']} ({val:.1f}% vs {med:.1f}% median)")
            elif not meta["goodHigh"] and val > med + 5:
                factors.append(f"Elevated {meta['label']} ({val:.1f}% vs {med:.1f}% median)")

        if not factors:
            factors = [
                f"Predicted Stunting: {stunting_pct}%",
                f"Predicted Wasting: {wasting_pct}%",
                f"Predicted Underweight: {underweight_pct}%",
            ]

        explanation = (
            f"District/group prevalence forecast: Stunting {stunting_pct}%, "
            f"Wasting {wasting_pct}%, Underweight {underweight_pct}%. "
            f"Classified as {risk_level} under WHO population thresholds."
        )

        return {
            "stuntingPct": stunting_pct,
            "wastingPct": wasting_pct,
            "underweightPct": underweight_pct,
            "riskStatus": risk_level,
            "contributingFactors": factors[:5],
            "explanation": explanation,
            "recommendedFollowup": recommended_followup(risk_level),
            "modelVersion": "Prediction_AI-NFHS5-v1",
            "resolvedIndicators": row,
        }


ai_service = GroupPredictionAIService()
