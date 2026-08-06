# Learnova API Reference

Base URL: `http://localhost:5000/api`

All protected routes require:
```
Authorization: Bearer <accessToken>
```

---

## Auth

### POST `/auth/register`
**Body:**
```json
{ "name": "Jane Doe", "email": "jane@example.com", "password": "Secret123" }
```
**Response `201`:**
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "name": "Jane Doe", "email": "jane@example.com" },
    "tokens": { "accessToken": "...", "refreshToken": "..." }
  }
}
```

### POST `/auth/login`
**Body:** `{ "email": "...", "password": "..." }`
**Response `200`:** Same shape as register.

### POST `/auth/refresh`
**Body:** `{ "refreshToken": "..." }`
**Response `200`:** `{ "accessToken": "...", "refreshToken": "..." }`

### POST `/auth/logout` 🔒
**Response `200`:** `{ "success": true, "message": "Logged out successfully" }`

### GET `/auth/me` 🔒
**Response `200`:** `{ "success": true, "data": { user object } }`

---

## Documents

### POST `/documents/upload` 🔒
**Content-Type:** `multipart/form-data`
**Field:** `pdf` — PDF file (max 20MB)

**Response `201`:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "title": "My Notes",
    "status": "PROCESSING",
    "createdAt": "2024-01-01T00:00:00Z"
  },
  "message": "Document uploaded. Processing started in background."
}
```

### GET `/documents` 🔒
**Query:** `?page=1&limit=10`
**Response `200`:**
```json
{
  "success": true,
  "data": {
    "items": [...],
    "total": 5,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

### GET `/documents/:id` 🔒
Returns single document. Status will be `PROCESSING | READY | FAILED`.

### GET `/documents/:id/url` 🔒
Returns a 1-hour pre-signed S3 URL to download the PDF.

### DELETE `/documents/:id` 🔒
Deletes from S3, FAISS index, and DB. Cascades to chats and quizzes.

---

## Chats (RAG)

### POST `/chats` 🔒
**Body:** `{ "documentId": "uuid", "title": "Optional title" }`
**Note:** Document must have `status: READY`.

### GET `/chats` 🔒
Returns all user chats with document titles.

### GET `/chats/:chatId` 🔒
Returns chat with full message history.

### POST `/chats/:chatId/messages` 🔒
**Body:** `{ "question": "What is photosynthesis?" }`
**Response `200`:**
```json
{
  "success": true,
  "data": {
    "answer": "Photosynthesis is...",
    "sources": [
      { "content": "...", "chunkIndex": 3, "score": 0.92 }
    ]
  }
}
```

### DELETE `/chats/:chatId` 🔒
Deletes chat and all messages.

---

## Study Tools

### POST `/study/summary` 🔒
**Body:** `{ "documentId": "uuid", "format": "paragraph" | "bullets" }`

### POST `/study/flashcards` 🔒
**Body:** `{ "documentId": "uuid", "count": 10 }`
**Response `200`:**
```json
{
  "data": {
    "flashcards": [
      { "front": "What is mitosis?", "back": "Cell division process..." }
    ]
  }
}
```

### POST `/study/bullet-notes` 🔒
**Body:** `{ "documentId": "uuid" }`

### POST `/study/quiz/generate` 🔒
**Body:**
```json
{
  "documentId": "uuid",
  "type": "MCQ",
  "difficulty": "MEDIUM",
  "questionCount": 5
}
```
**Types:** `MCQ | FLASHCARD | TRUE_FALSE`
**Difficulties:** `EASY | MEDIUM | HARD`

### POST `/study/quiz/:quizId/submit` 🔒
**Body:**
```json
{
  "answers": [0, 2, 1, 3, 0],
  "timeTakenSecs": 120
}
```
**Response `200`:**
```json
{
  "data": {
    "score": 4,
    "total": 5,
    "percentage": 80,
    "gradedAnswers": [...]
  }
}
```

### GET `/study/quizzes` 🔒
All quizzes for the authenticated user.

### GET `/study/quiz-results` 🔒
All quiz results with scores.

---

## Analytics

### GET `/analytics/dashboard` 🔒
**Response `200`:**
```json
{
  "data": {
    "totalDocuments": 5,
    "totalChats": 12,
    "totalQuizzes": 8,
    "avgQuizScore": 74,
    "recentActivity": [
      { "type": "UPLOAD", "description": "Uploaded \"Biology Notes\"", "createdAt": "..." }
    ]
  }
}
```

---

## Error Responses

All errors follow:
```json
{
  "success": false,
  "message": "Human-readable error message",
  "errors": {
    "email": ["Invalid email address"]
  }
}
```

| Status | Meaning |
|--------|---------|
| 400 | Validation error |
| 401 | Missing/invalid token |
| 403 | Forbidden (not your resource) |
| 404 | Resource not found |
| 409 | Conflict (duplicate email) |
| 429 | Rate limited |
| 500 | Internal server error |
| 503 | Ollama unavailable |
