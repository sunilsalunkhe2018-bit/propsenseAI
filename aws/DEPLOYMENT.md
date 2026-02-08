# AWS Fargate Deployment Guide
## PropertySense & Form A Dubai

This guide covers deploying both applications to AWS Fargate.

---

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Architecture Overview](#architecture-overview)
3. [Initial AWS Setup](#initial-aws-setup)
4. [Environment Variables](#environment-variables)
5. [Deployment Steps](#deployment-steps)
6. [CI/CD Pipeline](#cicd-pipeline)
7. [Monitoring & Logging](#monitoring--logging)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Tools
- AWS CLI v2 configured with appropriate credentials
- Docker Desktop or Docker Engine
- Git

### Required AWS Permissions
- ECR: Full access
- ECS: Full access
- IAM: Create roles and policies
- Secrets Manager: Full access
- CloudWatch Logs: Create and write
- EFS: Full access (for file uploads)
- VPC: Read access

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        AWS Cloud                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                    VPC (10.0.0.0/16)                     │    │
│  │  ┌─────────────────┐    ┌─────────────────┐             │    │
│  │  │  Public Subnet  │    │  Public Subnet  │             │    │
│  │  │   (us-east-1a)  │    │   (us-east-1b)  │             │    │
│  │  │                 │    │                 │             │    │
│  │  │  ┌───────────┐  │    │  ┌───────────┐  │             │    │
│  │  │  │ ALB       │  │    │  │           │  │             │    │
│  │  │  └─────┬─────┘  │    │  │           │  │             │    │
│  │  └────────┼────────┘    └──┼───────────┘  │             │    │
│  │           │                │                             │    │
│  │  ┌────────┼────────────────┼─────────────────────┐      │    │
│  │  │        │ Private Subnets│                     │      │    │
│  │  │  ┌─────▼─────┐    ┌─────▼─────┐              │      │    │
│  │  │  │  Fargate  │    │  Fargate  │              │      │    │
│  │  │  │  Backend  │    │  Frontend │              │      │    │
│  │  │  └─────┬─────┘    └───────────┘              │      │    │
│  │  │        │                                      │      │    │
│  │  │  ┌─────▼─────┐                               │      │    │
│  │  │  │  MongoDB  │  (Atlas or DocumentDB)        │      │    │
│  │  │  └───────────┘                               │      │    │
│  │  └──────────────────────────────────────────────┘      │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

---

## Initial AWS Setup

### 1. Create VPC and Subnets

```bash
# Create VPC
aws ec2 create-vpc --cidr-block 10.0.0.0/16 --tag-specifications 'ResourceType=vpc,Tags=[{Key=Name,Value=propertysense-vpc}]'

# Note the VPC ID and create subnets
# Public subnets for ALB
# Private subnets for Fargate tasks
```

### 2. Create ECR Repositories

```bash
# PropertySense
aws ecr create-repository --repository-name propertysense-backend
aws ecr create-repository --repository-name propertysense-frontend

# Form A Dubai
aws ecr create-repository --repository-name forma-dubai-backend
aws ecr create-repository --repository-name forma-dubai-frontend
```

### 3. Create ECS Clusters

```bash
# PropertySense Cluster
aws ecs create-cluster --cluster-name propertysense-cluster --capacity-providers FARGATE FARGATE_SPOT

# Form A Dubai Cluster
aws ecs create-cluster --cluster-name forma-dubai-cluster --capacity-providers FARGATE FARGATE_SPOT
```

### 4. Create IAM Roles

#### Task Execution Role
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "ecs-tasks.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

Attach policies:
- `AmazonECSTaskExecutionRolePolicy`
- `SecretsManagerReadWrite` (for secrets access)

### 5. Store Secrets in AWS Secrets Manager

```bash
# PropertySense Secrets
aws secretsmanager create-secret --name propertysense/mongo-url --secret-string "mongodb+srv://user:pass@cluster.mongodb.net"
aws secretsmanager create-secret --name propertysense/emergent-llm-key --secret-string "your-key"
aws secretsmanager create-secret --name propertysense/stripe-api-key --secret-string "sk_live_xxx"

# Form A Dubai Secrets
aws secretsmanager create-secret --name forma-dubai/mongo-url --secret-string "mongodb+srv://user:pass@cluster.mongodb.net"
aws secretsmanager create-secret --name forma-dubai/stripe-api-key --secret-string "sk_live_xxx"
aws secretsmanager create-secret --name forma-dubai/twilio-account-sid --secret-string "ACxxx"
aws secretsmanager create-secret --name forma-dubai/twilio-auth-token --secret-string "xxx"
aws secretsmanager create-secret --name forma-dubai/twilio-whatsapp-number --secret-string "+14155238886"
```

### 6. Create Application Load Balancer

```bash
# Create ALB
aws elbv2 create-load-balancer \
    --name propertysense-alb \
    --subnets subnet-xxx subnet-yyy \
    --security-groups sg-xxx \
    --scheme internet-facing \
    --type application

# Create Target Groups for backend and frontend
aws elbv2 create-target-group \
    --name ps-backend-tg \
    --protocol HTTP \
    --port 8001 \
    --vpc-id vpc-xxx \
    --target-type ip \
    --health-check-path /api/
```

---

## Environment Variables

### PropertySense Backend

| Variable | Description | Source |
|----------|-------------|--------|
| `MONGO_URL` | MongoDB connection string | Secrets Manager |
| `DB_NAME` | Database name | Environment |
| `CORS_ORIGINS` | Allowed CORS origins | Environment |
| `FRONTEND_URL` | Frontend URL for redirects | Environment |
| `EMERGENT_LLM_KEY` | AI integration key | Secrets Manager |
| `STRIPE_API_KEY` | Stripe API key | Secrets Manager |

### PropertySense Frontend

| Variable | Description | Build Arg |
|----------|-------------|-----------|
| `REACT_APP_BACKEND_URL` | Backend API URL | Build time |

### Form A Dubai Backend

| Variable | Description | Source |
|----------|-------------|--------|
| `MONGO_URL` | MongoDB connection string | Secrets Manager |
| `DB_NAME` | Database name | Environment |
| `CORS_ORIGINS` | Allowed CORS origins | Environment |
| `FRONTEND_URL` | Frontend URL | Environment |
| `PROPERTYSENSE_URL` | PropertySense URL for SSO | Environment |
| `STRIPE_API_KEY` | Stripe API key | Secrets Manager |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID | Secrets Manager |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token | Secrets Manager |
| `TWILIO_WHATSAPP_NUMBER` | WhatsApp sender number | Secrets Manager |

### Form A Dubai Frontend

| Variable | Description | Build Arg |
|----------|-------------|-----------|
| `REACT_APP_API_URL` | Backend API URL | Build time |

---

## Deployment Steps

### Quick Deploy (All-in-One)

```bash
# Set environment variables
export AWS_REGION=us-east-1
export AWS_ACCOUNT_ID=123456789012
export PROPERTYSENSE_API_URL=https://api.propertysense.com
export FORMA_API_URL=https://api.forma-dubai.com

# Run deployment script
chmod +x aws/deploy.sh
./aws/deploy.sh all all
```

### Manual Step-by-Step

#### 1. Build Docker Images

```bash
# PropertySense
cd /path/to/propertysense
docker build -t propertysense-backend:latest ./backend
docker build --build-arg REACT_APP_BACKEND_URL=https://api.propertysense.com -t propertysense-frontend:latest ./frontend

# Form A Dubai
cd forma-dubai
docker build -t forma-dubai-backend:latest ./backend
docker build --build-arg REACT_APP_API_URL=https://api.forma-dubai.com -t forma-dubai-frontend:latest ./frontend
```

#### 2. Push to ECR

```bash
# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 123456789012.dkr.ecr.us-east-1.amazonaws.com

# Tag and push
docker tag propertysense-backend:latest 123456789012.dkr.ecr.us-east-1.amazonaws.com/propertysense-backend:latest
docker push 123456789012.dkr.ecr.us-east-1.amazonaws.com/propertysense-backend:latest

# Repeat for other images...
```

#### 3. Register Task Definitions

```bash
# Update task definitions with your account ID and region
sed -i 's/YOUR_ACCOUNT_ID/123456789012/g' aws/task-definitions/*.json
sed -i 's/YOUR_REGION/us-east-1/g' aws/task-definitions/*.json

# Register
aws ecs register-task-definition --cli-input-json file://aws/task-definitions/propertysense-backend.json
aws ecs register-task-definition --cli-input-json file://aws/task-definitions/propertysense-frontend.json
aws ecs register-task-definition --cli-input-json file://aws/task-definitions/forma-dubai-backend.json
aws ecs register-task-definition --cli-input-json file://aws/task-definitions/forma-dubai-frontend.json
```

#### 4. Create ECS Services

```bash
# PropertySense Backend Service
aws ecs create-service \
    --cluster propertysense-cluster \
    --service-name propertysense-backend-service \
    --task-definition propertysense-backend \
    --desired-count 2 \
    --launch-type FARGATE \
    --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx,subnet-yyy],securityGroups=[sg-xxx],assignPublicIp=DISABLED}" \
    --load-balancers "targetGroupArn=arn:aws:elasticloadbalancing:...,containerName=propertysense-backend,containerPort=8001"
```

#### 5. Update Services (for redeployment)

```bash
aws ecs update-service \
    --cluster propertysense-cluster \
    --service propertysense-backend-service \
    --force-new-deployment
```

---

## CI/CD Pipeline

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to AWS Fargate

on:
  push:
    branches: [main]

env:
  AWS_REGION: us-east-1
  ECR_REGISTRY: ${{ secrets.AWS_ACCOUNT_ID }}.dkr.ecr.us-east-1.amazonaws.com

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ env.AWS_REGION }}
      
      - name: Login to Amazon ECR
        uses: aws-actions/amazon-ecr-login@v1
      
      - name: Build and push backend
        run: |
          docker build -t $ECR_REGISTRY/propertysense-backend:${{ github.sha }} ./backend
          docker push $ECR_REGISTRY/propertysense-backend:${{ github.sha }}
      
      - name: Build and push frontend
        run: |
          docker build \
            --build-arg REACT_APP_BACKEND_URL=${{ secrets.BACKEND_URL }} \
            -t $ECR_REGISTRY/propertysense-frontend:${{ github.sha }} ./frontend
          docker push $ECR_REGISTRY/propertysense-frontend:${{ github.sha }}
      
      - name: Deploy to ECS
        run: |
          aws ecs update-service --cluster propertysense-cluster --service propertysense-backend-service --force-new-deployment
          aws ecs update-service --cluster propertysense-cluster --service propertysense-frontend-service --force-new-deployment
```

---

## Monitoring & Logging

### CloudWatch Logs

View logs in AWS Console or CLI:

```bash
# View backend logs
aws logs tail /ecs/propertysense-backend --follow

# View frontend logs
aws logs tail /ecs/propertysense-frontend --follow
```

### Health Checks

Both applications expose health check endpoints:
- Backend: `GET /api/` - Returns `{"message": "PropSense AI API is running"}`
- Frontend: `GET /health` - Returns `OK`

### CloudWatch Alarms (Recommended)

```bash
# CPU utilization alarm
aws cloudwatch put-metric-alarm \
    --alarm-name propertysense-backend-cpu \
    --metric-name CPUUtilization \
    --namespace AWS/ECS \
    --statistic Average \
    --period 300 \
    --threshold 80 \
    --comparison-operator GreaterThanThreshold \
    --dimensions Name=ClusterName,Value=propertysense-cluster Name=ServiceName,Value=propertysense-backend-service \
    --evaluation-periods 2 \
    --alarm-actions arn:aws:sns:us-east-1:123456789012:alerts
```

---

## Troubleshooting

### Common Issues

#### 1. Task fails to start
- Check CloudWatch logs for the task
- Verify secrets are accessible
- Ensure security groups allow outbound traffic

#### 2. Health checks failing
- Verify the health check path matches your application
- Check if the application is binding to the correct port
- Review container logs for startup errors

#### 3. Database connection issues
- Verify MongoDB Atlas IP whitelist includes NAT Gateway IPs
- Check security group rules for database access
- Validate connection string format

#### 4. SSO between apps not working
- Ensure both apps can communicate (security groups)
- Verify `PROPERTYSENSE_URL` is set correctly in Form A Dubai
- Check CORS settings on both applications

### Useful Commands

```bash
# List running tasks
aws ecs list-tasks --cluster propertysense-cluster

# Describe task
aws ecs describe-tasks --cluster propertysense-cluster --tasks TASK_ID

# View service events
aws ecs describe-services --cluster propertysense-cluster --services propertysense-backend-service

# Force new deployment
aws ecs update-service --cluster propertysense-cluster --service propertysense-backend-service --force-new-deployment

# Scale service
aws ecs update-service --cluster propertysense-cluster --service propertysense-backend-service --desired-count 3
```

---

## Cost Optimization

### Fargate Spot
Use Fargate Spot for non-production environments:

```bash
aws ecs create-service \
    --capacity-provider-strategy capacityProvider=FARGATE_SPOT,weight=1 \
    # ... rest of parameters
```

### Right-sizing
- Start with minimum resources (256 CPU, 512 MB memory for frontend)
- Monitor actual usage and adjust
- Use auto-scaling based on metrics

### Estimated Monthly Costs (us-east-1)

| Resource | PropertySense | Form A Dubai |
|----------|--------------|--------------|
| Fargate (2x backend) | ~$30 | ~$30 |
| Fargate (2x frontend) | ~$15 | ~$15 |
| ALB | ~$20 | ~$20 |
| MongoDB Atlas (M10) | ~$60 | ~$60 |
| **Total** | **~$125/mo** | **~$125/mo** |

---

## Support

For issues specific to:
- **Emergent Platform**: Contact support@emergent.sh
- **AWS Fargate**: AWS Support or documentation
- **Application bugs**: Create GitHub issue

---

*Last Updated: February 2025*
