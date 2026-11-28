# FinTrack - Playwright End-to-End (E2E) Automation Testing

FinTrack ව්‍යාපෘතිය සඳහා සම්පූර්ණ Playwright E2E Automation Testing Framework එක සාදා ඇත.

---

## 📁 Folder Structure

```text
fintrack-frontend/
├── e2e/
│   ├── fixtures/
│   │   ├── mockData.ts          # Mock users, incomes, expenses, budgets, analytics
│   │   └── test-fixtures.ts     # Custom Playwright fixtures (API routing & Auth bypass)
│   ├── pages/                   # Page Object Model (POM) Design Pattern
│   │   ├── BasePage.ts          # Common actions (Toasts, Theme toggle, Navigation)
│   │   ├── LandingPage.ts       # Hero, CTA, Features, Pricing
│   │   ├── LoginPage.ts         # Login form, validation, error toasts
│   │   ├── RegisterPage.ts      # Sign up form, verification screen
│   │   ├── DashboardPage.ts     # Metrics cards, Health Score, Sidebar navigation
│   │   ├── IncomePage.ts        # Add/edit/delete income, validations
│   │   ├── ExpensesPage.ts      # Add/edit/delete expense, category select, search
│   │   ├── BudgetsPage.ts       # Category limits & usage progress
│   │   └── SavingsPage.ts       # Target goals tracking
│   └── specs/                   # Test Specification Files
│       ├── 01-landing.spec.ts
│       ├── 02-auth-register.spec.ts
│       ├── 03-auth-login.spec.ts
│       ├── 04-dashboard.spec.ts
│       ├── 05-income.spec.ts
│       ├── 06-expenses.spec.ts
│       ├── 07-budgets-savings.spec.ts
│       └── 08-responsive.spec.ts
├── playwright.config.ts         # Playwright Master Configuration
└── package.json                 # Updated with test:e2e scripts & @playwright/test
```

---

## 🚀 How to Install and Run

### 1. පියවර: Dependencies සහ Playwright Browsers ස්ථාපනය කිරීම

`fintrack-frontend` ෆෝල්ඩරය තුළ ටර්මිනලය විවෘත කර පහත විධාන ක්‍රියාත්මක කරන්න:

```bash
cd fintrack-frontend

# Dependencies install කරන්න
npm install

# Playwright browsers (Chromium, Firefox, WebKit) install කරන්න
npx playwright install
```

---

### 2. පියවර: Tests ධාවනය කිරීම (Run Tests)

#### A. Headless Mode එකෙන් සියලුම Tests Run කිරීමට:
```bash
npm run test:e2e
```

#### B. Interactive UI Mode (Visual Dashboard එකෙන් බලාගෙන Run කිරීමට - නිර්දේශිතයි):
```bash
npm run test:e2e:ui
```

#### C. Headed Browser Mode (Browser window එක open වී test වෙන හැටි බැලීමට):
```bash
npm run test:e2e:headed
```

#### D. Debug Mode (Step-by-step debug කිරීමට):
```bash
npm run test:e2e:debug
```

#### E. HTML Test Report එක බැලීමට:
```bash
npm run test:e2e:report
```

---

## ⚡ Mocked API vs Real Backend

- **Default (Mock Mode - Instant & Deterministic):**  
  Playwright හි `page.route()` මඟින් සියලුම API endpoints (`/api/auth/*`, `/api/income`, `/api/expenses`, `/api/budgets`, `/api/analytics/*`) mock කර ඇත. එබැවින් Backend සර්වරය හෝ PostgreSQL ඩේටාබේස් එකක් ක්‍රියාත්මක නොකර වුවද පරීක්ෂණ 100% ක නිවැරදිතාවයෙන් සහ අධික වේගයකින් ක්‍රියාත්මක වේ.

- **Real Backend Mode (Live Database):**  
  ඔබට සැබෑ backend එක සමඟම test කිරීමට අවශ්‍ය නම්, පරිසර විචල්‍යය (environment variable) ලබාදී run කරන්න:
  ```powershell
  $env:USE_REAL_BACKEND="true"; npm run test:e2e
  ```
