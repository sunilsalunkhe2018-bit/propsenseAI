#!/bin/bash
# AWS Fargate Deployment Script for PropertySense & Form A Dubai
# Usage: ./deploy.sh [propertysense|forma-dubai|all] [build|push|deploy|all]

set -e

# Configuration - UPDATE THESE VALUES
AWS_REGION="${AWS_REGION:-us-east-1}"
AWS_ACCOUNT_ID="${AWS_ACCOUNT_ID:-YOUR_ACCOUNT_ID}"
ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

# PropertySense Configuration
PS_BACKEND_REPO="propertysense-backend"
PS_FRONTEND_REPO="propertysense-frontend"
PS_CLUSTER="propertysense-cluster"
PS_BACKEND_SERVICE="propertysense-backend-service"
PS_FRONTEND_SERVICE="propertysense-frontend-service"

# Form A Dubai Configuration
FA_BACKEND_REPO="forma-dubai-backend"
FA_FRONTEND_REPO="forma-dubai-frontend"
FA_CLUSTER="forma-dubai-cluster"
FA_BACKEND_SERVICE="forma-dubai-backend-service"
FA_FRONTEND_SERVICE="forma-dubai-frontend-service"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Login to ECR
ecr_login() {
    log_info "Logging into ECR..."
    aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_REGISTRY
}

# Build PropertySense images
build_propertysense() {
    log_info "Building PropertySense Backend..."
    docker build -t ${PS_BACKEND_REPO}:latest ./backend
    
    log_info "Building PropertySense Frontend..."
    docker build \
        --build-arg REACT_APP_BACKEND_URL=${PROPERTYSENSE_API_URL:-https://api.your-domain.com} \
        -t ${PS_FRONTEND_REPO}:latest ./frontend
}

# Build Form A Dubai images
build_forma_dubai() {
    log_info "Building Form A Dubai Backend..."
    docker build -t ${FA_BACKEND_REPO}:latest ./forma-dubai/backend
    
    log_info "Building Form A Dubai Frontend..."
    docker build \
        --build-arg REACT_APP_API_URL=${FORMA_API_URL:-https://forma-api.your-domain.com} \
        -t ${FA_FRONTEND_REPO}:latest ./forma-dubai/frontend
}

# Push PropertySense images
push_propertysense() {
    log_info "Tagging and pushing PropertySense images..."
    
    docker tag ${PS_BACKEND_REPO}:latest ${ECR_REGISTRY}/${PS_BACKEND_REPO}:latest
    docker push ${ECR_REGISTRY}/${PS_BACKEND_REPO}:latest
    
    docker tag ${PS_FRONTEND_REPO}:latest ${ECR_REGISTRY}/${PS_FRONTEND_REPO}:latest
    docker push ${ECR_REGISTRY}/${PS_FRONTEND_REPO}:latest
}

# Push Form A Dubai images
push_forma_dubai() {
    log_info "Tagging and pushing Form A Dubai images..."
    
    docker tag ${FA_BACKEND_REPO}:latest ${ECR_REGISTRY}/${FA_BACKEND_REPO}:latest
    docker push ${ECR_REGISTRY}/${FA_BACKEND_REPO}:latest
    
    docker tag ${FA_FRONTEND_REPO}:latest ${ECR_REGISTRY}/${FA_FRONTEND_REPO}:latest
    docker push ${ECR_REGISTRY}/${FA_FRONTEND_REPO}:latest
}

# Deploy PropertySense to Fargate
deploy_propertysense() {
    log_info "Deploying PropertySense to Fargate..."
    
    # Update backend service
    aws ecs update-service \
        --cluster ${PS_CLUSTER} \
        --service ${PS_BACKEND_SERVICE} \
        --force-new-deployment \
        --region ${AWS_REGION}
    
    # Update frontend service
    aws ecs update-service \
        --cluster ${PS_CLUSTER} \
        --service ${PS_FRONTEND_SERVICE} \
        --force-new-deployment \
        --region ${AWS_REGION}
    
    log_info "PropertySense deployment initiated. Waiting for stability..."
    aws ecs wait services-stable --cluster ${PS_CLUSTER} --services ${PS_BACKEND_SERVICE} ${PS_FRONTEND_SERVICE} --region ${AWS_REGION}
    log_info "PropertySense deployment complete!"
}

# Deploy Form A Dubai to Fargate
deploy_forma_dubai() {
    log_info "Deploying Form A Dubai to Fargate..."
    
    # Update backend service
    aws ecs update-service \
        --cluster ${FA_CLUSTER} \
        --service ${FA_BACKEND_SERVICE} \
        --force-new-deployment \
        --region ${AWS_REGION}
    
    # Update frontend service
    aws ecs update-service \
        --cluster ${FA_CLUSTER} \
        --service ${FA_FRONTEND_SERVICE} \
        --force-new-deployment \
        --region ${AWS_REGION}
    
    log_info "Form A Dubai deployment initiated. Waiting for stability..."
    aws ecs wait services-stable --cluster ${FA_CLUSTER} --services ${FA_BACKEND_SERVICE} ${FA_FRONTEND_SERVICE} --region ${AWS_REGION}
    log_info "Form A Dubai deployment complete!"
}

# Create ECR repositories if they don't exist
create_ecr_repos() {
    log_info "Creating ECR repositories..."
    
    for repo in ${PS_BACKEND_REPO} ${PS_FRONTEND_REPO} ${FA_BACKEND_REPO} ${FA_FRONTEND_REPO}; do
        aws ecr describe-repositories --repository-names ${repo} --region ${AWS_REGION} 2>/dev/null || \
        aws ecr create-repository --repository-name ${repo} --region ${AWS_REGION}
    done
}

# Main execution
APP=${1:-all}
ACTION=${2:-all}

case $ACTION in
    build)
        case $APP in
            propertysense) build_propertysense ;;
            forma-dubai) build_forma_dubai ;;
            all) build_propertysense && build_forma_dubai ;;
        esac
        ;;
    push)
        ecr_login
        case $APP in
            propertysense) push_propertysense ;;
            forma-dubai) push_forma_dubai ;;
            all) push_propertysense && push_forma_dubai ;;
        esac
        ;;
    deploy)
        case $APP in
            propertysense) deploy_propertysense ;;
            forma-dubai) deploy_forma_dubai ;;
            all) deploy_propertysense && deploy_forma_dubai ;;
        esac
        ;;
    all)
        ecr_login
        create_ecr_repos
        case $APP in
            propertysense)
                build_propertysense
                push_propertysense
                deploy_propertysense
                ;;
            forma-dubai)
                build_forma_dubai
                push_forma_dubai
                deploy_forma_dubai
                ;;
            all)
                build_propertysense
                build_forma_dubai
                push_propertysense
                push_forma_dubai
                deploy_propertysense
                deploy_forma_dubai
                ;;
        esac
        ;;
    *)
        echo "Usage: $0 [propertysense|forma-dubai|all] [build|push|deploy|all]"
        exit 1
        ;;
esac

log_info "Done!"
