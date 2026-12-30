# GATE Tracker 🎯

**An AI-powered GATE preparation and progress tracking platform.**

GATE Tracker is a full-stack web application designed to help students organize their GATE preparation, monitor study progress, identify recurring mistakes, and improve their performance through AI-powered assistance.

The platform combines study planning, performance analytics, mistake tracking, and Gemini AI integration in one dashboard.

## ✨ Features

### 📚 Study Progress Tracking
- Track preparation progress across GATE subjects and topics.
- Mark topics as completed and monitor syllabus coverage.
- Maintain daily study logs and track study hours.

### 📊 Performance Analytics
- Monitor study consistency and progress.
- Record mock test scores.
- Analyze performance over time.

### 📝 Mistake Book
- Maintain a centralized record of mistakes.
- Review incorrect answers and identify weak areas.
- Use AI-powered analysis to identify recurring patterns and suggest improvements.

### 🤖 Gemini AI Assistant
- AI-powered doubt-solving chatbot.
- Get explanations of technical concepts.
- Receive personalized insights based on recorded mistakes.
- Generate suggestions to improve preparation strategies.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT, bcrypt |
| AI Integration | Google Gemini API |
| Version Control | Git, GitHub |

## 🏗️ Project Architecture

```text
gate-tracker/
│
├── src/
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
│
├── .github/
├── schema.sql
├── server.js
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .env.example
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

Make sure you have installed:

- Node.js (v20.6 or later)
- npm
- PostgreSQL
- Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/likithha/gate-tracker.git
```

### 2. Navigate to the project directory

```bash
cd gate-tracker
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

```env
DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/gate
JWT_SECRET=your_secure_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash
```

Replace the placeholder values with your own credentials.

**Never commit your `.env` file or expose your API keys.**

### 5. Create the PostgreSQL database

Open PostgreSQL and execute:

```sql
CREATE DATABASE gate;
```

The application initializes its database schema using `schema.sql` when the backend starts.

### 6. Build the frontend

```bash
npm run build
```

### 7. Start the backend

```bash
npm run server
```

Open the application at:

```text
http://localhost:3000
```

## 🔐 Security

- JWT-based authentication.
- Password hashing using bcrypt.
- Environment variables for sensitive credentials.
- Database-backed user and study data.

## 🚀 Future Enhancements

- Advanced study analytics and visualizations.
- Personalized AI-generated study plans.
- Intelligent mistake classification and recommendations.
- Mock test performance predictions.
- Automated revision scheduling.
- Enhanced preparation insights and progress reports.

## 👩‍💻 Developer

**Likitha Harish**

Computer Science Engineering

GitHub: [@likithha](https://github.com/likithha)

---

*Built to make GATE preparation more structured, measurable, and intelligent.*
