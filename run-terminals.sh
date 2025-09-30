#!/bin/bash

# Simple AI Stylist Development Runner
# Runs services in background since no GUI terminals are available

echo "[INFO] Starting AI Stylist services in background mode..."

# Start Spring Boot
echo "[INFO] Starting Spring Boot..."
cd aistylist
nohup mvn spring-boot:run > spring-boot.log 2>&1 &
SPRING_PID=$!
echo $SPRING_PID > ../spring-boot.pid
cd ..
echo "[SUCCESS] Spring Boot started with PID: $SPRING_PID"

sleep 2

# Start FastAPI
echo "[INFO] Starting FastAPI..."
cd aistylist_python
nohup pipenv run uvicorn app:app --host 0.0.0.0 --port 8000 --reload > fastapi.log 2>&1 &
FASTAPI_PID=$!
echo $FASTAPI_PID > ../fastapi.pid
cd ..
echo "[SUCCESS] FastAPI started with PID: $FASTAPI_PID"

sleep 2

# Start Angular
echo "[INFO] Starting Angular..."
cd frontend/ai_stylist
nohup npm start > angular.log 2>&1 &
ANGULAR_PID=$!
echo $ANGULAR_PID > ../../angular.pid
cd ../..
echo "[SUCCESS] Angular started with PID: $ANGULAR_PID"

echo "[SUCCESS] All services started!"
echo "[INFO] Use './run.sh status' to check running processes"
echo "[INFO] Use './run.sh logs [service]' to view logs"