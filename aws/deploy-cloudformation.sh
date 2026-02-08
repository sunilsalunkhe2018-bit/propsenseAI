#!/bin/bash
# ============================================
# AWS CloudFormation Deployment Script
# PropertySense & Form A Dubai
# ============================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }
log_step() { echo -e "${BLUE}[STEP]${NC} $1"; }

# Configuration
STACK_NAME="${STACK_NAME:-propertysense-production}"
AWS_REGION="${AWS_REGION:-us-east-1}"
TEMPLATE_FILE="$(dirname "$0")/cloudformation/infrastructure.yaml"

# Check prerequisites
check_prerequisites() {
    log_step "Checking prerequisites..."
    
    if ! command -v aws &> /dev/null; then
        log_error "AWS CLI is not installed. Please install it first."
        echo "  Visit: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html"
        exit 1
    fi
    
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed. Please install it first."
        exit 1
    fi
    
    # Check AWS credentials
    if ! aws sts get-caller-identity &> /dev/null; then
        log_error "AWS credentials not configured. Run 'aws configure' first."
        exit 1
    fi
    
    log_info "All prerequisites met!"
}

# Get parameters from user
get_parameters() {
    log_step "Collecting deployment parameters..."
    echo ""
    
    read -p "MongoDB Connection String (mongodb+srv://...): " MONGO_URL
    read -p "PropertySense Domain (e.g., propertysense.yourdomain.com): " PS_DOMAIN
    read -p "Form A Dubai Domain (e.g., forma.yourdomain.com): " FA_DOMAIN
    read -p "Emergent LLM Key (press Enter to skip): " EMERGENT_KEY
    read -p "Stripe API Key (press Enter to skip): " STRIPE_KEY
    read -p "Twilio Account SID (press Enter to skip): " TWILIO_SID
    read -p "Twilio Auth Token (press Enter to skip): " TWILIO_TOKEN
    read -p "Twilio WhatsApp Number (press Enter to skip): " TWILIO_NUMBER
    
    echo ""
}

# Deploy CloudFormation stack
deploy_stack() {
    log_step "Deploying CloudFormation stack..."
    
    aws cloudformation deploy \
        --template-file "$TEMPLATE_FILE" \
        --stack-name "$STACK_NAME" \
        --region "$AWS_REGION" \
        --capabilities CAPABILITY_NAMED_IAM \
        --parameter-overrides \
            EnvironmentName=production \
            MongoDBConnectionString="$MONGO_URL" \
            PropertySenseDomain="$PS_DOMAIN" \
            FormADubaiDomain="$FA_DOMAIN" \
            EmergentLLMKey="${EMERGENT_KEY:-}" \
            StripeAPIKey="${STRIPE_KEY:-}" \
            TwilioAccountSID="${TWILIO_SID:-}" \
            TwilioAuthToken="${TWILIO_TOKEN:-}" \
            TwilioWhatsAppNumber="${TWILIO_NUMBER:-}" \
        --no-fail-on-empty-changeset
    
    log_info "Stack deployment initiated!"
}

# Wait for stack and get outputs
get_stack_outputs() {
    log_step "Waiting for stack to complete..."
    
    aws cloudformation wait stack-create-complete \
        --stack-name "$STACK_NAME" \
        --region "$AWS_REGION" 2>/dev/null || \
    aws cloudformation wait stack-update-complete \
        --stack-name "$STACK_NAME" \
        --region "$AWS_REGION" 2>/dev/null || true
    
    log_info "Stack outputs:"
    aws cloudformation describe-stacks \
        --stack-name "$STACK_NAME" \
        --region "$AWS_REGION" \
        --query 'Stacks[0].Outputs[*].[OutputKey,OutputValue]' \
        --output table
}

# Build and push Docker images
build_and_push_images() {
    log_step "Building and pushing Docker images..."
    
    AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
    ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
    
    # Login to ECR
    log_info "Logging into ECR..."
    aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "$ECR_REGISTRY"
    
    # Get ALB DNS for frontend build
    PS_ALB_DNS=$(aws cloudformation describe-stacks --stack-name "$STACK_NAME" --query "Stacks[0].Outputs[?OutputKey=='PropertySenseURL'].OutputValue" --output text)
    FA_ALB_DNS=$(aws cloudformation describe-stacks --stack-name "$STACK_NAME" --query "Stacks[0].Outputs[?OutputKey=='FormADubaiURL'].OutputValue" --output text)
    
    # Build PropertySense
    log_info "Building PropertySense Backend..."
    docker build -t "${ECR_REGISTRY}/production-propertysense-backend:latest" ./backend
    
    log_info "Building PropertySense Frontend..."
    docker build \
        --build-arg REACT_APP_BACKEND_URL="${PS_ALB_DNS}" \
        -t "${ECR_REGISTRY}/production-propertysense-frontend:latest" ./frontend
    
    # Build Form A Dubai
    log_info "Building Form A Dubai Backend..."
    docker build -t "${ECR_REGISTRY}/production-forma-dubai-backend:latest" ./forma-dubai/backend
    
    log_info "Building Form A Dubai Frontend..."
    docker build \
        --build-arg REACT_APP_API_URL="${FA_ALB_DNS}" \
        -t "${ECR_REGISTRY}/production-forma-dubai-frontend:latest" ./forma-dubai/frontend
    
    # Push all images
    log_info "Pushing images to ECR..."
    docker push "${ECR_REGISTRY}/production-propertysense-backend:latest"
    docker push "${ECR_REGISTRY}/production-propertysense-frontend:latest"
    docker push "${ECR_REGISTRY}/production-forma-dubai-backend:latest"
    docker push "${ECR_REGISTRY}/production-forma-dubai-frontend:latest"
    
    log_info "All images pushed successfully!"
}

# Update ECS services to deploy new images
update_services() {
    log_step "Updating ECS services..."
    
    CLUSTER_NAME=$(aws cloudformation describe-stacks --stack-name "$STACK_NAME" --query "Stacks[0].Outputs[?OutputKey=='ECSClusterName'].OutputValue" --output text)
    
    aws ecs update-service --cluster "$CLUSTER_NAME" --service production-propertysense-backend --force-new-deployment --region "$AWS_REGION" > /dev/null
    aws ecs update-service --cluster "$CLUSTER_NAME" --service production-propertysense-frontend --force-new-deployment --region "$AWS_REGION" > /dev/null
    aws ecs update-service --cluster "$CLUSTER_NAME" --service production-forma-dubai-backend --force-new-deployment --region "$AWS_REGION" > /dev/null
    aws ecs update-service --cluster "$CLUSTER_NAME" --service production-forma-dubai-frontend --force-new-deployment --region "$AWS_REGION" > /dev/null
    
    log_info "Services updated! Deployment in progress..."
    log_info "Use 'aws ecs describe-services --cluster $CLUSTER_NAME --services <service-name>' to check status"
}

# Main menu
show_menu() {
    echo ""
    echo "=========================================="
    echo "  AWS Deployment Menu"
    echo "=========================================="
    echo "1. Full deployment (infrastructure + images)"
    echo "2. Deploy infrastructure only"
    echo "3. Build and push images only"
    echo "4. Update services (redeploy)"
    echo "5. Show stack outputs"
    echo "6. Delete stack"
    echo "0. Exit"
    echo ""
    read -p "Select option: " choice
    
    case $choice in
        1)
            check_prerequisites
            get_parameters
            deploy_stack
            get_stack_outputs
            build_and_push_images
            update_services
            ;;
        2)
            check_prerequisites
            get_parameters
            deploy_stack
            get_stack_outputs
            ;;
        3)
            check_prerequisites
            build_and_push_images
            update_services
            ;;
        4)
            check_prerequisites
            update_services
            ;;
        5)
            get_stack_outputs
            ;;
        6)
            log_warn "This will delete ALL resources!"
            read -p "Are you sure? (yes/no): " confirm
            if [ "$confirm" = "yes" ]; then
                aws cloudformation delete-stack --stack-name "$STACK_NAME" --region "$AWS_REGION"
                log_info "Stack deletion initiated"
            fi
            ;;
        0)
            exit 0
            ;;
        *)
            log_error "Invalid option"
            ;;
    esac
}

# Run
show_menu
