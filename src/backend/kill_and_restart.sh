#!/bin/bash

echo "🔴 Killing all Python processes..."
pkill -f "python.*app.py" 2>/dev/null
pkill -f "flask" 2>/dev/null
sleep 2

echo ""
echo "🔍 Checking if port 5001 is free..."
if lsof -i :5001 2>/dev/null; then
    echo "⚠️  Port 5001 still occupied! Force killing..."
    lsof -ti:5001 | xargs kill -9 2>/dev/null
    sleep 1
fi

echo ""
echo "✅ Port 5001 is now free"
echo ""
echo "🚀 Starting Flask backend..."
echo ""

cd "$(dirname "$0")"
python app.py
