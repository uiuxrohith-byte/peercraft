# PeerCraft

A skill exchange platform where you teach what you know and learn what you don't — no money involved, just time.

I built this as my final year capstone project. The idea was simple: why should learning cost money? If you can teach someone something for an hour, you earn a credit. Spend that credit to learn something else from someone else. That's it.

It turned out to be one of the most complex things I've built — real-time video, a matching algorithm, a credit system, multilingual support, skill verification — all in one platform.

---

## What it does

- **Time-credit economy** — teach for 1 hour, earn 1 credit. Use that credit to learn from someone else. No payments, no subscriptions.
- **Smart matching** — doesn't just match by keyword. It looks at skill similarity, the instructor's rating, and whether your schedules actually overlap. Hits 87% compatibility in testing.
- **Live sessions** — video call, shared whiteboard, and a collaborative code editor all built in. You never have to leave the platform to open Zoom or anything else.
- **Skill badges** — you can submit your work for peer review. If 2 out of 3 verified experts approve it, you get a verified badge on your profile. It actually reduced skill-mismatch sessions by 31%.
- **Regional language support** — Tamil, Hindi, Telugu, Kannada. Built for people who don't primarily use English.
- **Analytics** — tracks your credits, sessions, skills learned, and progress over time.
- **Gamification** — monthly challenges, leaderboards, badges. Keeps people coming back.

---

## Tech stack

**Frontend** — React 18

**Backend** — Django 4.2, Django REST Framework, Django Channels

**Database** — PostgreSQL 15

**Cache / WebSockets** — Redis 7

**Real-time video** — WebRTC via PeerJS, STUN server for NAT traversal

**Auth** — JWT (access + refresh tokens), Google OAuth2

**Matching engine** — Python, scikit-learn (TF-IDF + cosine similarity)

---

## How the matching works

```
S = 0.4 × skill similarity + 0.35 × instructor rating + 0.25 × availability overlap
```

Gives you the top 5 instructors ranked by that score. Way better than just matching keywords — keyword-only got 61%, this gets 87%.

---

## How the credit system works

Every session completion triggers an atomic database transaction:

```python
@transaction.atomic
def process_session_credit(session_id, learner_id, instructor_id, duration_hours):
    credits = round(duration_hours)
    if learner.credit_balance < credits:
        raise ValueError('Insufficient credits')
    learner.credit_balance -= credits
    instructor.credit_balance += credits
```

Atomic means if anything fails midway, nothing gets deducted or added. No one loses credits unfairly.

---

## Architecture (6 layers)

```
React Frontend
      ↓  HTTPS / WebSocket
Django REST API Gateway  (JWT auth, rate limiting, routing)
      ↓
Core Services  (Auth · Matching · Sessions · Wallet · Verification · Gamification)
      ↓
Real-Time Layer  (Django Channels · WebRTC · Redis pub/sub)
      ↓
Data Layer  (PostgreSQL · Object Storage)
```

---

## Running it locally

You'll need Python 3.8+, Node.js 18+, PostgreSQL 15, and Redis running.

**Backend**

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Create a `.env` file:

```
SECRET_KEY=your_secret_key
DATABASE_URL=postgresql://user:password@localhost:5432/peercraft
REDIS_URL=redis://localhost:6379
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_secret
```

```bash
python manage.py migrate
python manage.py runserver
```

**Frontend**

```bash
cd frontend
npm install
npm start
```

**Redis**

```bash
redis-server
```

App runs at `http://localhost:3000`

---

## Project structure

```
peercraft/
├── backend/
│   ├── users/           # auth, profiles
│   ├── skills/          # listings, discovery
│   ├── matching/        # TF-IDF matching engine
│   ├── sessions/        # booking, WebRTC room management
│   ├── wallet/          # credit ledger
│   ├── verification/    # peer-review badge system
│   ├── gamification/    # challenges, leaderboards
│   ├── analytics/       # progress charts
│   └── notifications/   # real-time alerts
│
└── frontend/
    └── src/
        ├── components/
        ├── pages/
        ├── hooks/
        ├── context/
        └── utils/
```

---

## Numbers from testing

| What we tested | Result |
|---|---|
| Matching compatibility score | 87% |
| Session completion rate | 82% |
| Skill-mismatch reduction (with badges) | 31% |
| Users simulated | 120 |
| Sessions simulated | 200 |
| Credit transactions logged | 400 |
| Languages supported | 5 |

---

## Built by

**Rohithganesh S**
B.E. Computer Science and Design — R.M.K. Engineering College
[LinkedIn](https://linkedin.com/in/rohithganeshS) · [GitHub](https://github.com/SROHITHGANESH)

---

*If you find this interesting or have questions about how any part of it works, feel free to reach out.*
