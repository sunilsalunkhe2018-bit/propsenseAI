# 🚀 AWS CloudFormation Deployment Guide
## PropertySense & Form A Dubai

This guide will walk you through deploying both applications to AWS using CloudFormation.

---

## 📋 Prerequisites

Before you begin, you need:

1. **AWS Account** - [Create one here](https://aws.amazon.com)
2. **AWS CLI installed** - [Installation guide](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)
3. **Docker installed** - [Get Docker](https://docs.docker.com/get-docker/)
4. **MongoDB Atlas account** - [Free tier available](https://www.mongodb.com/atlas)

---

## 🔧 Step 1: Set Up AWS CLI (5 minutes)

### Install AWS CLI

**Mac:**
```bash
brew install awscli
```

**Windows:**
Download from: https://awscli.amazonaws.com/AWSCLIV2.msi

**Linux:**
```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
```

### Configure AWS CLI

1. Go to AWS Console → IAM → Users → Your User → Security Credentials
2. Create Access Key (CLI)
3. Run:
```bash
aws configure
```
4. Enter:
   - Access Key ID
   - Secret Access Key
   - Region: `us-east-1` (or your preferred region)
   - Output format: `json`

---

## 🗄️ Step 2: Set Up MongoDB Atlas (10 minutes)

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a free account
3. Create a new cluster (M0 free tier is fine to start)
4. Click "Connect" → "Connect your application"
5. Copy the connection string: `mongodb+srv://username:password@cluster.mongodb.net`
6. **Important:** Go to Network Access → Add IP Address → "Allow Access from Anywhere" (0.0.0.0/0)

---

## 🚀 Step 3: Deploy with CloudFormation (15 minutes)

### Option A: Using the Deployment Script (Easiest)

```bash
# Make the script executable
chmod +x aws/deploy-cloudformation.sh

# Run the deployment
./aws/deploy-cloudformation.sh
```

Select option `1` for full deployment and follow the prompts.

### Option B: Manual Deployment via AWS Console

1. Go to AWS Console → CloudFormation → Create Stack
2. Upload template file: `aws/cloudformation/infrastructure.yaml`
3. Fill in the parameters:

| Parameter | Description | Example |
|-----------|-------------|---------|
| EnvironmentName | Environment identifier | `production` |
| PropertySenseDomain | Your PropertySense domain | `propertysense.yourdomain.com` |
| FormADubaiDomain | Your Form A domain | `forma.yourdomain.com` |
| MongoDBConnectionString | MongoDB Atlas connection | `mongodb+srv://user:pass@cluster.mongodb.net` |
| EmergentLLMKey | Your Emergent key | `sk-emergent-xxx` |
| StripeAPIKey | Stripe key (optional) | `sk_test_xxx` |

4. Click "Next" → "Next" → Check "I acknowledge that AWS CloudFormation might create IAM resources" → "Create Stack"
5. Wait 10-15 minutes for completion

### Option C: AWS CLI Command

```bash
aws cloudformation deploy \
  --template-file aws/cloudformation/infrastructure.yaml \
  --stack-name propertysense-production \
  --region us-east-1 \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides \
    EnvironmentName=production \
    MongoDBConnectionString="mongodb+srv://user:pass@cluster.mongodb.net" \
    PropertySenseDomain="propertysense.yourdomain.com" \
    FormADubaiDomain="forma.yourdomain.com" \
    EmergentLLMKey="sk-emergent-xxx"
```

---

## 📦 Step 4: Build and Push Docker Images (10 minutes)

After the CloudFormation stack is created:

```bash
# Get your AWS account ID
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=us-east-1
ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

# Login to ECR
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_REGISTRY

# Build and push PropertySense Backend
docker build -t $ECR_REGISTRY/production-propertysense-backend:latest ./backend
docker push $ECR_REGISTRY/production-propertysense-backend:latest

# Build and push PropertySense Frontend
# Replace YOUR_ALB_DNS with the URL from CloudFormation outputs
docker build --build-arg REACT_APP_BACKEND_URL=http://YOUR_ALB_DNS -t $ECR_REGISTRY/production-propertysense-frontend:latest ./frontend
docker push $ECR_REGISTRY/production-propertysense-frontend:latest

# Build and push Form A Dubai Backend
docker build -t $ECR_REGISTRY/production-forma-dubai-backend:latest ./forma-dubai/backend
docker push $ECR_REGISTRY/production-forma-dubai-backend:latest

# Build and push Form A Dubai Frontend
docker build --build-arg REACT_APP_API_URL=http://YOUR_ALB_DNS -t $ECR_REGISTRY/production-forma-dubai-frontend:latest ./forma-dubai/frontend
docker push $ECR_REGISTRY/production-forma-dubai-frontend:latest
```

---

## 🔄 Step 5: Deploy to ECS (5 minutes)

Update the ECS services to use your new images:

```bash
# Get cluster name from CloudFormation outputs
CLUSTER_NAME=production-cluster

# Update all services
aws ecs update-service --cluster $CLUSTER_NAME --service production-propertysense-backend --force-new-deployment
aws ecs update-service --cluster $CLUSTER_NAME --service production-propertysense-frontend --force-new-deployment
aws ecs update-service --cluster $CLUSTER_NAME --service production-forma-dubai-backend --force-new-deployment
aws ecs update-service --cluster $CLUSTER_NAME --service production-forma-dubai-frontend --force-new-deployment
```

---

## 🌐 Step 6: Access Your Applications

After deployment, get your URLs from CloudFormation outputs:

```bash
aws cloudformation describe-stacks \
  --stack-name propertysense-production \
  --query 'Stacks[0].Outputs[*].[OutputKey,OutputValue]' \
  --output table
```

You'll see:
- **PropertySenseURL**: `http://production-ps-alb-xxx.us-east-1.elb.amazonaws.com`
- **FormADubaiURL**: `http://production-fa-alb-xxx.us-east-1.elb.amazonaws.com`

---

## 🔒 Step 7: Add HTTPS (Optional but Recommended)

1. **Get SSL Certificate:**
   - AWS Console → Certificate Manager → Request Certificate
   - Add your domains: `propertysense.yourdomain.com`, `forma.yourdomain.com`
   - Validate via DNS

2. **Update Load Balancer:**
   - AWS Console → EC2 → Load Balancers
   - Select your ALB → Listeners → Add Listener
   - Protocol: HTTPS, Port: 443
   - Select your certificate
   - Forward to appropriate target group

3. **Point Your Domain:**
   - In your DNS provider, create CNAME records pointing to ALB DNS names

---

## 💰 Cost Estimate

| Resource | Monthly Cost |
|----------|--------------|
| 2 ALBs | ~$40 |
| 4 Fargate Tasks (min) | ~$60 |
| NAT Gateway | ~$35 |
| CloudWatch Logs | ~$5 |
| **Total** | **~$140/month** |

**Cost Saving Tips:**
- Use Fargate Spot for non-production
- Reduce to 1 task per service initially
- Delete NAT Gateway if not needed (use public subnets)

---

## 🛠️ Common Commands

```bash
# View logs
aws logs tail /ecs/production/propertysense-backend --follow

# Check service status
aws ecs describe-services --cluster production-cluster --services production-propertysense-backend

# Scale service
aws ecs update-service --cluster production-cluster --service production-propertysense-backend --desired-count 3

# Delete everything
aws cloudformation delete-stack --stack-name propertysense-production
```

---

## ❓ Troubleshooting

### Task keeps stopping
```bash
# Check logs
aws logs tail /ecs/production/propertysense-backend --since 1h
```

### Health check failing
- Verify your app responds on `/api/` for backend
- Verify your app responds on `/health` for frontend

### Can't connect to MongoDB
- Check MongoDB Atlas IP whitelist
- Verify connection string is correct
- Check security group outbound rules

---

## 📞 Need Help?

- **AWS Issues**: [AWS Support](https://aws.amazon.com/support/)
- **Application Issues**: Create a GitHub issue
- **Emergent Platform**: support@emergent.sh

---

*Created: February 2025*
