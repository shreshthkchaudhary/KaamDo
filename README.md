# KaamDo — Hyperlocal Task Marketplace

A full-stack hyperlocal task marketplace where users post tasks, nearby workers bid, and AI powers classification, pricing, and matching.

🌐 **Live Application**: [https://kaamdo.onrender.com](https://kaamdo.onrender.com)  
⚡ **Cloud Database**: Managed Serverless PostgreSQL on Neon Cloud  
🛡️ **Admin Panel**: [https://kaamdo.onrender.com/admin](https://kaamdo.onrender.com/admin)

![KaamDo](https://img.shields.io/badge/KaamDo-Hyperlocal_Marketplace-1a5c38?style=for-the-badge)
![Python](https://img.shields.io/badge/Python-Flask-blue?style=flat-square)
![React](https://img.shields.io/badge/React-Vite-61DAFB?style=flat-square)
![Database](https://img.shields.io/badge/PostgreSQL-Neon_Cloud-00E599?style=flat-square)
![Realtime](https://img.shields.io/badge/Socket.IO-Realtime_Bids-yellow?style=flat-square)
![AI](https://img.shields.io/badge/AI-scikit--learn-orange?style=flat-square)

---

## 🔑 Demo Accounts for Evaluation

You can use these pre-seeded accounts to test all user roles across the platform:

| Role | Email | Password | Permissions & Features |
| :--- | :--- | :--- | :--- |
| **🛡️ Admin** | `admin@kaamdo.com` | `admin123` | Full Admin Control Center, user moderation, role switching, task deletion, escrow tracking |
| **📝 Poster** | `rahul@test.com` | `password123` | Create tasks with AI classification & price suggestion, review bids, accept bids |
| **🛠️ Worker** | `worker@test.com` | `password123` | Map discovery, filter jobs by radius, match score calculation, place bids, worker dashboard |

---

## 📸 Application Previews

### 1. Landing & Hyperlocal Task Discovery
| Landing Page Hero | Hyperlocal Map & Task Feed |
| :---: | :---: |
| ![Landing Page](docs/screenshots/01-landing-page.png) | ![Map & Task Feed](docs/screenshots/02-map-task-feed.png) |
| *Modern landing page with role-based routing* | *Leaflet map with radius filter & live distance calculations* |

### 2. AI-Powered Workflow & Real-Time Bidding
| AI Classification & Price Suggestion | Real-Time Bidding & Match Scoring |
| :---: | :---: |
| ![AI Task Creation](docs/screenshots/03-ai-task-creation.png) | ![Worker Bidding](docs/screenshots/04-worker-bidding-match-score.png) |
| *TF-IDF category detection + RandomForest price envelope* | *Multi-factor worker match score calculation (58.5%)* |

### 3. Escrow Security & Mutual Ratings
| Simulated Escrow Payment Lock | 5-Star Mutual Rating System |
| :---: | :---: |
| ![Escrow Lock](docs/screenshots/05-escrow-payment-lock.png) | ![Rating & Review](docs/screenshots/06-rating-and-review.png) |
| *Funds locked securely in escrow until task completion* | *Mutual review and continuous rating calculation* |

### 4. 🛡️ Admin Platform Control Center
| User Management & Role Elevation | Task Moderation & Escrow Tracking |
| :---: | :---: |
| ![User Management](docs/screenshots/07-admin-user-management.png) | ![Task Moderation](docs/screenshots/08-admin-task-moderation-escrow.png) |
| *Manage all registered users & toggle poster/worker/admin roles* | *Real-time escrow volume (₹1550) & task content moderation* |

---

## 🚀 Key Features

- **Post Any Task** — Post tasks with images, budget, radius, and GPS geolocation coordinates.
- **AI Task Classification** — TF-IDF vectorizer + Logistic Regression classifies task descriptions into 7 categories (86%+ test accuracy).
- **Fair Price Estimation** — RandomForest regression model recommends a fair minimum and maximum price range based on category and radius.
- **Worker Match Scoring** — Dynamic multi-factor matching score:
  $$\text{Match Score} = 0.40 \times \text{Skill} + 0.30 \times \text{Rating} + 0.20 \times \text{Proximity} + 0.10 \times \text{Experience}$$
- **Interactive Map Discovery** — Leaflet.js + OpenStreetMap integration with real-time distance calculations via Haversine formula.
- **Real-Time Bidding** — WebSocket updates via Flask-SocketIO (`join_task`, `leave_task`, `new_bid`, `bid_accepted`).
- **Simulated Escrow & Security** — Funds locked in escrow upon bid acceptance until completion.
- **Mutual Ratings** — 5-star rating and review system calculating continuous average ratings.
- **🛡️ Admin Control Center** — Dedicated `/admin` dashboard with platform statistics, user management, role elevation, and task moderation.
- **Dual-Mode Database Architecture** — Runs seamlessly on local SQLite for offline development and automatically connects to Neon Serverless PostgreSQL in production.

---

## 🛠️ Tech Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS (v4) | SPA with React Router, Lucide icons, Context API |
| **Backend** | Python 3.12+, Flask, Gunicorn | Modular Blueprints, gthread multi-threading worker |
| **Database** | SQLite (Local Dev) / PostgreSQL (Neon Cloud) | Dual-mode adapter with auto-schema migration & connection pooling |
| **Authentication** | JWT (`flask-jwt-extended`) | Token-based auth with role-based route protection |
| **Real-Time** | Flask-SocketIO & Socket.io Client | WebSocket channels per task room |
| **Geolocation & Maps** | Leaflet.js, OpenStreetMap | Interactive coordinates picker and radius filtering |
| **Machine Learning** | `scikit-learn`, `joblib`, `numpy`, `pandas` | TF-IDF classification and RandomForest price estimation |
| **Cloud Hosting** | Render | Static site for frontend + Web Service for Flask backend |

---

## 📁 Project Structure

```
KaamDo/
├── backend/
│   ├── app.py                  # Flask entry point & SocketIO initialization
│   ├── config.py               # Config & environment variable loader
│   ├── create_admin.py         # CLI utility to create admin users
│   ├── requirements.txt        # Backend Python dependencies
│   ├── render.yaml             # Render infrastructure-as-code definition
│   ├── ai/
│   │   ├── classifier.py       # TF-IDF task text classifier
│   │   ├── price_estimator.py  # RandomForest price estimation
│   │   ├── match_score.py      # Worker match score algorithm
│   │   └── models/             # Trained .pkl models
│   ├── models/
│   │   ├── database.py         # Dual-mode (PostgreSQL/SQLite) connection & migrations
│   │   ├── user.py             # User CRUD & password hashing
│   │   ├── task.py             # Task CRUD & distance queries
│   │   ├── bid.py              # Bid placement & acceptance
│   │   └── rating.py           # Rating submissions & calculations
│   ├── routes/
│   │   ├── auth.py             # Registration & login endpoints
│   │   ├── tasks.py            # Task creation, listing & nearby filtering
│   │   ├── bids.py             # Bidding workflow
│   │   ├── ratings.py          # Rating & reviews
│   │   ├── ai.py               # Classification & price estimation API
│   │   └── admin.py            # Admin statistics & user moderation
│   └── notebooks/              # AI training notebooks & scripts
├── src/                        # React frontend
│   ├── pages/
│   │   ├── LandingPage.jsx     # Hero section & feature highlights
│   │   ├── LoginPage.jsx       # User authentication
│   │   ├── RegisterPage.jsx    # User registration with role selection
│   │   ├── HomePage.jsx        # Map exploration & task feed
│   │   ├── PostTaskPage.jsx    # Task creation with AI classification & pricing
│   │   ├── TaskDetailPage.jsx  # Task details & live real-time bidding
│   │   ├── WorkerDashboard.jsx # Worker job tracking & placed bids
│   │   ├── ProfilePage.jsx     # User profile, skills & ratings
│   │   └── AdminPage.jsx       # 🛡️ Admin Control Center
│   ├── components/             # Reusable UI components (Navbar, TaskCard, Map, etc.)
│   ├── context/                # AuthContext & global state
│   ├── api/                    # Axios client & API helpers
│   └── App.jsx                 # Client-side router configuration
├── public/                     # Static assets & icons
├── package.json                # Frontend dependencies
├── render.yaml                 # Deployment blueprint configuration
└── README.md
```

---

## ⚙️ Setup & Installation

### Prerequisites
- **Python**: 3.10 or higher
- **Node.js**: 18.0 or higher
- **Git**

### 1. Clone the Repository
```bash
git clone https://github.com/shreshthkchaudhary/KaamDo.git
cd KaamDo
```

### 2. Backend Setup
```bash
cd backend

# Create & activate a virtual environment
# Windows:
python -m venv venv
.\venv\Scripts\activate
# macOS/Linux:
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# (Optional) Generate/Train AI models if missing:
python notebooks/generate_notebooks.py

# Create a local Admin account (optional):
python create_admin.py --name "Admin" --email "admin@kaamdo.com" --password "admin123"

# Run Flask backend
python app.py
```
> The API will start at `http://localhost:5000`. By default, it automatically initializes a local `kaamdo.db` SQLite database if `DATABASE_URL` is not provided.

### 3. Frontend Setup
In a new terminal window:
```bash
# In the project root:
npm install
npm run dev
```
> The React application will start at `http://localhost:5173`.

---

## 🔐 Environment Variables

Create a `backend/.env` file (or set them in your hosting provider like Render):

```env
# Optional: Set PostgreSQL connection string for Cloud Database (Neon/Supabase/RDS)
# Leave empty or omit to automatically use local SQLite (kaamdo.db)
DATABASE_URL="postgresql://user:password@host/database?sslmode=require"

# Application Secrets
SECRET_KEY="your-random-secret-key"
JWT_SECRET_KEY="your-random-jwt-secret-key"

# Allowed CORS origins (comma-separated for multiple)
CORS_ORIGINS="http://localhost:5173,https://kaamdo.onrender.com"
```

---

## 📡 API Endpoints Reference

### Authentication
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user (`poster` or `worker`) |
| `POST` | `/api/auth/login` | Login and receive JWT access token |
| `GET` | `/api/auth/me` | Fetch currently authenticated user |

### Tasks
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/tasks` | Create a new task (Poster/Admin only) |
| `GET` | `/api/tasks?lat=X&lng=Y&radius=Z` | Get tasks with optional proximity filter |
| `GET` | `/api/tasks/:id` | Fetch specific task details |
| `PATCH` | `/api/tasks/:id/status` | Update task status (`open`, `assigned`, `completed`, `cancelled`) |

### Bids & Escrow
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/bids` | Place a bid on a task (Worker/Admin only) |
| `GET` | `/api/tasks/:id/bids` | Retrieve all bids placed for a task |
| `PATCH` | `/api/bids/:id/accept` | Accept a bid (Locks budget into simulated escrow) |

### AI & Machine Learning
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/ai/classify` | Predict task category from description |
| `POST` | `/api/ai/estimate-price` | Recommend fair min and max pricing |
| `POST` | `/api/ai/match-workers` | Score and rank candidate workers for a task |

### 🛡️ Admin Control (Protected: `role: admin`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/stats` | Platform-wide analytics (user counts, active tasks, escrow volume) |
| `GET` | `/api/admin/users` | List all registered users |
| `PATCH` | `/api/admin/users/:id/role` | Change user role (`poster`, `worker`, `admin`) |
| `DELETE` | `/api/admin/users/:id` | Permanently remove a user account |
| `GET` | `/api/admin/tasks` | List all tasks with status and poster info |
| `DELETE` | `/api/admin/tasks/:id` | Remove a task and associated bids |

---

## 🧠 AI Models Architecture

### 1. Task Classification Model
- **Algorithm**: TF-IDF Vectorizer + Multinomial Logistic Regression
- **Categories**: `Home Repair`, `Education`, `Delivery`, `Labour & Moving`, `Cleaning`, `Tech Help`, `General`
- **Feature Pipeline**: Lowercasing, stopword filtering, unigram + bigram tokenization
- **Accuracy**: ~86% on cross-validation

### 2. Fair Price Estimator
- **Algorithm**: Random Forest Regressor (`n_estimators=100`)
- **Inputs**: One-hot encoded task category, service radius ($km$)
- **Output**: Suggested price envelope (Minimum and Maximum recommended bounds)

### 3. Worker Match Score Formula
Transparent weighted multi-factor heuristic:
$$\text{Score} = 0.40 \cdot S + 0.30 \cdot R + 0.20 \cdot P + 0.10 \cdot E$$
- $S$: Skill exact/partial overlap
- $R$: Normalized 5-star rating
- $P$: Distance attenuation score based on proximity
- $E$: Completed tasks experience factor

---

## 👥 Contributors & Acknowledgements

- **Developer**: Shreshth Kumar Chaudhary
- **Faculty Mentor**: Mr. Deepak Manu
- **Institution**: B.Tech CSE Capstone Project

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
