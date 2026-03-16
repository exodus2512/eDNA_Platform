#!/bin/bash

# DeepSea AI EC2 Deployment Script
# This script sets up a complete deployment on Ubuntu 22.04

set -e

echo "🚀 Starting DeepSea AI deployment on EC2..."

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Node.js 20.x
echo "📦 Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install additional tools
echo "📦 Installing build tools and Nginx..."
sudo apt-get install -y build-essential git nginx

# Install PM2 for process management
echo "📦 Installing PM2..."
sudo npm install -g pm2

# Create application directory
echo "📁 Setting up application directory..."
sudo mkdir -p /var/www/deepsea-ai
sudo chown -R $USER:$USER /var/www/deepsea-ai
cd /var/www/deepsea-ai

# Clone repository (replace with your actual GitHub repo URL)
echo "📥 Cloning repository..."
# Clone the main repository containing both frontend and backend
git clone https://github.com/exodus2512/DeepSea-AI.git .
# Navigate to the deepsea-ai subdirectory
cd deepsea-ai

# Setup Backend
echo "🔧 Setting up backend..."
cd backend
npm install
npm run build

# Setup Frontend
echo "🔧 Setting up frontend..."
cd ../frontend
npm install
npm run build

# Copy built frontend to nginx directory
sudo mkdir -p /var/www/html/deepsea-ai
sudo cp -r dist/* /var/www/html/deepsea-ai/

# Create production environment file
echo "📝 Creating environment configuration..."
cd /var/www/deepsea-ai/deepsea-ai
cat > .env << EOF
NODE_ENV=production
PORT=5000
EOF

# Configure Nginx
echo "🌐 Configuring Nginx..."
sudo tee /etc/nginx/sites-available/deepsea-ai << EOF
server {
    listen 80;
    server_name _;
    
    # Serve frontend static files
    location / {
        root /var/www/html/deepsea-ai;
        try_files \$uri \$uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # Proxy API requests to backend
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
    
    # WebSocket support (if needed)
    location /ws {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

# Enable the site
sudo ln -sf /etc/nginx/sites-available/deepsea-ai /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test and reload Nginx
sudo nginx -t
sudo systemctl reload nginx

# Create PM2 ecosystem file
echo "⚙️ Creating PM2 configuration..."
cat > /var/www/deepsea-ai/deepsea-ai/ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'deepsea-ai-backend',
    script: './backend/dist/index.js',
    cwd: '/var/www/deepsea-ai/deepsea-ai',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    instances: 1,
    exec_mode: 'fork',
    watch: false,
    max_memory_restart: '1G',
    error_file: '/var/log/deepsea-ai-error.log',
    out_file: '/var/log/deepsea-ai-out.log',
    log_file: '/var/log/deepsea-ai-combined.log',
    time: true
  }]
};
EOF

# Start the application with PM2
echo "🚀 Starting application..."
cd /var/www/deepsea-ai/deepsea-ai
pm2 start ecosystem.config.js
pm2 save
pm2 startup

# Enable services to start on boot
sudo systemctl enable nginx
sudo systemctl enable pm2-$USER

# Get public IP
PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)

echo "✅ Deployment completed successfully!"
echo "🌐 Your application is now accessible at: http://$PUBLIC_IP"
echo "📊 Backend API is available at: http://$PUBLIC_IP/api"
echo ""
echo "📋 Useful commands:"
echo "  - Check backend status: pm2 status"
echo "  - View backend logs: pm2 logs deepsea-ai-backend"
echo "  - Restart backend: pm2 restart deepsea-ai-backend"
echo "  - Check Nginx status: sudo systemctl status nginx"
echo "  - View Nginx logs: sudo tail -f /var/log/nginx/error.log"