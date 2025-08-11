# Jenkins Deployment Dashboard - React + TypeScript

A modern React-based dashboard built with TypeScript for managing and monitoring Jenkins deployments with support for multibranch pipelines.

## 🚀 Quick Start

### Option 1: Automated Startup (Recommended)
```bash
# Make sure you're in the project directory
cd "/Users/chaitanya/Downloads/UI-TEST 4"

# Run the startup script
./start.sh
```

### Option 2: Manual Startup
```bash
# Terminal 1: Start Flask backend
pip3 install -r requirements.txt
python3 app.py

# Terminal 2: Start React frontend
npm install
npm start
```

## ✅ What's Fixed

- **Missing Dependencies**: Added required TypeScript types and Python packages
- **Backend Errors**: Improved error handling and Jenkins connection management
- **CORS Issues**: Added Flask-CORS for proper frontend-backend communication
- **Configuration**: Centralized configuration management with fallbacks
- **Health Checks**: Added backend health monitoring and status indicators
- **Error Recovery**: Better error messages and retry functionality

## 🔧 Prerequisites

- **Python 3.8+** with pip
- **Node.js 14+** with npm
- **Jenkins server** accessible at the configured URL
- **Valid Jenkins credentials** (username and API token)

## 📁 Project Structure

```
├── app.py                 # Flask backend with improved error handling
├── config.py              # Configuration management
├── requirements.txt       # Python dependencies
├── start.sh              # Automated startup script
├── package.json          # Node.js dependencies (fixed)
├── src/
│   ├── components/
│   │   ├── JenkinsDashboard.tsx    # Enhanced with health checks
│   │   └── JenkinsDashboard.css
│   ├── hooks/
│   │   └── useJenkins.ts
│   ├── types/
│   │   └── index.ts
│   └── utils/
│       └── statusUtils.ts
└── README.md
```

## 🐍 Backend Features

- **Health Check Endpoint**: `/health` for monitoring backend status
- **Improved Error Handling**: Better error messages and logging
- **Connection Management**: Graceful handling of Jenkins connection issues
- **CORS Support**: Proper cross-origin request handling
- **Configuration Management**: Environment-based configuration with defaults

## ⚛️ Frontend Features

- **Backend Health Monitoring**: Real-time backend status indicator
- **Enhanced Error Handling**: Better error messages and recovery options
- **Retry Functionality**: Easy retry when operations fail
- **Status Indicators**: Visual feedback for backend connectivity
- **Responsive Design**: Bootstrap 5 with mobile-friendly layout

## 🔐 Configuration

The application uses a `config.py` file for configuration. You can override settings using environment variables:

```bash
# Optional: Create a .env file for custom configuration
JENKINS_URL=http://your-jenkins-server:8080/
JENKINS_USER=your-username
JENKINS_TOKEN=your-api-token
FLASK_PORT=5000
```

## 🚨 Troubleshooting

### Common Issues

1. **"Backend Disconnected" Error**
   - Make sure Flask backend is running on port 5000
   - Check if Jenkins server is accessible
   - Verify Jenkins credentials in config.py

2. **"Module not found" Errors**
   - Run `pip3 install -r requirements.txt` for Python dependencies
   - Run `npm install` for Node.js dependencies

3. **Jenkins Connection Issues**
   - Verify Jenkins server URL and credentials
   - Check network connectivity to Jenkins server
   - Ensure Jenkins API tokens are valid

4. **Port Conflicts**
   - Backend runs on port 5000
   - Frontend runs on port 3000
   - Use `lsof -i :5000` or `lsof -i :3000` to check port usage

### Health Check

Visit `http://localhost:5000/health` to check backend status:
- **Healthy**: Backend is running and Jenkins is accessible
- **Unhealthy**: Backend is running but Jenkins is not accessible
- **Error**: Backend failed to start or has critical errors

## 🧪 Testing

1. **Backend Test**: `curl http://localhost:5000/health`
2. **Frontend Test**: Open `http://localhost:3000` in browser
3. **API Test**: `curl http://localhost:5000/jobs`

## 📊 Monitoring

- **Real-time Status**: Job status updates every 5 seconds
- **Connection Health**: Visual indicators for backend connectivity
- **Error Logging**: Comprehensive error logging for debugging
- **Performance**: Optimized API calls with proper timeouts

## 🔄 Development

```bash
# Install development dependencies
npm install
pip3 install -r requirements.txt

# Start development servers
npm start          # React frontend (port 3000)
python3 app.py     # Flask backend (port 5000)
```

## 🚀 Production

```bash
# Build React app
npm run build

# Start Flask backend
python3 app.py
```

## 📝 License

This project is open source and available under the MIT License. 