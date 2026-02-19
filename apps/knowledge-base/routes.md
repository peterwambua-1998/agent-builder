# Knowledge Base Service Routes

## Service Information
- **Service Name**: Knowledge Base Service
- **Port**: 3005 
- **Transport**: TCP (Microservice)
- **Base URL**: Via API Gateway at `/knowledgeBase`

---

## TCP Message Patterns (Microservice Communication)

### Document Processing
| Pattern | Purpose | Parameters |
|---------|---------|------------|
| `knowledgeBase.document.fromFile` | Process uploaded files | `files`, `userId`, `title` |
| `knowledgeBase.document.fromWeb` | Process web URLs | `webDto`, `userId` |
| `knowledgeBase.document.fromText` | Process raw text | `textDto`, `userId` |
| `knowledgeBase.document.fromImage` | Process image files (OCR) | `images`, `userId`, `title` |
| `knowledgeBase.document.fromVideo` | Process video files (transcription) | `videos`, `userId`, `title` |
| `knowledgeBase.document.fromAudio` | Process audio files (transcription) | `audio`, `userId`, `title` |

### Document Queue Management
| Pattern | Purpose | Parameters |
|---------|---------|------------|
| `knowledgeBase.documentQueue.add` | Add job to processing queue | `jobName`, `path`, `name`, `mimetype`, `userId`, `dataSourceId` |

### Search & Query
| Pattern | Purpose | Parameters |
|---------|---------|------------|
| `knowledgeBase.query` | Semantic search in vector store | `query`, `userId` |
| `knowledgeBase.documents.query` | Query documents by criteria | `userId`, `fileId`, `projectId` |

### Data Source Management  
| Pattern | Purpose | Parameters |
|---------|---------|------------|
| `knoweledgeBase.create.dataSource` | Create new data source | `userId`, `projectId`, `title`, `fileId?`, `pageToken?`, `lastRevisionId?` |
| `knowledgeBase.update.datasource` | Update data source status | `id`, `status` |
| `knowledgeBase.user.documents` | Get user's data sources | `userId` |
| `knowledgeBase.documents.findByPk` | Get data source by ID | `id` |



---

## HTTP Endpoints (Direct Service Access)

### Google Drive Routes
| Method | Path | Purpose | Auth Required |
|--------|------|---------|---------------|
| `GET` | `/authorize/:projectId` | Get Google Drive authorization URL | Yes |
| `GET` | `/auth/callback` | Handle OAuth callback | No |
| `GET` | `/status/:projectId` | Check Drive authorization status | Yes |
| `POST` | `/revoke/:projectId` | Revoke Drive access | Yes |
| `GET` | `/files/:projectId` | List available Drive files | Yes + Drive Auth |
| `POST` | `/download/:projectId/:fileId` | Download specific Drive file | Yes + Drive Auth |
| `POST` | `/webhook/:projectId` | Receive Google Drive webhooks | No |

---

## API Gateway Routes (Client Access)

### Document Processing
| Method | Path | Purpose | Body/Query |
|--------|------|---------|------------|
| `POST` | `/knowledgeBase/text` | Submit text for processing | `{title, text}` |
| `POST` | `/knowledgeBase/web` | Submit URLs for processing | `{title, urls[]}` |
| `POST` | `/knowledgeBase/documents` | Upload documents (PDF, DOCX, etc.) | `files`, `{title}` |
| `POST` | `/knowledgeBase/images` | Upload images for OCR | `images`, `{title}` |
| `POST` | `/knowledgeBase/audio` | Upload audio for transcription | `audio`, `{title}` |
| `POST` | `/knowledgeBase/videos` | Upload videos for transcription | `videos`, `{title}` |

### Utility & Search
| Method | Path | Purpose | Body/Query |
|--------|------|---------|------------|
| `POST` | `/knowledgeBase/extract-link-tags` | Extract links from webpage | `{url}` |
| `GET` | `/knowledgeBase/query` | Search knowledge base | `?q=search_term` |
| `GET` | `/knowledgeBase/query-documents` | Query documents by criteria | `?q=query_params` |


### Data Source Management
| Method | Path | Purpose | Body |
|--------|------|---------|------|
| `POST` | `/knowledgeBase/datasource` | Create data source | `{projectId, title, fileId?, pageToken?, lastRevisionId?}` |
| `GET` | `/knowledgeBase/datasources` | Get user's data sources | None |
| `GET` | `/knowledgeBase/datasource/:id` | Get specific data source | None |
| `POST` | `/knowledgeBase/datasource/:id/status` | Update data source status | `{status}` |

---

## Authentication & Guards

### JWT Auth Guard
- **Applied to**: All API Gateway routes except webhooks
- **Purpose**: Validates user authentication
- **Provides**: `userId` from JWT token

### Drive Auth Guard  
- **Applied to**: Drive file operations
- **Purpose**: Validates Google Drive authorization
- **Provides**: Valid Drive API tokens
- **Routes**: 
  - `/knowledgeBase/drive/files/:projectId`
  - `/knowledgeBase/drive/download/:projectId/:fileId`

---

## Supported File Types

### Documents
- PDF (`.pdf`)
- Microsoft Word (`.doc`, `.docx`) 
- Microsoft PowerPoint (`.ppt`, `.pptx`)
- CSV (`.csv`)
- Excel (`.xls`, `.xlsx`)
- Text (`.txt`)

### Media Files
- **Images**: JPEG, PNG, GIF, WebP (OCR processing)
- **Audio**: MP3, WAV (transcription)
- **Video**: MP4, AVI, MOV (transcription)

### Google Drive Files
- Google Docs (exported as DOCX)
- Google Sheets (exported as XLSX)
- Google Slides (exported as PPTX)
- Regular files (PDF, Office docs, etc.)

---

## Queue System

### Document Processing Queue
- **Queue Name**: `document-queue`
- **Jobs**: 
  - `fromFile` - Process uploaded files
  - `fromWeb` - Process web content
  - `fromText` - Process text input
  - `fromImage` - OCR processing
  - `fromVideo` - Video transcription
  - `fromAudio` - Audio transcription
- **Concurrency**: 2 workers

### Drive Processing Queue
- **Queue Name**: `drive`
- **Jobs**:
  - Process Google Drive file changes
  - Handle webhook notifications
- **Worker**: `DriveProcessor`

---

## Vector Search

### Embedding Service
- **Provider**: HuggingFace Inference API
- **Model**: Sentence transformers
- **Storage**: PostgreSQL with pgvector
- **Search**: Cosine similarity (top 5 results)

### Chunking Strategy
- **Method**: Recursive character text splitter
- **Chunk Size**: 100 characters
- **Overlap**: 0 characters
- **Metadata**: userId, sourceId, documentId

---

## Database Models

### DataSource
- Primary data source entity
- Tracks processing status
- Links to user and project
- Contains Google Drive metadata

### DataSourceDocument  
- Individual documents within data source
- Supports multiple content types
- Foreign key to DataSource

### Token
- OAuth tokens for Google Drive
- User and project scoped
- Automatic refresh handling

### PageToken
- Google Drive sync tokens
- Change detection
- User and project scoped

### DriveChannel
- Webhook channel information
- Expiration tracking
- Resource monitoring