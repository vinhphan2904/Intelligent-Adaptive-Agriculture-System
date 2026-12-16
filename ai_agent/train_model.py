
import pandas as pd
import joblib

from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error

FEATURES = [
    "growth_week",
    "temperature_avg",
    "air_humidity_avg",
    "soil_moisture_avg",
    "light_lux_avg",
    "plant_height",
    "leaf_count",
    "height_growth",
    "leaves_growth"
]

TARGETS = [
    "next_temp_min",
    "next_temp_max",
    "next_air_humidity_min",
    "next_air_humidity_max",
    "next_soil_moisture_min",
    "next_soil_moisture_max",
    "next_light_lux_min",
    "next_light_lux_max",
    "next_week_light_lux_hours"
]

# Load dataset
df = pd.read_csv("dataset/lettuce_dataset.csv")

X = df[FEATURES]
y = df[TARGETS]

# Split dataset
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42
)

# Build pipeline
model = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),

    ("regressor", RandomForestRegressor(
        n_estimators=200,
        max_depth=8,
        min_samples_split=4,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1
    ))
])

# Train
model.fit(X_train, y_train)

# Predict
prediction = model.predict(X_test)

# Evaluate
print("\n===== MODEL EVALUATION =====")

for i, target in enumerate(TARGETS):
    mae = mean_absolute_error(
        y_test.iloc[:, i],
        prediction[:, i]
    )

    print(f"{target}: MAE = {mae:.2f}")

# Save model
joblib.dump(
    {
        "model": model,
        "features": FEATURES,
        "targets": TARGETS
    },
    "model/lettuce_model.pkl"
)

print("\nModel saved successfully!")
