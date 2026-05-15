from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import mock_routes
import os

app = FastAPI(title="Offline Route Optimization API", version="2.0.0")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(mock_routes.router, prefix="/api", tags=["routes"])

@app.get("/")
async def root():
    return {
        "message": "Offline Route Optimization System",
        "status": "running",
        "mode": "offline - no external APIs"
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "mode": "offline",
        "cities_loaded": True
    }

if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*60)
    print("🚀 Starting Offline Route Optimization Server")
    print("="*60)
    print("📍 Mode: OFFLINE (No external APIs)")
    print(f"🌐 Server running on: http://localhost:8000")
    print(f"📖 API Documentation: http://localhost:8000/docs")
    print("="*60 + "\n")
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)