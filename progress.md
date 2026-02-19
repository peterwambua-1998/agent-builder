# Web Trigger Implementation Progress

**Date:** 2025-11-27  
**Status:** ✅ COMPLETE - Web Trigger Backend & Frontend Integration  
**Port Configuration:** Agents API running on port 3007

---

## 📋 Overview

Implemented a complete **Web Trigger** feature that allows external websites to embed a chat widget powered by Koden bot workflows. The widget communicates with the backend API to execute workflows and display responses in real-time.

---

## 🏗️ Architecture

### System Components

```
External Website
    ↓
    └─→ Loads embed.js from Backend
          ↓
          └─→ http://localhost:3007/agents/{agentId}/embed.js
                ↓
                Creates Chat Widget (DOM + Styles)
                ↓
                Communicates via REST API to port 3007
                    ├─ POST /web-session (create session)
                    ├─ POST /web-message (send message)
                    ├─ GET /web-session/{sessionId}/messages (load history)
                    └─ POST /web-session/{sessionId}/close (close session)
                          ↓
                          Backend Workflow Execution Service
                          ├─ Load workflow definition
                          ├─ Find web trigger node
                          ├─ Process wrapper nodes
                          ├─ Execute component nodes
                          ├─ Store messages in DB
                          └─ Return bot response
                                  ↓
                          Widget displays response
```

---

## 📁 Files Created/Modified

### Backend Changes

#### 1. **Web Trigger Controller** 
**File:** `/koden-backend/apps/agents/src/web-trigger/web-trigger.controller.ts`

**Changes:**
- Added `@Get(':agentId/embed.js')` endpoint to serve the embed script
- Reads `embed.js` from frontend directory: `/koden-front/embed.js`
- Dynamically injects `agentId` into the script before returning
- Sets CORS headers: `Access-Control-Allow-Origin: *`
- Sets Content-Type: `application/javascript`
- Added error handling for missing files

**Key Implementation:**
```typescript
@Get(':agentId/embed.js')
async getEmbedScript(
  @Param('agentId') agentId: string,
  @Res() res: Response,
) {
  try {
    const embedPath = require('path').join(
      __dirname,
      '../../../../koden-front/embed.js',
    );
    
    const embedScript = require('fs').readFileSync(embedPath, 'utf-8');
    
    // Replace agentId placeholder
    const populatedScript = embedScript.replace(
      "const agentId = scriptTag?.dataset.agentId || '';",
      `const agentId = '${agentId}';`,
    );

    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(populatedScript);
  } catch (error) {
    throw new HttpException(
      'Failed to load embed script',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
```

#### 2. **Web Trigger Service**
**File:** `/koden-backend/apps/agents/src/web-trigger/web-trigger.service.ts`

**Features:**
- Session management (create, retrieve, update, close)
- Domain/origin tracking for security
- Session expiration (30 minutes default)
- Message storage (user & bot messages)
- Session persistence to database

**Key Methods:**
- `createSession(agentId, domain)` - Create new web session
- `getSession(sessionId)` - Retrieve session
- `addMessage(sessionId, message, role)` - Store message
- `getMessages(sessionId)` - Retrieve session messages
- `closeSession(sessionId)` - End session

#### 3. **Web Workflow Execution Service**
**File:** `/koden-backend/apps/agents/src/web-trigger/services/web-workflow-execution.service.ts`

**Purpose:** Execute workflows triggered from the web widget (identical to ChatInterface logic)

**Implementation:**
- Load workflow definition by agentId
- Find web trigger node in workflow
- Process wrapper nodes (conditionals, loops)
- Execute component nodes sequentially
- Handle all component types:
  - ✅ Text messages
  - ✅ Buttons
  - ✅ Forms
  - ✅ Text/Email/Phone/Date inputs
  - ✅ Images & Videos
  - ✅ AI responses
  - ✅ System components

**Workflow Processing Logic:**
```typescript
executeWorkflow(workflow, userMessage, variables) {
  1. Find web trigger node
  2. Get connected nodes
  3. For each node:
     a. Check if wrapper (conditional/loop)
        - Process conditions
        - Execute branches
     b. Check if component
        - Execute component logic
        - Store response
     c. Handle component outputs
        - Continue to next nodes
  4. Return all bot messages
  5. Store session variables
}
```

#### 4. **Web Trigger DTO**
**File:** `/koden-backend/apps/agents/src/dto/web-trigger.dto.ts`

**Data Transfer Objects:**
```typescript
WebMessageDto {
  sessionId: string;
  message: string;
  agentId: string;
}

WebTriggerConfigDto {
  agentId: string;
  domain: string;
  title?: string;
  color?: string;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

WebSessionDto {
  sessionId: string;
  agentId: string;
  domain: string;
  createdAt: Date;
  expiresAt: Date;
  variables?: Record<string, any>;
}
```

#### 5. **Web Session Model (Sequelize)**
**File:** `/koden-backend/apps/agents/src/models/web-session.model.ts`

**Schema (Converted from Mongoose to Sequelize):**
```typescript
WebSession {
  id: UUID (primary key)
  agentId: UUID
  sessionId: string (unique)
  domain: string
  messages: JSON array
  variables: JSON object
  expiresAt: Date
  status: 'active' | 'completed' | 'expired'
  createdAt: Date
  updatedAt: Date
}
```

**Indexes:**
- `sessionId` (unique) - Fast session lookup
- `agentId` - Find agent sessions
- `expiresAt` - Cleanup expired sessions

---

### Frontend Changes

#### 1. **Embed Script**
**File:** `/koden-front/embed.js`

**Location:** Root of frontend directory  
**API Configuration:** `http://localhost:3007/agents` (port 3007)

**Features:**
- ✅ Self-initializing IIFE (Immediately Invoked Function Expression)
- ✅ Session persistence (localStorage)
- ✅ Widget positioning (bottom-right, bottom-left, top-right, top-left)
- ✅ Customizable styling (color, title)
- ✅ Responsive design (mobile-friendly)
- ✅ XSS protection (HTML escaping)
- ✅ CORS-enabled

**Widget Functionality:**
```javascript
1. On Load:
   - Restore session from localStorage if valid
   - Create widget DOM structure
   - Inject CSS styles
   - Initialize session or load existing

2. Create Session:
   POST http://localhost:3007/agents/{agentId}/web-session
   Response: { sessionId, expiresAt, domain }
   Storage: localStorage[`koden_session_{agentId}`]

3. Send Message:
   POST http://localhost:3007/agents/{agentId}/web-message
   Payload: { sessionId, message, agentId }
   Response: { messages[], variables, isWaiting, waitingFor }

4. Display Response:
   - Parse message type (text, buttons, form, input, image, video, AI)
   - Render appropriately in widget
   - Handle user interactions
   - Send follow-up messages

5. Session Management:
   - 30-minute expiration
   - Auto-refresh on page visibility
   - Close on widget close
   - Clean localStorage on cleanup
```

**Widget UI Components:**
- Header (title, minimize, close buttons)
- Messages container (auto-scrolling, timestamps)
- Input field (auto-resize textarea)
- Send button
- Typing indicator
- Empty state
- Error messages
- Responsive buttons
- Forms with validation
- Custom input fields
- Image/Video display

**CSS Features:**
- Fixed positioning with customizable corners
- Minimizable state
- Color customization
- Mobile responsive (100vw on small screens)
- Smooth animations
- Custom scrollbar styling
- Dark/light mode ready

**Public API:**
```javascript
window.KodenWidget = {
  sessionId(),           // Get current session ID
  isMinimized(),         // Check minimize state
  sendMessage(msg),      // Programmatically send message
  close(),               // Close widget
  toggleMinimize(),      // Toggle minimize state
}
```

---

## 🔄 API Endpoints

### 1. **Serve Embed Script**
```
GET /agents/:agentId/embed.js

Response: 200 OK
Content-Type: application/javascript
Access-Control-Allow-Origin: *

Body: JavaScript code with:
- agentId injected
- API_BASE = http://localhost:3007/agents
- All widget functionality
```

**Example:**
```bash
curl http://localhost:3007/agents/6fb632f4-cea3-4c5d-93d0-29293e5f1db6/embed.js
```

### 2. **Create Web Session**
```
POST /agents/:agentId/web-session

Request:
{
  "domain": "example.com"
}

Response: 201 Created
{
  "sessionId": "uuid",
  "agentId": "uuid",
  "domain": "example.com",
  "createdAt": "2025-11-27T...",
  "expiresAt": "2025-11-27T..."
}
```

### 3. **Send Web Message**
```
POST /agents/:agentId/web-message

Request:
{
  "sessionId": "uuid",
  "message": "user input",
  "agentId": "uuid"
}

Response: 200 OK
{
  "messages": [
    {
      "type": "text",
      "role": "bot",
      "content": "response text",
      "timestamp": "2025-11-27T..."
    },
    {
      "type": "buttons",
      "role": "bot",
      "content": {
        "buttons": [
          { "id": "1", "text": "Option 1" },
          { "id": "2", "text": "Option 2" }
        ]
      }
    }
  ],
  "isWaiting": true,
  "waitingFor": "button",
  "variables": { "user_name": "John" }
}
```

### 4. **Get Session Messages**
```
GET /agents/:agentId/web-session/:sessionId/messages

Response: 200 OK
{
  "messages": [
    {
      "id": "uuid",
      "sessionId": "uuid",
      "role": "user",
      "content": "message text",
      "type": "text",
      "timestamp": "2025-11-27T..."
    },
    {
      "id": "uuid",
      "sessionId": "uuid",
      "role": "bot",
      "content": "response text",
      "type": "text",
      "timestamp": "2025-11-27T..."
    }
  ]
}
```

### 5. **Close Web Session**
```
POST /agents/:agentId/web-session/:sessionId/close

Request:
{
  "status": "completed"
}

Response: 200 OK
{
  "success": true,
  "message": "Session closed"
}
```

---

## 🔄 Data Flow

```
1. External Website
   └─ Includes: <script src="http://localhost:3007/agents/{agentId}/embed.js"></script>

2. Browser Request
   GET http://localhost:3007/agents/{agentId}/embed.js

3. Backend Processing
   └─ Read /koden-front/embed.js
   └─ Replace agentId placeholder
   └─ Set CORS headers
   └─ Send JavaScript response

4. Widget Initialization
   └─ Create widget DOM
   └─ Inject CSS styles
   └─ Create or restore session

5. Create Session
   POST http://localhost:3007/agents/{agentId}/web-session
   └─ Backend creates session in DB
   └─ Return sessionId
   └─ Widget saves to localStorage

6. User Sends Message
   POST http://localhost:3007/agents/{agentId}/web-message
   └─ Backend executes workflow
   └─ Returns bot response(s)

7. Widget Renders Response
   └─ Display messages
   └─ Handle user interactions
   └─ Send follow-up messages
```

---

## ✅ Implemented Features

### Backend Features
- ✅ Embed script serving with agentId injection
- ✅ Web session creation & management
- ✅ Message storage (user & bot)
- ✅ Session expiration (30 minutes)
- ✅ Workflow execution (same as ChatInterface)
- ✅ Component processing (all types)
- ✅ Variable tracking
- ✅ CORS support
- ✅ Error handling
- ✅ Database persistence (Sequelize)

### Frontend Features
- ✅ Embed script (IIFE pattern)
- ✅ Chat widget UI
- ✅ Session management
- ✅ Message display with timestamps
- ✅ Auto-scrolling
- ✅ Message types: text, buttons, forms, inputs, images, videos, AI
- ✅ Typing indicator
- ✅ Error display
- ✅ Position customization (4 corners)
- ✅ Color customization
- ✅ Minimize/close functionality
- ✅ Responsive design
- ✅ XSS protection
- ✅ Public API
- ✅ Session persistence (localStorage)
- ✅ Mobile optimization

---

## 🔧 Configuration

**Backend Port:** 3007  
**Frontend Embed Script Location:** `/koden-front/embed.js`  
**API Base URL:** `http://localhost:3007/agents`

---

## 📝 Usage Example

```html
<!DOCTYPE html>
<html>
<body>
    <h1>Welcome!</h1>
    
    <!-- Add Koden Widget -->
    <script 
      src="http://localhost:3007/agents/YOUR_AGENT_ID/embed.js"
      data-position="bottom-right"
      data-color="#3b82f6"
      data-title="Chat with us"
      async
    ></script>
</body>
</html>
```

---

## 🔒 Security Features

- ✅ CORS Enabled
- ✅ XSS Protection (HTML escaping)
- ✅ Domain Tracking
- ✅ Session Validation
- ✅ Session Expiration
- ✅ API Validation (DTOs)

---

## 🚀 Status

**✅ Complete and Ready for Testing**

All components implemented:
- Backend API endpoints
- Frontend embed script
- Workflow execution service
- Session management
- Database persistence
- Error handling
- Security features

