# DeepSea AI EC2 Deployment Guide

This guide will help you deploy your full-stack DeepSea AI application on a single EC2 instance.

## Prerequisites

1. AWS Account with appropriate permissions
2. AWS CLI configured
3. Terraform installed (optional, for automated infrastructure)
4. SSH key pair created in AWS
5. Your code pushed to a GitHub repository

## Option 1: Automated Deployment with Terraform

### Step 1: Configure Terraform Variables

1. Copy the example variables file:
   ```bash
   cp terraform/terraform.tfvars.example terraform/terraform.tfvars
   ```

2. Edit `terraform/terraform.tfvars` with your values:
   ```hcl
   aws_region     = "us-east-1"
   instance_type  = "t3.medium"
   key_pair_name  = "your-existing-key-pair-name"
   ```

### Step 2: Update Deployment Script

Edit `deploy-ec2.sh` and replace the GitHub URL:
```bash
# Line 25: Replace with your actual repository URL
git clone https://github.com/YOUR_USERNAME/DeepSea-AI.git .
```

### Step 3: Deploy Infrastructure

```bash
cd terraform
terraform init
terraform plan
terraform apply
```

### Step 4: Get Your Application URL

After deployment completes, Terraform will output your application URL:
```
application_url = "http://YOUR_EC2_PUBLIC_IP"
api_url = "http://YOUR_EC2_PUBLIC_IP/api"
```

## Option 2: Manual Deployment

### Step 1: Launch EC2 Instance

1. Go to AWS EC2 Console
2. Launch new instance:
   - **AMI**: Ubuntu Server 22.04 LTS
   - **Instance Type**: t3.medium (recommended)
   - **Key Pair**: Select your existing key pair
   - **Security Group**: Create new with these rules:
     - SSH (22) - Your IP
     - HTTP (80) - 0.0.0.0/0
     - HTTPS (443) - 0.0.0.0/0

### Step 2: Connect and Deploy

1. SSH into your instance:
   ```bash
   ssh -i your-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
   ```

2. Upload and run the deployment script:
   ```bash
   # Copy the deploy-ec2.sh script to your instance
   scp -i your-key.pem deploy-ec2.sh ubuntu@YOUR_EC2_PUBLIC_IP:~/
   
   # SSH into instance and run deployment
   ssh -i your-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
   chmod +x deploy-ec2.sh
   
   # Edit the script to update your GitHub repository URL
   nano deploy-ec2.sh
   # Change line 25 to your actual repo URL
   
   # Run deployment
   ./deploy-ec2.sh
   ```

## Architecture Overview

```
Internet → Nginx (Port 80) → {
    Static Files: /var/www/html/deepsea-ai/
    API Requests: → Node.js Backend (Port 5000)
}
```

### Components:

- **Nginx**: Reverse proxy serving static files and routing API requests
- **Node.js Backend**: Express server running on port 5000
- **PM2**: Process manager keeping the backend running
- **Frontend**: Built React app served as static files

## Post-Deployment

### Verify Deployment

1. Check backend status:
   ```bash
   pm2 status
   pm2 logs deepsea-ai-backend
   ```

2. Check Nginx status:
   ```bash
   sudo systemctl status nginx
   sudo nginx -t
   ```

3. Test your application:
   - Frontend: `http://YOUR_EC2_PUBLIC_IP`
   - API: `http://YOUR_EC2_PUBLIC_IP/api`

### Useful Commands

```bash
# Restart backend
pm2 restart deepsea-ai-backend

# View backend logs
pm2 logs deepsea-ai-backend

# Restart Nginx
sudo systemctl restart nginx

# View Nginx logs
sudo tail -f /var/log/nginx/error.log

# Update application (after code changes)
cd /var/www/deepsea-ai/deepsea-ai
git pull
cd backend && npm run build
cd ../frontend && npm run build
sudo cp -r dist/* /var/www/html/deepsea-ai/
pm2 restart deepsea-ai-backend
```

## Security Considerations

1. **Restrict SSH access** to your IP only in security group
2. **Enable HTTPS** with Let's Encrypt:
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```
3. **Regular updates**:
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

## Troubleshooting

### Backend not starting:
```bash
pm2 logs deepsea-ai-backend
# Check for port conflicts or missing dependencies
```

### Frontend not loading:
```bash
sudo nginx -t
sudo systemctl status nginx
# Check Nginx configuration and static file permissions
```

### API requests failing:
```bash
# Check if backend is running on port 5000
sudo netstat -tlnp | grep :5000
# Check Nginx proxy configuration
```

## Cost Estimation

- **t3.medium instance**: ~$30/month
- **20GB EBS storage**: ~$2/month
- **Data transfer**: Variable based on usage
- **Total estimated**: ~$35-50/month

Use the [AWS Pricing Calculator](https://calculator.aws) for detailed estimates.