#!/usr/bin/env bash

# NiftyAPI Startup Script for Linux / Termux / Local Environment
set -e

echo "=================================================="
echo "  Starting NiftyAPI Trading Server & PWA Frontend"
echo "=================================================="

# Check Python version
if ! command -v python3 &> /dev/null; then
    echo "Error: Python 3 is not installed. Please install Python 3.10+."
    exit 1
fi

PYTHON_VER=$(python3 -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')
echo "Detected Python Version: $PYTHON_VER"

# Virtual Environment Setup
VENV_DIR=".venv"
if [ ! -d "$VENV_DIR" ]; then
    echo "Creating Python virtual environment in $VENV_DIR..."
    python3 -m venv "$VENV_DIR"
fi

echo "Activating virtual environment..."
source "$VENV_DIR/bin/activate"

echo "Upgrading pip & installing dependencies from requirements.txt..."
pip install --upgrade pip --quiet
pip install -r requirements.txt --quiet

echo "--------------------------------------------------"
echo "Starting FastAPI server with Uvicorn on port 8000..."
echo "Access PWA App in Browser: http://localhost:8000"
echo "Access API Documentation:   http://localhost:8000/docs"
echo "--------------------------------------------------"

uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
