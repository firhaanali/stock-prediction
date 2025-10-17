# 🔄 Backend Restart Guide - CORS Fix

## ⚠️ MASALAH SAAT INI

CORS error karena backend masih menggunakan kode lama atau ada multiple instances yang conflict:
```
Access-Control-Allow-Origin: https://58bd399b-c801-48bd-8ce9-4f1ac7357fbd-figmaiframepreview.figma.site
```

## ✅ SOLUSI LENGKAP

### Option 1: Automatic Script (RECOMMENDED)

#### **Linux/Mac:**
```bash
cd backend
chmod +x kill_and_restart.sh
./kill_and_restart.sh
```

#### **Windows:**
```cmd
cd backend
kill_and_restart.bat
```

---

### Option 2: Manual Steps

#### **1. Kill ALL Python Processes**

**Linux/Mac:**
```bash
# Kill all Python processes
pkill -f python

# Or more aggressive:
killall python

# Check if port 5001 is free:
lsof -i :5001
# Should return nothing

# If port still occupied, force kill:
lsof -ti:5001 | xargs kill -9
```

**Windows:**
```cmd
# Kill all Python processes
taskkill /F /IM python.exe /T
taskkill /F /IM pythonw.exe /T

# Check port 5001:
netstat -ano | findstr :5001
# Should return nothing

# If port occupied, kill by PID:
netstat -ano | findstr :5001
# Note the PID (last column), then:
taskkill /F /PID <PID_NUMBER>
```

#### **2. Wait 2 Seconds**
```bash
# Give OS time to release the port
sleep 2
```

#### **3. Start Fresh Backend**
```bash
cd backend
python app.py
```

#### **4. Verify Backend is Running**
You should see:
```
 * Running on http://0.0.0.0:5001
```

#### **5. Hard Refresh Browser**
- **Chrome/Edge:** `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)
- **Firefox:** `Ctrl + F5` (Windows) or `Cmd + Shift + R` (Mac)

Or clear browser cache:
- `Ctrl + Shift + Delete` (Windows)
- `Cmd + Shift + Delete` (Mac)

---

## 🔍 DEBUGGING

### Check if Multiple Instances are Running:

**Linux/Mac:**
```bash
ps aux | grep python
```

**Windows:**
```cmd
tasklist | findstr python
```

Should only show **ONE** `python app.py` process!

### Check Port 5001:

**Linux/Mac:**
```bash
lsof -i :5001
```

**Windows:**
```cmd
netstat -ano | findstr :5001
```

Should only show **ONE** process!

### Test CORS Directly:

```bash
curl -H "Origin: http://localhost:3000" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: Content-Type" \
     -X OPTIONS \
     -v \
     http://localhost:5001/api/market/overview
```

Should return:
```
< Access-Control-Allow-Origin: *
```

---

## 🎯 EXPECTED BEHAVIOR AFTER FIX

1. ✅ No CORS errors in browser console
2. ✅ All API calls return data successfully
3. ✅ StockStats component shows real market data
4. ✅ Predictions work without 500 errors
5. ✅ Console is clean (no red errors)

---

## 🚨 IF STILL NOT WORKING

1. **Check Flask-CORS version:**
   ```bash
   pip show flask-cors
   # Should be >= 4.0.0
   ```

2. **Reinstall Flask-CORS:**
   ```bash
   pip uninstall flask-cors
   pip install flask-cors
   ```

3. **Check Python version:**
   ```bash
   python --version
   # Should be >= 3.8
   ```

4. **Check if backend is actually updated:**
   - Open `backend/app.py`
   - Line ~18 should show:
     ```python
     CORS(app, resources={
         r"/*": {
             "origins": "*",
             ...
         }
     })
     ```

5. **Clear ALL caches:**
   - Browser cache (Ctrl+Shift+Delete)
   - Backend cache (restart backend)
   - DNS cache:
     ```bash
     # Windows:
     ipconfig /flushdns
     
     # Mac:
     sudo killall -HUP mDNSResponder
     
     # Linux:
     sudo systemd-resolve --flush-caches
     ```

---

## 📝 NOTES

- CORS configuration is now set to `"origins": "*"` for development
- This allows ALL origins (localhost:3000, localhost:5173, etc.)
- For production, you should restrict this to specific domains
- The `@app.after_request` handler ensures CORS headers are always present

---

## ✅ SUCCESS INDICATORS

After restart, browser console should show:
```
✅ No CORS errors
✅ API calls succeed (200 OK)
✅ Market data loads
✅ Predictions work
```

If you see ANY CORS errors, backend is NOT using the new code!
