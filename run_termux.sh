#!/usr/bin/env bash

# Dedicated Termux Android One-Click Launcher for NiftyAPI
set -e

echo "=================================================="
echo "  NiftyAPI Android Termux Installer & Launcher"
echo "=================================================="

# Install Termux packages if missing
echo "Checking and installing Python in Termux..."
pkg update -y || true
pkg install python python-pip clang -y || true

# Install requirements directly
echo "Installing NiftyAPI Python dependencies..."
pip install -r requirements.txt

echo "=================================================="
echo "  NiftyAPI Server Running!"
echo "  Open your phone browser and go to:"
echo "  👉 http://localhost:8000"
echo "=================================================="

uvicorn backend.main:app --host 0.0.0.0 --port 8000
