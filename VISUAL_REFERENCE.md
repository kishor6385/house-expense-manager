# Visual Reference Guide

## Classification System

```
┌─────────────────────────────────────────────────────────────────┐
│                    EXPENSE CLASSIFICATION                       │
└─────────────────────────────────────────────────────────────────┘

USEFUL ✅ (Waste Score: 0-35)
├─ Green badge
├─ Improves life quality
├─ Supports goals
└─ Examples:
   ├─ 🥕 Groceries
   ├─ 💊 Medicine
   ├─ 📚 Education
   └─ 🏋️ Gym membership

NEUTRAL 🔄 (Waste Score: 35-65)
├─ Amber badge
├─ Moderate value
├─ Acceptable indulgence
└─ Examples:
   ├─ 🎬 Movie ticket
   ├─ ☕ Cafe visit
   ├─ 🎁 Small gift
   └─ 🍽️ Dinner out

USELESS ❌ (Waste Score: 65-100)
├─ Red badge
├─ Wasteful spending
├─ Emotional triggers
└─ Examples:
   ├─ 🛒 Impulse shopping
   ├─ 📺 Unused subscription
   ├─ 🎰 Gambling
   └─ 🌙 Late-night order
```

---

## Waste Score Calculation

```
Calculation Formula:

BASE = 50 (Neutral starting point)

CATEGORY CHECK (-30 to +30):
  Useful categories:  -30 (Reduces waste)
  Useless categories: +30 (Increases waste)
  Neutral categories:   0 (No change)

FREQUENCY CHECK (-20 to +25):
  Daily non-essential:  +25 (Wasteful)
  Weekly pattern:       +5 (Minor increase)
  Monthly plan:         +10 (Some concern)

AMOUNT CHECK (-15 to +20):
  Ratio: amount / average
  >2x average:          +20 (Unusual high)
  1.5-2x:               +15 (Above normal)
  0.5x:                 -10 (Good savings)

TIMING CHECK (-10 to +15):
  Late night (10PM-5AM): +15 (Impulsive)
  Normal hours:           0 (Fine)

EMOTION CHECK (0 to +25):
  Stress, Boredom:      +25 (Emotional)
  Peer pressure:        +20 (External)
  Celebration:          +10 (Justified)
  Planned:              -15 (Good)

MONEY LEAK CHECK (+25):
  Forgotten usage:      +25 (Wasted)

Result: Clamp between 0-100
```

---

## Access Control Matrix

```
┌──────────────────────┬────────────┬──────────┬───────────┬───────┐
│ Feature              │ Main User  │ Family   │ Accountant│ Admin │
├──────────────────────┼────────────┼──────────┼───────────┼───────┤
│ View All Expenses    │ ✅ Full    │ ❌ -     │ ❌ -      │ ✅ Yes│
│ View Amount          │ ✅ Yes     │ 🔧 Opt   │ ✅ Yes    │ ✅ Yes│
│ View Category        │ ✅ Yes     │ 🔧 Opt   │ ✅ Yes    │ ✅ Yes│
│ View Description     │ ✅ Yes     │ 🔧 Opt   │ ✅ Yes    │ ✅ Yes│
│ View Emotion Data    │ ✅ Yes     │ ❌ No    │ ❌ No     │ ✅ Yes│
│ View Waste Score     │ ✅ Yes     │ ❌ No    │ ❌ No     │ ✅ Yes│
│ View Analysis        │ ✅ Yes     │ ❌ No    │ 🔧 Tax    │ ✅ Yes│
│ Share Expenses       │ ✅ Yes     │ ❌ No    │ ❌ No     │ ✅ Yes│
│ Manage Roles         │ ✅ Yes     │ ❌ No    │ ❌ No     │ ✅ Yes│
│ Export Data          │ ✅ Yes     │ ❌ No    │ ✅ Tax    │ ✅ Yes│
│ View Logs            │ ❌ No      │ ❌ No    │ ❌ No     │ ✅ Yes│
└──────────────────────┴────────────┴──────────┴───────────┴───────┘

Legend: ✅=Full Access, 🔧=Configurable, ❌=No Access, -=N/A
```

---

## Money Leak Detection

```
LEAK DETECTION SYSTEM

┌─────────────────────────────────────┐
│   Analyze Recurring Expenses        │
└─────────────────────────────────────┘
               ↓
    ┌──────────┴──────────┐
    ↓                     ↓
SUBSCRIPTION          MICRO-SPENDING
├─ Not used recently   ├─ $5 coffee daily
├─ Auto-renewal       ├─ $2 app charges
├─ Forgotten          └─ = $150/month
└─ Netflix, etc.
    ↓                     ↓
    └──────────┬──────────┘
               ↓
    ┌─────────────────────┐
    │  MONEY LEAK ALERT! 💰│
    ├─────────────────────┤
    │ Potential Savings:  │
    │ $X per month        │
    │ $X*12 per year      │
    └─────────────────────┘
```

---

## Sharing Process

```
STEP 1: Main User Selects Expense
  │
  └─→ [Share] button
      │
      └─→ Open Share Modal

STEP 2: Configure Access
  ├─ Recipient Email: mom@example.com
  ├─ Can See:
  │  ├─ ✅ Amount
  │  ├─ ✅ Category
  │  ├─ ✅ Description
  │  ├─ ❌ Emotion Data
  │  └─ ❌ Waste Score
  └─ Expires: 30 days

STEP 3: Generate Link
  │
  └─→ KEY_ab12cd34ef56gh78ij90
      │
      └─→ https://app.com/access/KEY_...

STEP 4: Share URL
  │
  └─→ Send to: mom@example.com

STEP 5: Recipient Access
  │
  ├─→ Click link
  ├─→ View shared expenses
  ├─→ See: Amount, Category, Date
  └─→ Cannot see: Analysis, Emotions

STEP 6: Expiration
  │
  └─→ June 9, 2026 - Access Revoked
```

---

## Data Flow Diagram

```
┌────────────────────────────────────────────────────────────┐
│                    DATA FLOW                               │
└────────────────────────────────────────────────────────────┘

User Input
  │
  ├─ Amount
  ├─ Category
  ├─ Description
  └─ Frequency
    │
    ↓
┌─────────────────────────────────────┐
│  CLASSIFICATION ENGINE              │
├─────────────────────────────────────┤
│ 1. Detect Emotion                   │
│ 2. Calculate Waste Score            │
│ 3. Classify (USEFUL/NEUTRAL/USELESS)
│ 4. Calculate Life Alignment         │
│ 5. Detect Money Leaks               │
│ 6. Suggest Alternatives             │
│ 7. Calculate Savings Potential      │
└─────────────────────────────────────┘
    │
    ↓
┌─────────────────────────────────────┐
│  Database Storage                   │
├─────────────────────────────────────┤
│ Expense Table                       │
│  ├─ Basic data                      │
│  └─ Classification results          │
│                                      │
│ ExpenseAnalysis Table               │
│  ├─ Detailed scores                 │
│  └─ Recommendations                 │
└─────────────────────────────────────┘
    │
    ├─→ API Response (Main User)
    │   ├─ All fields
    │   └─ Full analysis
    │
    ├─→ API Response (Family)
    │   ├─ Amount, Category (if allowed)
    │   └─ No analysis/emotions
    │
    └─→ API Response (Accountant)
        ├─ Tax-relevant fields
        └─ No personal insights
```

---

## Role Hierarchy

```
         ┌──────────┐
         │  ADMIN   │
         │ (Root)   │
         └────┬─────┘
              │
              │ Can grant roles
              │
    ┌─────────┼──────────┐
    │         │          │
    ↓         ↓          ↓
┌─────────┐ ┌────────────┐ ┌──────────┐
│MAIN_USER│ │FAMILY_MEMB.│ │ACCOUNTANT│
│ (Owner) │ │(Limited)   │ │(Tax)     │
└─────────┘ └────────────┘ └──────────┘
    │            │              │
    │            │              │
Full Access   Limited View   Tax Reports
```

---

## Emotion Detection

```
KEYWORDS DETECTION:

STRESS 😰
├─ "stressed"
├─ "frustrated"
├─ "angry"
└─ "overwhelmed"
  → Increase waste score +25

BOREDOM 😑
├─ "bored"
├─ "nothing to do"
├─ "idle"
└─ "lazy"
  → Increase waste score +25

PEER PRESSURE 👥
├─ "friends"
├─ "everyone has"
├─ "follow trend"
└─ "family said"
  → Increase waste score +20

CELEBRATION 🎉
├─ "birthday"
├─ "anniversary"
├─ "reward myself"
└─ "party"
  → Increase waste score +10

URGENCY ⏱️
├─ "emergency"
├─ "urgent"
├─ "last minute"
└─ "ASAP"
  → Increase waste score +15

PLANNED 📅
├─ "planned"
├─ "budget"
├─ "saved for"
└─ "intended"
  → DECREASE waste score -15
```

---

## API Call Flow

```
CLIENT REQUEST
   │
   ├─ POST /api/expenses
   │  └─→ Create expense with classification
   │
   ├─ GET /api/expenses/mine
   │  └─→ Get user's expenses (role-filtered)
   │
   ├─ POST /api/access-keys
   │  └─→ Generate share link
   │
   └─ GET /api/expenses/shared
      └─→ Get expenses shared with me

         ↓

SERVER PROCESSING
   │
   ├─ Verify JWT token
   ├─ Check role & permissions
   ├─ Apply access control rules
   ├─ Filter expense fields
   └─ Return response

         ↓

CLIENT RESPONSE
   │
   └─→ Display data with restrictions
```

---

## Calendar Spending Pattern

```
WEEK PATTERN:
Monday     Tuesday    Wednesday  Thursday   Friday     Saturday   Sunday
  │          │          │          │          │          │          │
  50         45         40         35        150        200        120
  │          │          │          │          │          │          │
  └──────────┴──────────┴──────────┴─────────┬┴──────────┴──────────┘
                                            SPIKE!
                              Weekend spending 2x weekday
                              → Weekend emotion detection

TIME OF DAY PATTERN:
Morning      Afternoon    Evening     Night      Late Night
  $20          $30        $100        $80        $150 ❌
                                                (2AM purchases = Impulsive!)
```

---

## Dashboard Display

```
┌─────────────────────────────────────────────────────┐
│           EXPENSE ANALYSIS DASHBOARD               │
├─────────────────────────────────────────────────────┤
│                                                     │
│  Total Spent: $500        Savings Potential: $450  │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐  │
│  │ USEFUL ✅   │ │ NEUTRAL 🔄  │ │ USELESS ❌  │  │
│  │ 10 expenses │ │ 5 expenses  │ │ 3 expenses  │  │
│  │ $200 (40%)  │ │ $150 (30%)  │ │ $150 (30%)  │  │
│  └─────────────┘ └─────────────┘ └─────────────┘  │
│                                                     │
│  💰 MONEY LEAKS DETECTED:                          │
│  ├─ Netflix ($15/month, unused) → Save $180/year  │
│  ├─ Gym membership ($50/month, last used 3mo ago) │
│  └─ Total potential savings: $450/year            │
│                                                     │
│  📈 TRENDS:                                        │
│  ├─ Weekend spending 2x higher than weekdays      │
│  ├─ Late-night impulse purchases +40% last month  │
│  └─ Emotional spending alerts: HIGH                │
│                                                     │
│  💡 RECOMMENDATIONS:                               │
│  ├─ Cancel unused subscriptions                    │
│  ├─ Set daily spending limit                       │
│  └─ Try 24-hour rule before purchases              │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## File Structure

```
backend/
├─ src/
│  ├─ utils/
│  │  ├─ expenseClassifier.ts (✨ NEW)
│  │  │  ├─ calculateWasteScore()
│  │  │  ├─ detectEmotion()
│  │  │  ├─ classifyExpense()
│  │  │  └─ [More functions...]
│  │  │
│  │  └─ accessControl.ts (🔐 NEW)
│  │     ├─ initializeDefaultRoles()
│  │     ├─ createAccessKey()
│  │     ├─ getSharedExpenses()
│  │     └─ [More functions...]
│  │
│  ├─ routes/
│  │  └─ expenses.ts (UPDATED)
│  │
│  └─ index.ts
│
├─ prisma/
│  ├─ schema.prisma (⭐ UPDATED - Added 6 new models)
│  └─ migrations/
│     └─ [timestamp]_add_expense_analysis_and_access_control/
│
├─ scripts/ (NEW)
│  ├─ migrate-existing-users.ts
│  └─ backfill-expense-analysis.ts
│
└─ tests/
   ├─ expenseClassifier.test.ts (NEW)
   └─ accessControl.test.ts (NEW)

docs/ (NEW DOCUMENTATION)
├─ EXPENSE_MODEL_GUIDE.md
├─ QUICK_START.md
├─ ACCESS_CONTROL_GUIDE.md
├─ API_REFERENCE.md
├─ MIGRATION_GUIDE.md
└─ README_NEW_FEATURES.md
```

---

## Migration Timeline

```
WEEK 1: Database Setup
├─ Backup current database
├─ Run Prisma migration
├─ Initialize default roles
└─ Backfill existing expenses

WEEK 2: Backend Implementation
├─ Update expense endpoints
├─ Add classification logic
├─ Implement sharing features
└─ Add role-based filtering

WEEK 3: Frontend Updates
├─ Display classification badges
├─ Add share modal
├─ Build dashboard
└─ Update expense cards

WEEK 4: Testing & Deployment
├─ Unit tests
├─ Integration tests
├─ Manual testing
└─ Deploy to production
```

---

## Performance Metrics

```
Classification Time:     < 100ms per expense
Sharing Link Generation: < 50ms
Dashboard Load:         < 200ms
API Response Time:      < 200ms (95th percentile)
Database Query Time:    < 50ms (with indexes)
```

---

## Security Checklist

```
✅ JWT token validation
✅ Role-based permissions
✅ Field-level access control
✅ Time-limited share links
✅ Revocable access
✅ Audit logging
✅ SQL injection prevention (Prisma)
✅ XSS protection
✅ CORS configured
✅ Rate limiting implemented
```

