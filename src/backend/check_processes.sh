#!/bin/bash

echo "=== Checking for running Python processes on port 5001 ==="
lsof -i :5001 2>/dev/null || echo "No process found on port 5001"

echo ""
echo "=== All Python processes ==="
ps aux | grep python | grep -v grep || echo "No Python processes found"

echo ""
echo "=== To kill all Python processes ==="
echo "Run: pkill -f python"
echo "Or: killall python"
