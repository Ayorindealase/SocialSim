# SocialSim Complete Web App Build Prompt

You are an expert full-stack developer. Your task is to build the complete SocialSim Docker containerized web application from scratch. Follow these instructions exactly.

## PROJECT SPECIFICATION

**Project Name:** SocialSim - AI Flight Simulator for Real-Life Social Situations  
**Purpose:** Web app for autistic adults to practice social skills with AI  
**Type:** Full-stack application with Node.js backend and containerization  
**Timeline:** Build complete working system  

## PHASE 1: CREATE PROJECT STRUCTURE

Create the following directory structure:
socialsim/
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   └── database.js
│   ├── routes/
│   │   ├── api.js
│   │   └── voice.js
│   ├── services/
│   │   ├── voiceService.js
│   │   ├── scenarioService.js
│   │   ├── feedbackService.js
│   │   └── contentSafety.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── validation.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Session.js
│   │   └── Scenario.js
│   └── utils/
│       ├── logger.js
│       └── validators.js
├── migrations/
│   ├── 001_initial_schema.sql
│   └── 002_add_sessions.sql
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── infra/
│   ├── nginx.conf
│   ├── prometheus.yml
│   ├── init-db.sql
│   └── grafana/
│       └── provisioning/
├── .github/
│   └── workflows/
│       └── deploy.yml
├── docker-compose.yml
├── docker-compose.prod.yml
├── Dockerfile
├── .dockerignore
├── .env.example
├── .gitignore
├── Makefile
├── README.md
├── GIT_WORKFLOW.md
├── IMPLEMENTATION.md
├── package.json
└── package-lock.json