@echo off
TITLE Starting NiftyAPI Trading Application
echo ==================================================
echo   Starting NiftyAPI Trading Server & PWA Frontend
echo ==================================================

python -m venv .venv
call .venv\Scripts\activate.bat

echo Installing dependencies...
pip install -r requirements.txt

echo.
echo Starting FastAPI with Uvicorn on http://localhost:8000 ...
echo.

uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
pause
