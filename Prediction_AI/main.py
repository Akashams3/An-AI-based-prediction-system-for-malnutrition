
from pathlib import Path
import joblib

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "saved_models"

model_names = [
    "stunting_model.pkl",
    "wasting_model.pkl",
    "underweight_model.pkl"
]

models = {}

for name in model_names:
    path = MODEL_DIR / name
    models[name] = joblib.load(path)

print("THREE MALNUTRITION MODELS LOADED")

for name, model in models.items():
    print("\nModel:", name)
    print("Model type:", type(model).__name__)

    if hasattr(model, "n_features_in_"):
        print("Expected input features:", model.n_features_in_)

    if hasattr(model, "feature_names_in_"):
        print("Feature names:")
        print(list(model.feature_names_in_))

# Load saved feature sets
feature_path = MODEL_DIR / "feature_sets.pkl"
feature_sets = joblib.load(feature_path)

print("\nFEATURE SET INFORMATION")
print(type(feature_sets))

if isinstance(feature_sets, dict):
    for name, features in feature_sets.items():
        print("\n", name)
        print("Number of features:", len(features))
        print("First 10 features:", list(features)[:10])
