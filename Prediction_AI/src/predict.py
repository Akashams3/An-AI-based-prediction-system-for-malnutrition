
# Population-Level Child Malnutrition Prediction
# This program loads trained models and predicts district-level
# prevalence of stunting, wasting, and underweight.

import os
import joblib
import pandas as pd

# Locate the saved model folder
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(BASE_DIR, "saved_models")

# Load trained models
stunting_model = joblib.load(
    os.path.join(MODEL_DIR, "stunting_model.pkl")
)

wasting_model = joblib.load(
    os.path.join(MODEL_DIR, "wasting_model.pkl")
)

underweight_model = joblib.load(
    os.path.join(MODEL_DIR, "underweight_model.pkl")
)

# Load feature lists
feature_sets = joblib.load(
    os.path.join(MODEL_DIR, "feature_sets.pkl")
)

print("All models loaded successfully!")
# Display the feature information for each model
print("\nFeature lists loaded:")

for indicator, features in feature_sets.items():
    print(f"\n{indicator}")
    print("Number of features:", len(features))
    print("First 5 features:", features[:5])
    
# Function to predict malnutrition percentages
def predict_malnutrition(input_data):

    # Convert input data into a DataFrame
    input_df = pd.DataFrame([input_data])

    # Store prediction results
    results = {}

    # Predict using each trained model
    models = {
        "Stunting": stunting_model,
        "Wasting": wasting_model,
        "Underweight": underweight_model
    }

    for indicator, trained_model in models.items():

        # Arrange input features in the correct order
        features = feature_sets[indicator]
        input_features = input_df[features]

        # Generate prediction
        prediction = trained_model.predict(input_features)

        results[indicator] = round(float(prediction[0]), 2)

    return results
# Load the original dataset
DATA_PATH = os.path.join(BASE_DIR, "dataset", "datafile.csv")

df = pd.read_csv(DATA_PATH)

# Select the first district record
sample_input = df.iloc[0].copy()

# Keep only the features required by the models
sample_input = sample_input[feature_sets["Stunting"]]

# Convert values to numeric
sample_input = pd.to_numeric(sample_input, errors="coerce")

# Fill missing values using the median values from the dataset
sample_input = sample_input.fillna(
    pd.to_numeric(df[feature_sets["Stunting"]].iloc[0:563].stack(),
                  errors="coerce").median()
)

print("Test input prepared!")
print("Number of input features:", len(sample_input))
print(sample_input.head())
# Generate predictions for all three indicators
predictions = predict_malnutrition(sample_input.to_dict())

# Display prediction results
print("\n===== MALNUTRITION PREDICTION RESULTS =====")

for indicator, value in predictions.items():
    print(f"Predicted {indicator}: {value}%")
# Check whether the three models are different
print("\n===== MODEL CHECK =====")

print("Stunting model:", type(stunting_model).__name__)
print("Wasting model:", type(wasting_model).__name__)
print("Underweight model:", type(underweight_model).__name__)

print("\n===== RAW PREDICTIONS =====")

for name, trained_model in {
    "Stunting": stunting_model,
    "Wasting": wasting_model,
    "Underweight": underweight_model
}.items():

    features = feature_sets[name]
    test_input = pd.DataFrame([sample_input])[features]

    raw_prediction = trained_model.predict(test_input)

    print(name, ":", raw_prediction)
# Compare predictions for five different districts
print("\n===== PREDICTION COMPARISON =====")

for indicator, trained_model in {
    "Stunting": stunting_model,
    "Wasting": wasting_model,
    "Underweight": underweight_model
}.items():

    features = feature_sets[indicator]

    test_data = df[features].iloc[:5].copy()

    # Convert values to numeric and fill missing values
    test_data = test_data.apply(pd.to_numeric, errors="coerce")
    test_data = test_data.fillna(sample_input.median())

    predictions = trained_model.predict(test_data)

    print(f"\n{indicator}:")
    print(predictions)