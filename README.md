# Trustana Product Explorer

A modern, high-performance web application for exploring, filtering, and managing product data. Built with Next.js 15, React 19, and TypeScript for large product catalogs.

## Quick Start

### Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000
```

### Production Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

### Testing

```bash
# Install browser dependencies
npm run e2e:install

# Run E2E tests (requires app running on port 3000)
npm run test:e2e
```

### Docker Deployment

```bash
# Build container image
docker build -t trustana-product-explorer .

# Run container
docker run -p 3000:3000 trustana-product-explorer

# Or use docker-compose
docker-compose up -d
```

### Optimization Strategies

- **Lazy Loading**: Attributes loaded on-demand via search queries
- **Debounced Input**: Prevents excessive API calls during user interaction
- **Virtual Scrolling**: Available for large datasets (currently using pagination)
- **Bundle Optimization**: Tree-shaking and code splitting for minimal load times

### Data Flow

1. **User Interaction** - Filter state updates in providers
2. **State Changes** - URL synchronization for shareability
3. **API Queries** - React Query with intelligent caching
4. **Results Rendering** - Optimized table with virtual capabilities

### Key Components

- **FilterBuilder**: Dynamic filter rule creation with type-aware inputs
- **ProductTable**: High-performance table with sorting and column management
- **AttributeSearch**: Lazy-loaded attribute discovery with pagination
- **SavedViews**: Local storage-based view persistence
- **ErrorBoundaries**: Graceful error handling throughout the application

### API Integration

- **POST /api/products**: Query products with complex filters and pagination
- **POST /api/attributes**: Search and retrieve attribute metadata
- **GET /api/health**: Container health monitoring endpoint

### Quality Assurance

```bash
# Run all quality checks
npm run quality

# Individual checks
npm run type-check    # TypeScript compilation
npm run lint         # ESLint analysis
npm run format:check # Prettier formatting
```

## Container Deployment

### Docker Features

- **Multi-stage build** for optimal image size
- **Non-root user** execution for security
- **Health checks** for container monitoring
- **Next.js standalone** output for production efficiency

### Production Deployment

```bash
# Production with nginx reverse proxy
docker-compose --profile production up -d

# Health check endpoint
curl http://localhost:3000/api/health
```

## Monitoring & Observability

### Built-in Metrics

- **Core Web Vitals**: FCP, LCP, CLS tracking
- **Performance Monitoring**: Long task detection and measurement
- **Error Tracking**: Automatic error logging and reporting
- **Request Tracing**: API call monitoring and optimization

### Health Monitoring

- Container health checks via `/api/health` endpoint
- Uptime tracking and environment status
- Process monitoring and resource usage
