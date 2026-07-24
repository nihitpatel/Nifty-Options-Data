"""
NiftyAPI FastAPI Application Entrypoint.
"""

import os
import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
from backend.config import settings
from backend.api.health import router as health_router
from backend.api.market import router as market_router
from backend.api.option_chain import router as option_chain_router
from backend.api.expiry import router as expiry_router

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s"
)
logger = logging.getLogger("NiftyAPI")

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=settings.APP_DESCRIPTION,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Enable CORS for all origins (Mobile PWA, web frontends, Termux)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(health_router)
app.include_router(market_router)
app.include_router(option_chain_router)
app.include_router(expiry_router)


@app.get("/", summary="App Information & Root Navigation")
async def root_endpoint(request: Request):
    """
    Returns application information if JSON requested, otherwise serves the mobile PWA UI.
    """
    accept = request.headers.get("accept", "")
    if "application/json" in accept and "text/html" not in accept:
        return {
            "app": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "status": "online",
            "docs": "/docs",
            "endpoints": {
                "health": "/health",
                "atm": "/market/atm",
                "option_chain": "/market/option-chain",
                "pcr": "/market/pcr",
                "max_pain": "/market/max-pain",
                "expiry": "/market/expiry"
            }
        }

    # Serve index.html if frontend directory exists
    frontend_index = os.path.join(os.path.dirname(__file__), "..", "frontend", "index.html")
    if os.path.exists(frontend_index):
        with open(frontend_index, "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read())

    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "message": "NiftyAPI Backend Running. Access /docs for Swagger UI."
    }

# Mount static frontend directory if available
frontend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))
if os.path.exists(frontend_dir):
    app.mount("/static", StaticFiles(directory=frontend_dir), name="static")

if __name__ == "__main__":
    import uvicorn
    logger.info(f"Starting {settings.APP_NAME} on http://0.0.0.0:8000 ...")
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
