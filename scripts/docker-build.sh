#!/bin/bash

# Docker build script for Trustana Product Explorer
set -e

# Configuration
IMAGE_NAME="trustana-product-explorer"
TAG=${1:-latest}
FULL_IMAGE_NAME="${IMAGE_NAME}:${TAG}"

echo "🚀 Building Trustana Product Explorer Docker image..."
echo "Image: $FULL_IMAGE_NAME"
echo

# Build the Docker image
echo "📦 Building Docker image..."
docker build -t "$FULL_IMAGE_NAME" .

echo "✅ Docker image built successfully!"
echo "📊 Image details:"
docker images | grep "$IMAGE_NAME"

echo
echo "🎯 To run the container:"
echo "docker run -p 3000:3000 $FULL_IMAGE_NAME"
echo
echo "🎯 To run with docker-compose:"
echo "docker-compose up -d"
echo
echo "🎯 For production with nginx:"
echo "docker-compose --profile production up -d"