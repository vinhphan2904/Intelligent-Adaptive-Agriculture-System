from fastapi import FastAPI
from dotenv import load_dotenv
import os
import uvicorn
from pydantic import BaseModel
from services import modules

load_dotenv()
app = FastAPI(
    title= "Intelligent Adaptive Agriculture System",
    version= "1.0.0"
)

@app.get("/")
def home():
    return {
        "message" : "AI server is running"
    }


@app.get("/health")
def health_check():
    return {
        "status" : "ok"
    }

@app.post("/predict", response_model= modules.PredictionOutput)
def predict_api(data : modules.PredictionInput):
    return modules.predict()

if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host = os.getenv("HOST"),
        port= int(os.getenv("PORT")),
        reload = os.getenv("RELOAD","true").lower() == 'true'
    )