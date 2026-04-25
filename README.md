# TrendPulse

A full-stack trend analytics platform that tracks and visualizes trending topics with user authentication.

## Features
- JWT-based user authentication (login/register)
- Real-time trend data visualization with Recharts
- MongoDB-backed data storage
- REST API with Flask backend
- React + Vite single-page application

## Tech Stack
**Backend:** Python, Flask, Flask-JWT-Extended, PyMongo, Flask-CORS  
**Frontend:** React 18, Vite, React Router, Recharts  
**Database:** MongoDB  

## Setup

### Backend
```bash
cd backend
pip install -r requirements.txt
# Copy .env.example to .env and fill in your MongoDB URI
cp .env.example .env
python app.py
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
