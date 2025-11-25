import os
from dotenv import load_dotenv
import joblib

load_dotenv()
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional
import pandas as pd
from fastapi.middleware.cors import CORSMiddleware
from model_utils import extract_url_features, check_google_safebrowsing

MODEL_PATH = "Model.joblib"
app = FastAPI(title="Phishing URL Classifier API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global model
model = None

@app.on_event("startup")
def load_model():
    global model
    if not os.path.exists(MODEL_PATH):
        raise RuntimeError(f"Model file not found at {MODEL_PATH}")
    model = joblib.load(MODEL_PATH)
    print("Model loaded from", MODEL_PATH)

# Request schema
class URLRequest(BaseModel):
    url: str
    safebrowse_key: Optional[str] = None

@app.post("/predict")
def predict(req: URLRequest):
    if model is None:
        raise HTTPException(status_code=500, detail="Model not loaded")

    url = req.url.strip()
    if not url:
        raise HTTPException(status_code=400, detail="URL is empty")

    try:
        # Extract URL features
        X = extract_url_features(url)

        # Ensure all model features exist
        if hasattr(model, "feature_names_in_"):
            for col in model.feature_names_in_:
                if col not in X.columns:
                    X[col] = 0
            X = X[model.feature_names_in_]

        # Check Google Safe Browsing and use as a feature
        sb_result = None
        api_key = req.safebrowse_key or os.getenv("GOOGLE_SAFEBROWSING_KEY")
        
        if api_key:
            sb_result = check_google_safebrowsing(url, api_key)
            X["SafeBrowsingThreat"] = int(sb_result.get("threat", 0))
        else:
            X["SafeBrowsingThreat"] = 0

        # ML model prediction
        try:
            proba = model.predict_proba(X)[:, 1]
            score = float(proba[0])
        except AttributeError:
            try:
                score = float(model.decision_function(X)[0])
            except Exception:
                score = float(int(model.predict(X)[0]))

        label = "phishing" if score >= 0.5 else "legitimate"

        return {
            "url": url,
            "probability_phishing": score,
            "label": label,
            "features_used": X.to_dict(orient="records")[0],
            "safebrowsing": sb_result
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Serve static files (Frontend)
from fastapi.staticfiles import StaticFiles
import os

# Ensure the website directory exists before mounting
website_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "website")
if os.path.exists(website_path):
    app.mount("/", StaticFiles(directory=website_path, html=True), name="static")
else:
    print(f"Warning: Website directory not found at {website_path}")
