# RAG - FE

## Features

- **AI-Powered Chat**: Real-time streaming responses with Server-Sent Events (SSE)
- **RAG (Retrieval-Augmented Generation)**: Query documents with AI-enhanced context
- **Document Management**: Upload, view, and delete documents
- **Dual Storage Mode**:
- Local storage for unauthenticated users
- Server-side storage for authenticated users
- **Authentication**: User registration and login with JWT tokens
- **Modern UI**: Built with shadcn/ui components and Tailwind CSS v4
- **Type Safety**: Full Zod validation for all API contracts
- **State Management**: Zustand stores with persistence and DevTools


## Installation

```bash

# Install dependencies

bun install

```

## Development Commands

```bash

# Start development server (port 3000 with proxy to backend:8000)
bun dev

# Build for production (without type checking)
bun run build

# Build with type checking
bun run build:check

# Lint code
bun run lint

# Preview production build
bun run preview

# Add new package
bun add <package-name>
```

## Architecture Overview

### State Management

The app uses **Zustand** with three main stores:

1. **`authStore`**: Manages authentication (token, user), login/logout, syncs with localStorage
2. **`chatStore`**: Manages chat sessions with dual-mode storage:
      - Local chats (prefixed `local-`) for unauthenticated users
      - Server chats for authenticated users
3. **`documentStore`**: Manages document operations and viewer state

### API Communication

- **`apiClient`**: Generic API client with auth injection, error handling, and optional Zod validation
- **`chatService`**: Dedicated service for chat operations with full Zod validation

- **`useStreaming`**: Hook for SSE streaming (RAG queries and search) with 60fps updates

### Backend API Endpoints

The Vite dev server proxies `/api/*` to the FastAPI backend:

**Authentication:**

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

**Chat Sessions (authenticated):**

- `GET /api/chat/sessions` - List sessions

- `POST /api/chat/sessions` - Create session
- `GET /api/chat/sessions/:id` - Get session with messages
- `PUT /api/chat/sessions/:id` - Update session
- `DELETE /api/chat/sessions/:id` - Delete session
- `POST /api/chat/sessions/:id/messages` - Add message

**RAG/Search:**

- `POST /api/chat` - RAG query with streaming (SSE)
- `POST /api/search` - Regular search without RAG (SSE)

**Documents:**

- `GET /api/documents` - List documents
- `POST /api/documents/upload` - Upload document (requires auth)
- `DELETE /api/documents/:id` - Delete document (requires auth)

## Key Features

### Streaming Responses

The app uses Server-Sent Events (SSE) for real-time streaming:

- RAG queries stream with document sources and content
- Regular search streams content only
- 60fps updates via `requestAnimationFrame`
- Abort/cancel support mid-stream
