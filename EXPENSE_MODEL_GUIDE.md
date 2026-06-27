# Enhanced Expense Model - Implementation Guide

## Overview
The updated expense model provides intelligent expense classification, waste detection, and role-based access control for household expense management.

---

## 1. Core Classification System

### Expense Classification (3-Tier System)

**USEFUL** ✅
- Improves health (medicine, fitness)
- Supports work/business (fuel, tools, subscriptions)
- Helps learning (courses, books)
- Saves future money (investments, insurance)
- Necessary for living (groceries, utilities)
- Increases productivity (software, equipment)

**NEUTRAL** 🔄
- Moderate entertainment value (movie tickets, cafe visits)
- Occasional social spending (small gifts, dinners)
- Affordable hobbies (hobby supplies)
- Acceptable indulgences

**USELESS** ❌
- Impulsive purchases
- Repetitive without value
- Emotional/stress spending
- Addiction-related purchases
- Luxury beyond budget
- Duplicate subscriptions
- Forgotten subscriptions

---

## 2. Expense Model Fields

### Basic Information
```
id                  - Unique identifier
userId              - Owner of expense
amount              - Amount spent
category            - Expense category (Groceries, Entertainment, etc.)
reason              - Short reason for purchase
description         - Detailed description
spentAt             - When the expense occurred
proofFile           - Receipt/proof attachment
```

### Classification & Analysis
```
classification      - USEFUL | NEUTRAL | USELESS | PENDING
wasteScore          - 0-100 (0=useful, 100=wasteful)
emotionDetected     - stress | boredom | peer_pressure | celebration | urgency | planned
lifeAlignmentScore  - 0-100 (how aligned with user's goals)
isMoneyleak         - Boolean (detected wasteful pattern)
```

### Frequency & Pattern Detection
```
isRecurring         - Whether it's a recurring expense
frequency           - DAILY | WEEKLY | MONTHLY | YEARLY | IRREGULAR
dayOfWeek           - For pattern detection (e.g., Friday night spending)
tags                - JSON array for better categorization
```

### Future Impact & Insights
```
monthlyWasteTrend   - Float (projected monthly waste)
yearlySavingsPotential - Float (how much could be saved yearly)
financialRiskLevel  - LOW | MEDIUM | HIGH
betterAlternative   - Suggested better alternative
visibility          - PRIVATE | SHARED | FAMILY | PUBLIC
```

---

## 3. ExpenseAnalysis Model - Deep Intelligence

```
impulsivityScore        - 0-100 (how impulsive was this)
repetitionCount         - How many similar purchases
emotionalSpendingScore  - 0-100 (emotional factor)

// Pattern Detection
isDuplicateService      - Duplicate subscription detection
isDuplicatePurchase     - Duplicate item detection
isLateNightOrder        - Late night spending pattern
isMicroSpending         - Frequent small purchases

// Comparisons & Recommendations
comparedToAverage       - % above/below average spending
similarExpensesCount    - Count of similar expenses
suggestedBudget         - AI-suggested budget for category
costSavingTips          - JSON array of tips

// Money Leak Detection
moneyLeakCategory       - subscription | impulse | duplicate | micro
estimatedMonthlySavings - Potential monthly savings
```

---

## 4. Role-Based Access Control System

### UserRole Model
Define roles with granular permissions:

```json
{
  "MAIN_USER": {
    "permissions": [
      "view:all_expenses",
      "view:emotional_analysis",
      "view:waste_score",
      "view:future_predictions",
      "manage:sharing",
      "manage:roles"
    ]
  },
  "FAMILY_MEMBER": {
    "permissions": [
      "view:shared_expenses",
      "view:monthly_totals",
      "view:family_bills"
    ]
  },
  "ACCOUNTANT": {
    "permissions": [
      "view:categorized_transactions",
      "view:tax_data",
      "export:reports"
    ]
  },
  "ADMIN": {
    "permissions": [
      "manage:permissions",
      "manage:roles",
      "view:security_logs",
      "manage:user_accounts"
    ]
  }
}
```

### ExpenseShare Model - Fine-Grained Access

Control **exactly** what each person can see:

```
accessLevel         - VIEW | EDIT | ANALYZE
canSeeAmount        - Show/hide amount
canSeeCategory      - Show/hide category
canSeeDescription   - Show/hide description
canSeeEmotionData   - Show/hide emotion analysis
canSeeAnalysis      - Show/hide waste score & analysis
canSeeWasteScore    - Show/hide waste score
expiredAt           - Optional expiration date for sharing
```

---

## 5. Access Control Implementation

### Step 1: Create Roles (Run Once)

```sql
-- Insert default roles
INSERT INTO UserRole (name, description, permissions) VALUES
('MAIN_USER', 'Primary user with full access', '["view:all_expenses", "view:emotional_analysis", "view:waste_score", "view:future_predictions", "manage:sharing", "manage:roles"]'),
('FAMILY_MEMBER', 'Family member with limited access', '["view:shared_expenses", "view:monthly_totals"]'),
('ACCOUNTANT', 'Accountant with tax & export access', '["view:categorized_transactions", "view:tax_data", "export:reports"]'),
('ADMIN', 'Administrator with full system access', '["manage:permissions", "manage:roles", "view:security_logs", "manage:user_accounts"]');
```

### Step 2: Assign Role to User

```javascript
// Service to assign role
const assignRole = async (userId, roleName) => {
  const role = await prisma.userRole.findUnique({ where: { name: roleName } });
  
  return prisma.userRoleAssignment.create({
    data: {
      userId,
      roleId: role.id,
    },
  });
};
```

### Step 3: Generate Access Keys for Sharing

When main user shares expenses, they generate a time-limited access key:

```typescript
interface AccessKey {
  keyId: string;                    // Unique identifier
  expenseIds: number[];             // Expenses included
  sharedWithUserEmail: string;      // Recipient
  accessLevel: 'VIEW' | 'EDIT' | 'ANALYZE';
  canSeeEmotionalData: boolean;
  canSeeWasteScore: boolean;
  expiresAt: Date;
  createdAt: Date;
  createdBy: number;               // Main user ID
}
```

### Step 4: Create Sharing Link

```typescript
const createShareLink = async (expenseIds: number[], recipientEmail: string, options: {
  canSeeEmotionData?: boolean;
  canSeeWasteScore?: boolean;
  expiresIn?: number; // days
}) => {
  const shareRecords = expenseIds.map(expenseId => ({
    expenseId,
    sharedWithUserId: recipientUserId,
    sharedByUserId: mainUserId,
    accessLevel: 'VIEW',
    canSeeAmount: true,
    canSeeCategory: true,
    canSeeDescription: true,
    canSeeEmotionData: options.canSeeEmotionData || false,
    canSeeAnalysis: options.canSeeWasteScore || false,
    canSeeWasteScore: options.canSeeWasteScore || false,
    expiredAt: new Date(Date.now() + (options.expiresIn || 30) * 24 * 60 * 60 * 1000),
  }));

  return prisma.expenseShare.createMany({ data: shareRecords });
};
```

---

## 6. API Endpoints Structure

### View Own Expenses with Analysis

```
GET /api/expenses/mine
Response: [
  {
    id: 1,
    amount: 50,
    category: "Entertainment",
    reason: "Movie ticket",
    classification: "NEUTRAL",
    wasteScore: 25,
    emotionDetected: "celebration",
    lifeAlignmentScore: 60,
    isMoneyleak: false,
    analysis: {
      impulsivityScore: 20,
      isDuplicatePurchase: false,
      suggestedBudget: 100,
      costSavingTips: ["Consider annual plan for savings"]
    }
  }
]
```

### View Shared Expenses (Based on Permissions)

```
GET /api/expenses/shared
Response: [
  {
    id: 2,
    amount: 25,           // Visible if canSeeAmount
    category: "Groceries", // Visible if canSeeCategory
    // emotionDetected hidden (canSeeEmotionData: false)
    // wasteScore hidden (canSeeWasteScore: false)
  }
]
```

### Get Full Analysis (MAIN_USER Only)

```
GET /api/expenses/:id/analysis
Response: {
  wasteScore: 75,
  emotionDetected: "stress",
  isMoneyleak: true,
  moneyLeakCategory: "subscription",
  estimatedMonthlySavings: 150,
  recommendation: "Cancel unused subscriptions",
  yearlySavingsPotential: 1800
}
```

### Manage Access Keys

```
POST /api/access-keys
Body: {
  expenseIds: [1, 2, 3],
  recipientEmail: "family@example.com",
  accessLevel: "VIEW",
  canSeeEmotionData: false,
  canSeeWasteScore: false,
  expiresIn: 30
}
Response: {
  keyId: "KEY_abc123xyz",
  accessUrl: "https://app.com/access/KEY_abc123xyz",
  expiresAt: "2026-06-09T00:00:00Z"
}
```

---

## 7. Classification Algorithm

### Input Analysis

The system analyzes:
1. **Category** - What type of expense (must match category rules)
2. **Amount** - Is it within reasonable limits?
3. **Frequency** - Is it repetitive? Unusual timing?
4. **Description** - Keywords matching emotional patterns
5. **Timing** - Day of week, time of day, time since last similar expense
6. **User Patterns** - Historical spending behavior
7. **Goals** - Alignment with financial/health/career goals

### Classification Logic

```typescript
const classifyExpense = (expense: Expense) => {
  let score = 50; // Neutral starting point
  
  // Category Analysis
  if (USEFUL_CATEGORIES.includes(expense.category)) {
    score -= 30;
  } else if (USELESS_CATEGORIES.includes(expense.category)) {
    score += 30;
  }
  
  // Frequency Analysis
  if (expense.isRecurring && expense.frequency === 'DAILY') {
    if (USEFUL_CATEGORIES.includes(expense.category)) {
      score -= 10;
    } else {
      score += 20; // Daily non-essential = wasteful
    }
  }
  
  // Timing Analysis (Late night = more emotional)
  if (isLateNight(expense.spentAt)) {
    score += 15;
  }
  
  // Amount vs Average
  const avgForCategory = calculateAverage(expense.category);
  if (expense.amount > avgForCategory * 1.5) {
    score += 15;
  }
  
  // Emotion Detection
  if (expense.emotionDetected === 'stress' || 'boredom') {
    score += 20;
  }
  
  // Money Leak Detection
  if (expense.isRecurring && !hasBeenUsedInMonth(expense)) {
    score += 25; // Forgotten subscription
  }
  
  return {
    classification: score < 35 ? 'USEFUL' : score > 65 ? 'USELESS' : 'NEUTRAL',
    wasteScore: score,
  };
};
```

---

## 8. Money Leak Detection System

Automatically detects:

### 1. **Subscription Leaks**
- Recurring charges not used
- Duplicate subscriptions
- Free trial auto-charges

### 2. **Micro-Spending Leaks**
- Daily coffee spending (5 × 30 = 150/month)
- Frequent small purchases
- Impulse vending machine

### 3. **Duplicate Services**
- Netflix + Disney+ + HBO Max (redundancy)
- Multiple food delivery apps
- Duplicate cloud storage

### 4. **Impulse Spending Patterns**
- Friday night spending spike
- Post-stress shopping
- Late night orders (2 AM purchases)

### 5. **Emotional Triggers**
- Stress → Online shopping
- Boredom → Entertainment subscriptions
- Celebration → Excessive spending

---

## 9. Access Key System - Detailed Flow

### Main User Generates Access Key

```
Main User Dashboard:
├── View All Expenses
├── View All Analysis
├── Click "Share" on specific expenses
├── Select recipients
├── Choose what they can see:
│   ├── Amount ✓
│   ├── Category ✓
│   ├── Description ✓
│   ├── Emotion Data ✗
│   ├── Waste Score ✗
│   ├── Full Analysis ✗
├── Set expiration (30 days)
└── Generate & Copy Link
```

### Recipients Access

**Family Member Receives:**
```
"You have access to household expenses"
├── View: Amount, Category, Description
├── See: Monthly totals
├── Cannot See: Emotional patterns, waste scores
└── Auto-expires: 2026-06-09
```

**Accountant Receives:**
```
"You have access to tax-relevant expenses"
├── View: All categorized transactions
├── See: Tax reports, export options
├── Cannot See: Emotional patterns, personal notes
└── Can Export: PDF, CSV
```

---

## 10. Database Migration

Create migration:
```bash
npx prisma migrate dev --name add_expense_analysis_and_access_control
```

This will:
1. Add new fields to Expense table
2. Create ExpenseAnalysis table
3. Create UserRole, UserRoleAssignment tables
4. Create ExpenseShare table
5. Add proper indexes

---

## 11. Future Enhancements

1. **AI-Powered Classification** - ML model for auto-classification
2. **Budget Recommendations** - AI suggests optimal budget per category
3. **Savings Gamification** - Challenges to reduce waste
4. **Predictive Analytics** - Forecast future spending
5. **Group Expenses** - Split bills with family
6. **Receipt OCR** - Auto-extract details from receipts
7. **Spending Alerts** - Notify when approaching limits
8. **Tax Export** - Auto-categorize for tax filing

---

## 12. Quick Reference

| Role | Full Expenses | Analysis | Emotions | Share Mgmt |
|------|--------------|----------|----------|-----------|
| Main User | ✅ All | ✅ Full | ✅ Yes | ✅ Yes |
| Family | ✅ Shared | ❌ Limited | ❌ No | ❌ No |
| Accountant | ✅ Tax | ✅ Tax | ❌ No | ❌ No |
| Admin | ✅ All | ✅ Full | ✅ Yes | ✅ Yes |

 git commit -m "Initial commit"