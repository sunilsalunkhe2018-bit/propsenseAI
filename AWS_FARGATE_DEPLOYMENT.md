# PropSense AI - AWS Fargate Deployment Guide

## Prerequisites

1. **AWS Account** with permissions for:
   - ECR (Elastic Container Registry)
   - ECS (Elastic Container Service)
   - VPC, Security Groups
   - Application Load Balancer (ALB)
   - Secrets Manager (for sensitive env vars)

2. **MongoDB Atlas** account (or DocumentDB) for managed MongoDB

3. **AWS CLI** installed and configured

4. **Docker** installed locally

---

## Step 1: Push Images to Amazon ECR

```bash
# Create ECR repositories
aws ecr create-repository --repository-name propsense-backend
aws ecr create-repository --repository-name propsense-frontend

# Get ECR login
aws ecr get-login-password --region <region> | docker login --username AWS --password-stdin <account-id>.dkr.ecr.<region>.amazonaws.com

# Build and push backend
docker build -f Dockerfile.backend -t propsense-backend .
docker tag propsense-backend:latest <account-id>.dkr.ecr.<region>.amazonaws.com/propsense-backend:latest
docker push <account-id>.dkr.ecr.<region>.amazonaws.com/propsense-backend:latest

# Build and push frontend (with your backend URL)
docker build -f Dockerfile.frontend \
  --build-arg REACT_APP_BACKEND_URL=https://api.yourdomain.com \
  -t propsense-frontend .
docker tag propsense-frontend:latest <account-id>.dkr.ecr.<region>.amazonaws.com/propsense-frontend:latest
docker push <account-id>.dkr.ecr.<region>.amazonaws.com/propsense-frontend:latest
```

---

## Step 2: Set Up MongoDB Atlas

1. Create a **MongoDB Atlas** cluster (free tier available)
2. Create database user and get connection string
3. Whitelist your VPC CIDR or use VPC Peering
4. Store connection string in AWS Secrets Manager

---

## Step 3: Create ECS Task Definitions

### Backend Task Definition (task-definition-backend.json)

```json
{
  "family": "propsense-backend",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "executionRoleArn": "arn:aws:iam::<account-id>:role/ecsTaskExecutionRole",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "<account-id>.dkr.ecr.<region>.amazonaws.com/propsense-backend:latest",
      "portMappings": [
        {
          "containerPort": 8001,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {"name": "DB_NAME", "value": "propsense_db"},
        {"name": "FRONTEND_URL", "value": "https://yourdomain.com"}
      ],
      "secrets": [
        {
          "name": "MONGO_URL",
          "valueFrom": "arn:aws:secretsmanager:<region>:<account-id>:secret:propsense/mongodb"
        },
        {
          "name": "EMERGENT_LLM_KEY",
          "valueFrom": "arn:aws:secretsmanager:<region>:<account-id>:secret:propsense/llm-key"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/propsense-backend",
          "awslogs-region": "<region>",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
```

### Frontend Task Definition (task-definition-frontend.json)

```json
{
  "family": "propsense-frontend",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "executionRoleArn": "arn:aws:iam::<account-id>:role/ecsTaskExecutionRole",
  "containerDefinitions": [
    {
      "name": "frontend",
      "image": "<account-id>.dkr.ecr.<region>.amazonaws.com/propsense-frontend:latest",
      "portMappings": [
        {
          "containerPort": 80,
          "protocol": "tcp"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/propsense-frontend",
          "awslogs-region": "<region>",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
```

---

## Step 4: Create ECS Services

```bash
# Create ECS Cluster
aws ecs create-cluster --cluster-name propsense-cluster

# Register task definitions
aws ecs register-task-definition --cli-input-json file://task-definition-backend.json
aws ecs register-task-definition --cli-input-json file://task-definition-frontend.json

# Create services (requires VPC, subnets, security groups, ALB)
aws ecs create-service \
  --cluster propsense-cluster \
  --service-name propsense-backend \
  --task-definition propsense-backend \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}"

aws ecs create-service \
  --cluster propsense-cluster \
  --service-name propsense-frontend \
  --task-definition propsense-frontend \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}"
```

---

## Step 5: Configure Application Load Balancer

1. Create ALB with two target groups:
   - `propsense-backend-tg` → port 8001
   - `propsense-frontend-tg` → port 80

2. Configure listener rules:
   - `/api/*` → backend target group
   - `/*` → frontend target group

3. Enable HTTPS with ACM certificate

---

## Environment Variables Required

| Variable | Description | Where to Set |
|----------|-------------|--------------|
| `MONGO_URL` | MongoDB Atlas connection string | Secrets Manager |
| `DB_NAME` | Database name | Task Definition |
| `EMERGENT_LLM_KEY` | AI features API key | Secrets Manager |
| `FRONTEND_URL` | Frontend domain (for CORS) | Task Definition |
| `REACT_APP_BACKEND_URL` | Backend API URL | Build arg |

---

## Estimated Monthly Cost (Fargate)

| Resource | Specification | Est. Cost |
|----------|--------------|-----------|
| Backend (2 tasks) | 0.5 vCPU, 1GB | ~$30/month |
| Frontend (2 tasks) | 0.25 vCPU, 0.5GB | ~$15/month |
| ALB | Application LB | ~$20/month |
| MongoDB Atlas | M10 cluster | ~$60/month |
| **Total** | | **~$125/month** |

---

## Quick Test Locally

```bash
# Test containers locally before deploying
docker-compose up --build

# Access:
# - Frontend: http://localhost
# - Backend: http://localhost:8001
# - MongoDB: localhost:27017
```

---

## Alternative: Emergent Deployment

If AWS Fargate complexity isn't required, consider Emergent's built-in deployment:
- **50 credits/month** (~$5 equivalent)
- No container management needed
- Custom domain support
- Automatic scaling
