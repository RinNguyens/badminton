# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a modern full-stack web application built with the Better-T-Stack template. It uses a monorepo architecture with Turborepo, combining Next.js frontend and Convex backend-as-a-service.

**Tech Stack:**
- **Frontend**: Next.js 16 with React 19, TypeScript, TailwindCSS v4, shadcn/ui components
- **Backend**: Convex (reactive backend-as-a-service)
- **Authentication**: Clerk integration
- **Build System**: Turborepo with pnpm workspaces
- **Package Manager**: pnpm 10.17.1

## Development Commands

### Setup and Installation
```bash
pnpm install                    # Install dependencies for all packages
pnpm run dev:setup             # Initial Convex project setup (one-time)
```

### Development
```bash
pnpm run dev                   # Start all applications (web + backend)
pnpm run dev:web               # Start only web app (port 3001)
pnpm run dev:server            # Start only Convex backend
```

### Build and Quality Checks
```bash
pnpm run build                 # Build all applications
pnpm run check-types           # TypeScript type checking across all packages
```

### Package-Specific Commands
```bash
# From root, using turbo:
turbo -F web dev              # Start web app only
turbo -F @badminton/backend dev # Start backend only

# Or navigate to specific package directories:
cd apps/web && pnpm run dev   # Web app development
cd packages/backend && pnpm run dev # Convex backend development
```

## Architecture

### Monorepo Structure
```
badminton/
├── apps/
│   └── web/                    # Next.js frontend application
├── packages/
│   └── backend/               # Convex backend package (@badminton/backend)
├── pnpm-workspace.yaml        # Workspace configuration with catalog deps
├── turbo.json                 # Turborepo task configuration
└── tsconfig.base.json         # Base TypeScript configuration
```

### Package Dependencies
- **Web app** depends on `@badminton/backend` (workspace dependency)
- **Shared dependencies** managed via pnpm catalog: `convex`, `typescript`, `@types/node`

### Convex Backend Architecture
- **Schema-first**: Database schema defined in `packages/backend/convex/schema.ts`
- **Function organization**: Separated by feature (e.g., `todos.ts`)
- **Auto-generation**: Types and functions generated in `_generated/` directory
- **Authentication**: Clerk integration via `auth.config.ts`

### Frontend Architecture
- **App Router**: Next.js 15 app router structure in `src/app/`
- **Components**: Reusable UI components in `src/components/ui/` (shadcn/ui)
- **Path aliases**: `@/*` maps to `./src/*`
- **Styling**: TailwindCSS v4 with PostCSS

## Development Workflow

### Environment Setup
1. **Convex Setup**: Run `pnpm run dev:setup` to create/configure Convex project
2. **Authentication**: Configure Clerk environment variables for auth functionality
3. **Environment files**:
   - `apps/web/.env` - Next.js environment variables
   - `packages/backend/.env.local` - Convex environment variables

### Database Schema Changes
1. Modify `packages/backend/convex/schema.ts`
2. Run `npx convex dev` to update backend with new schema
3. Types are auto-generated in `_generated/` directory

### Adding New Features
- **Backend functions**: Add to appropriate `convex/*.ts` files
- **Frontend pages**: Add to `src/app/` following app router conventions
- **Components**: Add reusable components to `src/components/`

## Configuration Files

### Key Configuration
- `turbo.json`: Turborepo task definitions and caching strategy
- `pnpm-workspace.yaml`: Workspace and catalog dependency configuration
- `tsconfig.base.json`: Strict TypeScript base configuration
- `apps/web/next.config.ts`: Next.js config with typed routes and React compiler
- `apps/web/components.json`: shadcn/ui configuration

### Development Features
- **React Compiler**: Enabled for performance optimization
- **Typed Routes**: Next.js typed routes enabled
- **Strict TypeScript**: All strictness options enabled
- **Hot Reload**: Available for both frontend and backend development

## Testing

No testing framework is currently configured. Consider adding:
- Unit tests with Jest/Vitest + React Testing Library
- E2E tests with Cypress or Playwright
- Integration tests for Convex functions

## Port Configuration

- **Web Application**: http://localhost:3001
- **Convex Backend**: Random port (managed by Convex CLI)

## Package Management Scripts

The workspace uses pnpm catalog dependencies for version consistency:
- `convex`: ^1.27.0
- `typescript`: ^5
- `@types/node`: ^20

Internal packages use workspace dependency linking for seamless development.