# SmartShop – AI-Based Product Recommendation System

SmartShop is a modern, full-stack, privacy-friendly e-commerce product recommendation web application built for a college-level hackathon demonstration. It helps online shoppers discover relevant products from a catalog of **112+ products** across **8 categories** using real machine learning calculations — no hardcoded recommendations.

---

## Key Features & Problem-Statement Solutions

| Limitation | SmartShop Solution | Module |
|---|---|---|
| **Cold-Start (New Users & Products)** | First-time visitors pick **3 favourite categories** to receive instant interest-matched + popular recommendations. Brand-new products with zero ratings are matched purely via TF-IDF similarity on name, category, features, and description. | `algorithms/content_based.py`, `algorithms/popularity.py` |
| **Users With Very Few Ratings** | Missing ratings remain `NaN` (never treated as dislikes). When collaborative overlap is sparse, the Hybrid engine dynamically shifts weight toward Content-Based and Popularity scores. | `algorithms/collaborative.py`, `algorithms/hybrid.py` |
| **Repeated Same-Category Results** | Diversity re-ranking caps each category to a maximum of **2 products** in the initial recommendation list (configurable to 1, 2, or 3 in the UI), removes duplicates, and hides already-interacted items. | `algorithms/diversity.py` |
| **User Privacy & Personal Data** | No names, emails, phones, or passwords are collected. Shoppers receive an automatic anonymous ID (e.g., `USER_1001`, `USER_1002`), and all SQLite queries are strictly parameterized with Pydantic input validation. | `database.py`, `models.py` |

---

## Recommendation Algorithms

1. **Content-Based Filtering (`backend/algorithms/content_based.py`)**
   - Uses **TF-IDF Vectorization** (`ngram_range=(1, 2)`, sublinear TF) on product name, category, description, and features.
   - Computes **Cosine Similarity** between products (never recommends the exact same item).
2. **User-Based Collaborative Filtering (`backend/algorithms/collaborative.py`)**
   - Builds a user–product interaction matrix from 1–5 ratings (implicit likes mapped to `4.0`, unrated entries strictly kept as `NaN`).
   - Uses mean-centered overlap cosine similarity with shrinkage to find similar anonymous shoppers.
3. **Popularity-Based Recommendations (`backend/algorithms/popularity.py`)**
   - Combines log-scaled likes (45%), Bayesian-weighted average rating (35%), and log-scaled rating volume (20%), normalized into `[0, 1]`.
4. **Hybrid Recommendation Engine (`backend/algorithms/hybrid.py`)**
   - Default weighted formula when sufficient collaborative data exists:
     ```
     Final Score = 0.50 × Content Score + 0.40 × Collaborative Score + 0.10 × Popularity Score
     ```
   - Dynamically adapts weights for **Cold-Start** (`60% Content · 0% Collab · 40% Popularity`) and **Limited-Data** users.
5. **Diversity Re-Ranking (`backend/algorithms/diversity.py`)**
   - Ensures category variety (default max 2 per category), zero duplicates, and excludes already-liked or already-rated products.

---

## Project Structure

```text
smartshop/
├── frontend/
│   ├── public/images/           # Hero & studio category imagery
│   ├── src/
│   │   ├── components/          # Navbar, Footer, ProductCard, OnboardingModal, ProductDetailModal
│   │   ├── pages/               # HomePage, CategoriesPage, RecommendationsPage, DashboardPage
│   │   ├── services/api.js      # Fetch wrapper for FastAPI endpoints
│   │   ├── utils/productVisuals.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── algorithms/
│   │   ├── content_based.py
│   │   ├── collaborative.py
│   │   ├── popularity.py
│   │   ├── hybrid.py
│   │   └── diversity.py
│   ├── data/
│   │   ├── products.csv         # 112 realistic products (14 per category, 8 new cold-start items)
│   │   ├── ratings.csv          # 36 anonymous users & 376 realistic interactions
│   │   └── smartshop.db         # Auto-created & seeded SQLite database
│   ├── tests/
│   │   └── test_smartshop.py    # Automated tests for all 4 limitations
│   ├── app.py                   # FastAPI server & REST API endpoints
│   ├── database.py              # SQLite schema, CSV seeding & parameterized queries
│   ├── models.py                # Pydantic validation schemas
│   └── requirements.txt
└── README.md
```

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS v4, Lucide Icons
- **Backend:** Python 3.12, FastAPI, Uvicorn, Pydantic
- **Machine Learning:** Pandas, NumPy, Scikit-learn (TF-IDF Vectorization & Cosine Similarity)
- **Database:** SQLite (`WAL` mode, foreign keys enabled, parameterized SQL)

---

## Setup & Running Instructions

### 1. Start the Backend (FastAPI + SQLite)

```powershell
cd smartshop/backend
# If you haven't created a virtual environment yet:
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt

# Start the API server on http://127.0.0.1:8000
.\venv\Scripts\python -m uvicorn app:app --reload --port 8000
```

Interactive API documentation is available at `http://127.0.0.1:8000/docs`.

### 2. Start the Frontend (React + Vite + Tailwind)

Open a second terminal:

```powershell
cd smartshop/frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. (Note: On Windows PowerShell where script execution is restricted, use `npm.cmd install` and `npm.cmd run dev`.)

---

## Automated Testing

Run the algorithm & limitation verification suite:

```powershell
cd smartshop/backend
.\venv\Scripts\python tests/test_smartshop.py
```

### What Is Tested
1. **Test Case 1 – Cold-Start (New User & New Product):** Generates an anonymous user, assigns 3 interests, confirms popularity + interest recommendations without collaborative dependency, and verifies TF-IDF recommendations for new item `P014` (zero ratings).
2. **Test Case 2 – Limited Ratings & Missing Values:** Confirms updating a rating never creates duplicates, missing values stay `NaN`, similar laptops are returned for `P001` (HP Pavilion 15 Laptop), limited-data users get higher content weight, and `USER_1001` activates full `50 / 40 / 10` hybrid weights.
3. **Test Case 3 – Diversity & Deduplication:** Verifies zero duplicate IDs, exclusion of already-liked/rated products, and max 2 items per category.
4. **Test Case 4 – Privacy:** Verifies anonymous `USER_XXXX` IDs contain no PII fields and interaction histories remain strictly isolated per user.

---

## Live Hackathon Demo Tips

- Click your **Anonymous ID** badge in the top-right navbar and choose **Start New Anonymous User (Cold-Start Demo)** to trigger the 3-category onboarding screen.
- Open **Dashboard** for KPI totals, category popularity bars, algorithm architecture cards, and 1-click demo shortcuts.
- Open **My Recommendations** to switch live between **Hybrid**, **Content-Based**, **Collaborative**, and **Popularity-Based** engines, adjust the **Category Diversity Cap** (`Max 1 / 2 / 3`), and inspect per-card **Content / Collab / Pop** match scores and explanations.
