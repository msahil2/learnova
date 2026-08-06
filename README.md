# 🎓 Learnova — AI-Powered Smart Study Platform

A full-stack AI study assistant that lets students upload PDF notes and interact with them using natural language. Built with RAG (Retrieval-Augmented Generation) pipeline using local LLM.

## Features
- 📄 Upload PDF notes and chat with them using AI
- 🔍 Semantic + keyword hybrid search across documents
- 🧠 Auto-generate MCQ quizzes with difficulty levels
- ⚡ Interactive flashcards with flip animation
- 📝 AI-powered summaries and bullet notes
- 📊 Progress tracking and analytics dashboard
- 🔔 Real-time processing updates via Server-Sent Events
- 🌙 Dark mode + PWA support + Keyboard shortcuts

## Tech Stack
React · TypeScript · Node.js · Express · PostgreSQL · Prisma · Ollama · FAISS · Docker · Supabase · JWT · Tailwind CSS · GitHub Actions

## Quick Start
```bash
# Terminal 1 - AI
ollama serve

# Terminal 2 - Database + Backend
docker compose -f docker-compose.dev.yml up -d
cd backend && npm install && npm run dev

# Terminal 3 - Frontend
cd frontend && npm install && npm run dev
```

Open http://localhost:5173

Login: demo@learnova.dev / password123

## Architecture
- Frontend: React + TypeScript + Vite + Tailwind CSS
- Backend: Node.js + Express + TypeScript
- Database: PostgreSQL + Prisma ORM
- AI: Ollama (local LLM) + FAISS vector store
- Storage: Supabase Storage
- DevOps: Docker + GitHub Actions