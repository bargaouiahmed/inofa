#!/bin/bash

# AI Stylist Development Runner
# This script helps run all services for the AI Stylist application

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if a port is in use
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null ; then
        return 0
    else
        return 1
    fi
}

# Function to wait for service to be ready
wait_for_service() {
    local url=$1
    local service_name=$2
    local max_attempts=30
    local attempt=1

    print_info "Waiting for $service_name to be ready..."

    while [ $attempt -le $max_attempts ]; do
        if curl -s "$url" > /dev/null 2>&1; then
            print_success "$service_name is ready!"
            return 0
        fi

        echo -n "."
        sleep 2
        ((attempt++))
    done

    print_error "$service_name failed to start within $(($max_attempts * 2)) seconds"
    return 1
}

# Function to start Spring Boot
start_spring_boot() {
    print_info "Starting Spring Boot API..."

    if check_port 8080; then
        print_warning "Port 8080 is already in use. Spring Boot might already be running."
        return 0
    fi

    cd aistylist
    nohup mvn spring-boot:run > spring-boot.log 2>&1 &
    SPRING_PID=$!
    echo $SPRING_PID > ../spring-boot.pid
    cd ..

    print_success "Spring Boot started with PID: $SPRING_PID"
    wait_for_service "http://localhost:8080/actuator/health" "Spring Boot API"
}

# Function to start FastAPI
start_fastapi() {
    print_info "Starting FastAPI..."

    if check_port 8000; then
        print_warning "Port 8000 is already in use. FastAPI might already be running."
        return 0
    fi

    cd aistylist_python

    # Check if pipenv is available
    if command -v pipenv &> /dev/null; then
        print_info "Using pipenv to start FastAPI..."
        nohup pipenv run uvicorn app:app --host 0.0.0.0 --port 8000 --reload > fastapi.log 2>&1 &
    else
        print_warning "pipenv not found, trying with python directly..."
        nohup python -m uvicorn app:app --host 0.0.0.0 --port 8000 --reload > fastapi.log 2>&1 &
    fi

    FASTAPI_PID=$!
    echo $FASTAPI_PID > ../fastapi.pid
    cd ..

    print_success "FastAPI started with PID: $FASTAPI_PID"
    wait_for_service "http://localhost:8000/docs" "FastAPI"
}

# Function to start Angular
start_angular() {
    print_info "Starting Angular Frontend..."

    if check_port 4200; then
        print_warning "Port 4200 is already in use. Angular might already be running."
        return 0
    fi

    cd frontend/ai_stylist

    # Check if npm is available
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install Node.js and npm first."
        return 1
    fi

    # Install dependencies if node_modules doesn't exist
    if [ ! -d "node_modules" ]; then
        print_info "Installing npm dependencies..."
        npm install
    fi

    nohup npm start > angular.log 2>&1 &
    ANGULAR_PID=$!
    echo $ANGULAR_PID > ../../angular.pid
    cd ../..

    print_success "Angular started with PID: $ANGULAR_PID"
    wait_for_service "http://localhost:4200" "Angular Frontend"
}

# Function to stop all services
stop_all() {
    print_info "Stopping all services..."

    # Stop Spring Boot
    if [ -f "spring-boot.pid" ]; then
        SPRING_PID=$(cat spring-boot.pid)
        if kill -0 $SPRING_PID 2>/dev/null; then
            print_info "Stopping Spring Boot (PID: $SPRING_PID)..."
            kill $SPRING_PID
            rm spring-boot.pid
        fi
    fi

    # Stop FastAPI
    if [ -f "fastapi.pid" ]; then
        FASTAPI_PID=$(cat fastapi.pid)
        if kill -0 $FASTAPI_PID 2>/dev/null; then
            print_info "Stopping FastAPI (PID: $FASTAPI_PID)..."
            kill $FASTAPI_PID
            rm fastapi.pid
        fi
    fi

    # Stop Angular
    if [ -f "angular.pid" ]; then
        ANGULAR_PID=$(cat angular.pid)
        if kill -0 $ANGULAR_PID 2>/dev/null; then
            print_info "Stopping Angular (PID: $ANGULAR_PID)..."
            kill $ANGULAR_PID
            rm angular.pid
        fi
    fi

    print_success "All services stopped."
}

# Function to show status
show_status() {
    echo "Service Status:"
    echo "==============="

    # Check Spring Boot
    if [ -f "spring-boot.pid" ]; then
        SPRING_PID=$(cat spring-boot.pid)
        if kill -0 $SPRING_PID 2>/dev/null; then
            echo -e "Spring Boot: ${GREEN}Running${NC} (PID: $SPRING_PID)"
        else
            echo -e "Spring Boot: ${RED}Stopped${NC} (PID file exists but process not found)"
        fi
    else
        echo -e "Spring Boot: ${RED}Not running${NC}"
    fi

    # Check FastAPI
    if [ -f "fastapi.pid" ]; then
        FASTAPI_PID=$(cat fastapi.pid)
        if kill -0 $FASTAPI_PID 2>/dev/null; then
            echo -e "FastAPI: ${GREEN}Running${NC} (PID: $FASTAPI_PID)"
        else
            echo -e "FastAPI: ${RED}Stopped${NC} (PID file exists but process not found)"
        fi
    else
        echo -e "FastAPI: ${RED}Not running${NC}"
    fi

    # Check Angular
    if [ -f "angular.pid" ]; then
        ANGULAR_PID=$(cat angular.pid)
        if kill -0 $ANGULAR_PID 2>/dev/null; then
            echo -e "Angular: ${GREEN}Running${NC} (PID: $ANGULAR_PID)"
        else
            echo -e "Angular: ${RED}Stopped${NC} (PID file exists but process not found)"
        fi
    else
        echo -e "Angular: ${RED}Not running${NC}"
    fi
}

# Function to show logs
show_logs() {
    local service=$1

    case $service in
        spring|sboot)
            if [ -f "aistylist/spring-boot.log" ]; then
                tail -f aistylist/spring-boot.log
            else
                print_error "Spring Boot log file not found. Service might not be running."
            fi
            ;;
        fastapi|api)
            if [ -f "aistylist_python/fastapi.log" ]; then
                tail -f aistylist_python/fastapi.log
            else
                print_error "FastAPI log file not found. Service might not be running."
            fi
            ;;
        angular|frontend)
            if [ -f "frontend/ai_stylist/angular.log" ]; then
                tail -f frontend/ai_stylist/angular.log
            else
                print_error "Angular log file not found. Service might not be running."
            fi
            ;;
        *)
            print_error "Usage: $0 logs [spring|fastapi|angular]"
            ;;
    esac
}

# Function to show help
show_help() {
    echo "AI Stylist Development Runner"
    echo ""
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  start          Start all services"
    echo "  stop           Stop all services"
    echo "  restart        Restart all services"
    echo "  status         Show status of all services"
    echo "  logs [service] Show logs for a service (spring, fastapi, angular)"
    echo "  spring         Start only Spring Boot"
    echo "  fastapi        Start only FastAPI"
    echo "  angular        Start only Angular"
    echo "  help           Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 start       # Start all services"
    echo "  $0 logs spring # Show Spring Boot logs"
    echo "  $0 status      # Check service status"
}

# Main script logic
case "${1:-start}" in
    start)
        print_info "Starting all AI Stylist services..."
        start_spring_boot
        start_fastapi
        start_angular
        print_success "All services started!"
        echo ""
        echo "Access your application at:"
        echo "  Frontend: http://localhost:4200"
        echo "  Spring API: http://localhost:8080"
        echo "  FastAPI: http://localhost:8000/docs"
        ;;
    stop)
        stop_all
        ;;
    restart)
        print_info "Restarting all services..."
        stop_all
        sleep 2
        start_spring_boot
        start_fastapi
        start_angular
        print_success "All services restarted!"
        ;;
    status)
        show_status
        ;;
    logs)
        show_logs "$2"
        ;;
    spring)
        start_spring_boot
        ;;
    fastapi)
        start_fastapi
        ;;
    angular)
        start_angular
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        print_error "Unknown command: $1"
        echo ""
        show_help
        exit 1
        ;;
esac