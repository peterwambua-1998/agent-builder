# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a NestJS monorepo implementing a microservices architecture with the following services:

- **api-gateway** (port 3000): Main HTTP entry point, routes requests to microservices
- **auth** (port 3001): Authentication service using JWT, communicates via TCP
- **users** (port 3002): User management microservice  
- **agents** (port 3000): Additional microservice
- **libs/common**: Shared DTOs, interfaces, and utilities

## Essential Commands

### Development
```bash
# Start all services in development mode
npm run start:dev

# Start specific service
npm run start:dev <service-name>  # e.g., npm run start:dev auth

# Build all applications
npm run build

# Build specific service
npm run build <service-name>
```

### Code Quality
```bash
# Lint all TypeScript files
npm run lint

# Format code with Prettier
npm run format
```

### Testing
```bash
# Run all unit tests
npm run test

# Run tests for specific service
npm run test <service-name>

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:cov

# Run e2e tests
npm run test:e2e
```

## Architecture Patterns

### Service Communication
- API Gateway uses HTTP to communicate with clients
- Internal services communicate via TCP transport using NestJS microservices
- Auth service validates JWT tokens for protected routes
- Shared DTOs and interfaces are in `libs/common`

### Database
- Uses Sequelize ORM with PostgreSQL
- User model defined in `apps/auth/src/models/user.model.ts`
- Database module in `apps/auth/src/database/database.module.ts`

### Authentication Flow
1. Clients send requests to API Gateway
2. Gateway forwards auth requests to Auth service via TCP
3. JWT tokens are validated using Passport JWT strategy
4. Protected routes use `JwtAuthGuard` in API Gateway

### Module Structure
Each service follows standard NestJS patterns:
- `*.module.ts` - Module definition
- `*.controller.ts` - HTTP/TCP endpoints
- `*.service.ts` - Business logic
- `main.ts` - Service bootstrap with microservice configuration

## Key Files
- `nest-cli.json`: Monorepo configuration
- `apps/api-gateway/src/guards/jwt-auth.guard.ts`: JWT authentication guard
- `libs/common/dto/`: Shared DTOs for service communication
- `libs/common/interfaces/`: Shared TypeScript interfaces