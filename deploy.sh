#!/bin/bash

# Exit immediately if a command exits with a non-zero status.
set -e

# Start Minikube
echo "--- Starting Minikube ---"
minikube start

# Enable Ingress addon
echo "--- Enabling Ingress addon ---"
minikube addons enable ingress

# Set Docker environment to Minikube's Docker daemon
echo "--- Setting Docker environment to Minikube ---"
eval $(minikube -p minikube docker-env)

# Build all images into Minikube's Docker daemon
echo "--- Building Docker images ---"
docker build -t chat-auth:local services/auth
docker build -t chat-users:local services/users
docker build -t chat-messages:local services/messages
docker build -t chat-chat:local services/chat
docker build -t chat-web:local web
docker build -t chat-gateway:local gateway

# Deploy to Kubernetes
echo "--- Applying Kubernetes manifests ---"
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/mongo.yaml
kubectl apply -f k8s/redis.yaml
kubectl apply -f k8s/auth.yaml
kubectl apply -f k8s/users.yaml
kubectl apply -f k8s/messages.yaml
kubectl apply -f k8s/chat.yaml
kubectl apply -f k8s/web.yaml
kubectl apply -f k8s/gateway.yaml
kubectl apply -f k8s/ingress.yaml

echo "--- Deployment complete! ---"
echo "Run 'minikube tunnel' in a separate terminal to expose the application."

# Wait for Ingress IP assignment
echo "--- Waiting for Ingress IP ---"
ATTEMPTS=0
INGRESS_IP=""
while [ -z "$INGRESS_IP" ]; do
  if [ "$ATTEMPTS" -gt 30 ]; then
    echo "Error: Timed out waiting for Ingress IP address."
    exit 1
  fi
  INGRESS_IP=$(kubectl get ingress -n chat-app chat-gateway -o jsonpath='{.status.loadBalancer.ingress[0].ip}' 2>/dev/null)
  sleep 2
  ATTEMPTS=$((ATTEMPTS + 1))
done

echo "Ingress IP acquired: $INGRESS_IP"
echo "Then, add this line to your /etc/hosts file:"
echo "$INGRESS_IP chat.local"
echo "You can then access the application at: http://chat.local"

