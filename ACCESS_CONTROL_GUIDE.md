# Access Control Architecture & Visibility Matrix

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      MAIN USER (Owner)                      │
│  - Full access to all expenses                              │
│  - Sees emotional analysis                                  │
│  - Generates access keys for sharing                        │
│  - Manages who can see what                                 │
└─────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┼─────────┐
                    │         │         │
                    ▼         ▼         ▼
        ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
        │ FAMILY       │ │ ACCOUNTANT   │ │ ADMIN        │
        │ MEMBER       │ │              │ │              │
        └──────────────┘ └──────────────┘ └──────────────┘
                │                │              │
                │                │              │
        Limited View    Tax Reports    Full Control
```

## Expense Visibility Matrix

### MAIN_USER (Account Owner)
```
Expense Field                          Visibility
├─ id                                 ✅ Full
├─ amount                             ✅ Full
├─ category                           ✅ Full
├─ reason                             ✅ Full
├─ description                        ✅ Full
├─ classification                     ✅ Full (USEFUL/NEUTRAL/USELESS)
├─ wasteScore                         ✅ Full (0-100)
├─ emotionDetected                    ✅ Full (stress, boredom, etc.)
├─ lifeAlignmentScore                 ✅ Full (0-100)
├─ isMoneyleak                        ✅ Full
├─ monthlyWasteTrend                  ✅ Full
├─ yearlySavingsPotential             ✅ Full
├─ financialRiskLevel                 ✅ Full
├─ betterAlternative                  ✅ Full
├─ tags                               ✅ Full
├─ spentAt                            ✅ Full
└─ analysis (full details)            ✅ Full
    ├─ impulsivityScore               ✅ Full
    ├─ emotionalSpendingScore         ✅ Full
    ├─ costSavingTips                 ✅ Full
    ├─ estimatedMonthlySavings        ✅ Full
    └─ moneyLeakCategory              ✅ Full

Permissions:
✅ manage:sharing                (Can share with others)
✅ manage:roles                  (Can assign roles)
✅ view:all_expenses             (All expenses)
✅ view:emotional_analysis       (Emotional patterns)
✅ view:waste_score              (Waste scores)
✅ view:future_predictions       (Projections)
✅ export:all_data               (Full export)
```

### FAMILY_MEMBER (Shared Expenses Only)
```
Expense Field                          Visibility
├─ id                                 ✅ Limited
├─ amount                             ✅ If enabled
├─ category                           ✅ If enabled
├─ reason                             ✅ If enabled
├─ description                        ✅ If enabled
├─ classification                     ❌ Hidden
├─ wasteScore                         ❌ Hidden
├─ emotionDetected                    ❌ Hidden
├─ lifeAlignmentScore                 ❌ Hidden
├─ isMoneyleak                        ❌ Hidden
├─ monthlyWasteTrend                  ❌ Hidden
├─ yearlySavingsPotential             ❌ Hidden
├─ financialRiskLevel                 ❌ Hidden
├─ betterAlternative                  ❌ Hidden
├─ tags                               ❌ Hidden
├─ spentAt                            ✅ Full
└─ analysis                           ❌ Hidden

Permissions:
✅ view:shared_expenses
✅ view:monthly_totals
✅ view:family_bills
✅ view:category_summaries
❌ manage:sharing
❌ view:emotional_analysis
❌ view:waste_score
```

### ACCOUNTANT (Tax Data Only)
```
Expense Field                          Visibility
├─ id                                 ✅ For records
├─ amount                             ✅ Full
├─ category                           ✅ Full
├─ reason                             ✅ Full
├─ description                        ✅ Full
├─ classification                     ❌ Hidden
├─ wasteScore                         ❌ Hidden
├─ emotionDetected                    ❌ Hidden
├─ lifeAlignmentScore                 ❌ Hidden
├─ isMoneyleak                        ❌ Hidden
├─ monthlyWasteTrend                  ❌ Hidden
├─ yearlySavingsPotential             ❌ Hidden
├─ financialRiskLevel                 ❌ Hidden
├─ betterAlternative                  ❌ Hidden
├─ tags                               ✅ For categorization
├─ spentAt                            ✅ Full
└─ analysis                           ❌ Hidden

Permissions:
✅ view:categorized_transactions
✅ view:tax_data
✅ view:deductions
✅ export:reports
✅ export:tax_format
❌ view:emotional_analysis
❌ manage:sharing
```

### ADMIN (Full System Access)
```
Expense Field                          Visibility
├─ All fields                         ✅ Full
├─ User data                          ✅ Full
├─ Role assignments                   ✅ Full
├─ Access logs                        ✅ Full
├─ Security logs                      ✅ Full

Permissions:
✅ manage:permissions
✅ manage:roles
✅ manage:user_accounts
✅ manage:all_expenses
✅ export:all_data
✅ view:security_logs
✅ Everything else
```

---

## Access Key Generation Flow

### Step 1: Main User Initiates Share

```
Main User Dashboard
    ↓
Click "Share" on Expense
    ↓
Select Recipient (email)
    ↓
Choose Visibility:
├─ ✅ Amount
├─ ✅ Category
├─ ✅ Description
├─ ❌ Emotion Data
├─ ❌ Waste Score
├─ ❌ Full Analysis
    ↓
Set Expiration (e.g., 30 days)
    ↓
Generate Access Key
```

### Step 2: Access Key Creation

```typescript
{
  keyId: "KEY_ab12cd34ef56",
  expenseIds: [1, 2, 3, 4, 5],
  recipientEmail: "mom@example.com",
  accessLevel: "VIEW",
  visibilityFlags: {
    canSeeAmount: true,
    canSeeCategory: true,
    canSeeDescription: true,
    canSeeEmotionData: false,
    canSeeAnalysis: false,
    canSeeWasteScore: false
  },
  expiresAt: "2026-06-09T00:00:00Z",
  accessUrl: "https://app.com/access/KEY_ab12cd34ef56",
  createdAt: "2026-05-09T00:00:00Z"
}
```

### Step 3: Recipient Access

```
Recipient receives link
    ↓
Visits: https://app.com/access/KEY_ab12cd34ef56
    ↓
Can See Shared Expenses:
├─ Amount: $50
├─ Category: "Groceries"
├─ Description: "Weekly shopping"
└─ Timestamp: May 9, 2026
    ↓
Cannot See:
├─ Waste Score
├─ Emotional Analysis
├─ Better Alternatives
└─ Personal Insights
    ↓
Expires: June 9, 2026
```

---

## Role Assignment Flow

### New User Registration

```
User Signs Up
    ↓
Account Created
    ↓
Assign MAIN_USER Role (Default)
    ↓
User can now:
├─ Create expenses
├─ See personal analysis
├─ Share with family
└─ Manage access control
```

### Add Family Member

```
Main User
    ↓
Invites: mom@example.com
    ↓
System creates ExpenseShare records
    ↓
Assigns FAMILY_MEMBER role to mom
    ↓
Mom sees:
├─ Shared household expenses
├─ Monthly totals
└─ Category summaries
    ↓
Mom cannot see:
├─ Emotional spending patterns
├─ Waste scores
└─ Personal insights
```

### Add Accountant

```
Main User
    ↓
Grants access to: accountant@firm.com
    ↓
System flags "tax-relevant" expenses
    ↓
Assigns ACCOUNTANT role
    ↓
Accountant sees:
├─ All categorized expenses
├─ Tax deductions
└─ Reports (PDF/CSV)
    ↓
Accountant exports:
├─ Tax summary report
├─ Deduction breakdown
└─ PDF for filing
```

---

## Database Relationships

```
┌──────────────┐
│    User      │
├──────────────┤
│ id (PK)      │
│ email        │
│ fullName     │
│ passwordHash │
└──────────────┘
        │
        ├─────────────┐
        │             │
        ▼             ▼
┌────────────┐  ┌──────────────────┐
│  Expense   │  │ UserRoleAssign   │
├────────────┤  ├──────────────────┤
│ id         │  │ userId (FK)      │
│ userId(FK) │  │ roleId (FK)      │
│ amount     │  │ grantedAt        │
│ category   │  └──────────────────┘
│ ...        │           │
│ analysis   │           ▼
└────────────┘  ┌──────────────────┐
        │       │    UserRole      │
        │       ├──────────────────┤
        │       │ id (PK)          │
        │       │ name (UNIQUE)    │
        │       │ permissions (JSON)
        │       │ description      │
        │       └──────────────────┘
        │
        ▼
┌──────────────────┐
│ ExpenseShare     │
├──────────────────┤
│ id               │
│ expenseId (FK)   │
│ sharedWithUserId │
│ sharedByUserId   │
│ accessLevel      │
│ canSeeAmount     │
│ canSeeCategory   │
│ ... (other flags)│
│ expiredAt        │
└──────────────────┘
```

---

## Security Considerations

### 1. Access Key Security
```
❌ Keys never exposed in URLs permanently
✅ Keys stored in database with hashes
✅ Time-limited access (configurable)
✅ One-time use options available
✅ Revocable at any time
```

### 2. Data Visibility
```
✅ Field-level permissions
✅ Role-based filtering
✅ Share-based restrictions
✅ Automatic expiration
✅ Audit logs for access
```

### 3. Permission Hierarchy
```
ADMIN (root)
    │
    ├─ MAIN_USER (self + sharing)
    │
    ├─ FAMILY_MEMBER (limited view)
    │
    └─ ACCOUNTANT (tax only)
```

---

## Example Scenarios

### Scenario 1: Show Family Grocery Bills

```
Main User: "Let my parents see our grocery spending"
    ↓
Action: Share last 30 grocery expenses
    ↓
Visibility:
├─ Amount: ✅ $50, $75, $40
├─ Category: ✅ "Groceries"
├─ Date: ✅ May 1-31
└─ Waste Score: ❌ Hidden

Parents see: Family is spending ~$50/week on groceries
Parents cannot see: Emotional triggers, waste analysis
```

### Scenario 2: Accountant Tax Preparation

```
Main User: "Prepare for tax filing"
    ↓
Grant access to: accounts@firm.com
    ↓
Accountant sees:
├─ Medical expenses (deductible)
├─ Business supplies
├─ Home office
└─ Travel expenses
    ↓
Accountant cannot see:
├─ Entertainment spending
├─ Impulse purchases
├─ Emotional patterns

Exports: Tax summary for CPA
```

### Scenario 3: Share Budget with Spouse

```
Main User: "Monitor household budget together"
    ↓
Share with: spouse@email.com
    ↓
Visibility:
├─ All category totals
├─ Monthly trends
├─ Bills due
└─ Alerts for overspending
    ↓
Cannot see:
├─ Personal shopping
├─ Waste analysis
├─ Emotional insights

Spouse sees: Household overview (big picture)
Main User keeps: Personal insights private
```

---

## Implementation Checklist

- [ ] Run Prisma migration
- [ ] Initialize default roles
- [ ] Assign MAIN_USER role to all existing users
- [ ] Create expense endpoints with classification
- [ ] Add sharing endpoints
- [ ] Implement access key validation
- [ ] Build frontend sharing UI
- [ ] Add role-based data filtering
- [ ] Create accountant export
- [ ] Set up audit logging
- [ ] Test all permission scenarios
- [ ] Document for users

