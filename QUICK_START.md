# Quick Implementation Guide

## Step 1: Run Database Migration

```bash
cd backend
npx prisma migrate dev --name add_expense_analysis_and_access_control
```

This will:
- ✅ Add new fields to Expense table
- ✅ Create ExpenseAnalysis table
- ✅ Create UserRole, UserRoleAssignment tables  
- ✅ Create ExpenseShare table
- ✅ Update User relationships
- ✅ Add proper indexes

## Step 2: Initialize Default Roles

Create a setup endpoint or run this in your database seeding:

```typescript
import { initializeDefaultRoles } from './utils/accessControl';

// Run once on app startup
await initializeDefaultRoles();
```

## Step 3: Assign Main User Role

When a user signs up or logs in:

```typescript
import { assignRoleToUser } from './utils/accessControl';

// Assign to logged-in user
await assignRoleToUser(userId, 'MAIN_USER');
```

## Step 4: Create Example Expense Routes

### Create expense with auto-classification

```typescript
import {
  calculateWasteScore,
  detectEmotion,
  classifyExpense,
  calculateLifeAlignmentScore,
  suggestBetterAlternative,
  calculateSavingsPotential,
} from './utils/expenseClassifier';

app.post('/api/expenses', async (req, res) => {
  const { userId, amount, category, reason, description, frequency, isRecurring } = req.body;
  
  // Detect emotion from description
  const emotion = detectEmotion(description);
  
  // Get average for category
  const avgForCategory = await getAverageCategorySpending(userId, category);
  
  // Calculate waste score
  const wasteScore = calculateWasteScore(
    category,
    amount,
    description,
    isRecurring,
    frequency,
    avgForCategory,
    isLateNightPurchase(new Date()),
    emotion,
    false // isMoneyleak (detect later)
  );
  
  // Classify expense
  const classification = classifyExpense(wasteScore);
  
  // Calculate alignment with goals
  const alignmentScore = calculateLifeAlignmentScore(category, description);
  
  // Suggest alternative
  const alternative = suggestBetterAlternative(category, reason, amount);
  
  // Calculate savings potential
  const savings = calculateSavingsPotential(amount, frequency, isRecurring);
  
  // Create expense with analysis
  const expense = await prisma.expense.create({
    data: {
      userId,
      amount,
      category,
      reason,
      description,
      classification,
      wasteScore,
      emotionDetected: emotion,
      lifeAlignmentScore: alignmentScore,
      isRecurring,
      frequency,
      betterAlternative: alternative,
      yearlySavingsPotential: savings.yearly,
      visibility: 'PRIVATE',
      analysis: {
        create: {
          impulsivityScore: wasteScore,
          emotionalSpendingScore: emotion ? 60 : 20,
          suggestedBudget: avgForCategory * 1.2,
          costSavingTips: JSON.stringify(generateCostSavingTips(category, amount)),
          estimatedMonthlySavings: savings.monthly,
        },
      },
    },
    include: { analysis: true },
  });
  
  res.json({ success: true, expense });
});
```

### Get user's expenses with analysis

```typescript
app.get('/api/expenses/mine', async (req, res) => {
  const userId = req.user.id;
  
  const expenses = await prisma.expense.findMany({
    where: { userId },
    include: { analysis: true },
    orderBy: { spentAt: 'desc' },
  });
  
  // Filter based on user's role permissions
  const filtered = await filterExpensesByRole(expenses, userId);
  
  res.json(filtered);
});
```

### Get full analysis (MAIN_USER only)

```typescript
app.get('/api/expenses/:id/analysis', async (req, res) => {
  const userId = req.user.id;
  const expenseId = parseInt(req.params.id);
  
  // Check permission
  const hasPermission = await hasPermission(userId, 'view:emotional_analysis');
  if (!hasPermission) {
    return res.status(403).json({ error: 'Unauthorized' });
  }
  
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: { analysis: true },
  });
  
  if (expense?.userId !== userId) {
    return res.status(403).json({ error: 'Unauthorized' });
  }
  
  res.json({
    wasteScore: expense.wasteScore,
    classification: expense.classification,
    emotionDetected: expense.emotionDetected,
    lifeAlignmentScore: expense.lifeAlignmentScore,
    isMoneyleak: expense.isMoneyleak,
    betterAlternative: expense.betterAlternative,
    yearlySavingsPotential: expense.yearlySavingsPotential,
    analysis: expense.analysis ? JSON.parse(expense.analysis.costSavingTips || '[]') : [],
  });
});
```

### Share expenses with access key

```typescript
import { createAccessKey } from './utils/accessControl';

app.post('/api/access-keys', async (req, res) => {
  const mainUserId = req.user.id;
  const { expenseIds, recipientEmail, accessLevel, canSeeWasteScore, expiresIn } = req.body;
  
  const accessKey = await createAccessKey(mainUserId, {
    expenseIds,
    recipientEmail,
    accessLevel,
    canSeeEmotionData: false,
    canSeeWasteScore: canSeeWasteScore || false,
    expiresIn,
  });
  
  res.json(accessKey);
});
```

### View shared expenses

```typescript
app.get('/api/expenses/shared', async (req, res) => {
  const userId = req.user.id;
  
  const sharedExpenses = await getSharedExpenses(userId, {
    includeAnalysis: true,
    filterExpired: true,
  });
  
  res.json(sharedExpenses);
});
```

### Manage sharing permissions

```typescript
app.put('/api/access/:expenseId/:userId', async (req, res) => {
  const mainUserId = req.user.id;
  const { expenseId, userId } = req.params;
  const { canSeeWasteScore, canSeeEmotionData, accessLevel } = req.body;
  
  const updated = await updateSharePermissions(
    parseInt(expenseId),
    parseInt(userId),
    mainUserId,
    {
      accessLevel,
      canSeeWasteScore,
      canSeeEmotionData,
    }
  );
  
  res.json(updated);
});
```

### Revoke access

```typescript
app.delete('/api/access/:expenseId/:userId', async (req, res) => {
  const mainUserId = req.user.id;
  const { expenseId, userId } = req.params;
  
  await revokeAccess(parseInt(expenseId), parseInt(userId), mainUserId);
  
  res.json({ success: true });
});
```

## Step 5: Frontend Implementation

### Display Expense with Classification

```typescript
interface ExpenseDisplay {
  id: number;
  amount: number;
  category: string;
  reason: string;
  classification: 'USEFUL' | 'NEUTRAL' | 'USELESS';
  wasteScore: number; // 0-100
  emotion?: string;
  suggestion?: string;
}

// Color coding
const classificationColors = {
  USEFUL: '#10b981',    // Green
  NEUTRAL: '#f59e0b',   // Amber
  USELESS: '#ef4444',   // Red
};

// Visual indicators
const wasteScoreIcon = (score: number) => {
  if (score < 35) return '✅'; // Useful
  if (score > 65) return '❌'; // Useless
  return '⚠️';  // Neutral
};
```

### Share with Family

```typescript
// Button in expense details
<button onClick={shareExpense}>
  Share with Family
</button>

// Modal to select recipients and permissions
<Modal>
  <input type="email" placeholder="recipient@email.com" />
  <CheckBox label="Can see amount" defaultChecked />
  <CheckBox label="Can see waste score" />
  <CheckBox label="Can see emotion analysis" />
  <input type="number" placeholder="Expires in (days)" defaultValue={30} />
  <button onClick={generateAccessKey}>Generate Link</button>
</Modal>
```

### Access Key URL Format

```
https://app.com/access/KEY_abc123xyz?view=shared_expenses
```

Recipients click this link and can see the shared expenses without needing the main user's password.

## Step 6: Environment Variables

Add to `.env`:

```env
DATABASE_URL="file:./dev.db"
FRONTEND_URL="http://localhost:5173"
JWT_SECRET="your_secret_key"
```

## Step 7: Testing

```bash
# Test classification
npm test -- expenseClassifier.test.ts

# Test access control
npm test -- accessControl.test.ts

# Run database seed
npx prisma db seed
```

## Common Patterns

### Detect Money Leaks

```typescript
// Find recurring expenses not used recently
const findMoneyleaks = async (userId: number) => {
  const recurring = await prisma.expense.findMany({
    where: {
      userId,
      isRecurring: true,
      frequency: 'MONTHLY',
    },
    orderBy: { spentAt: 'desc' },
    take: 100,
  });
  
  const grouped = groupBy(recurring, 'category');
  const moneyleaks = [];
  
  for (const [category, expenses] of Object.entries(grouped)) {
    const unique = new Set(expenses.map(e => e.reason));
    if (unique.size === 1 && expenses[0].spentAt < 30daysAgo) {
      moneyleaks.push({
        category,
        reason: expenses[0].reason,
        potentialSavings: expenses[0].amount * 12,
      });
    }
  }
  
  return moneyleaks;
};
```

### Export for Accountant

```typescript
const exportForAccountant = async (userId: number, year: number) => {
  const expenses = await prisma.expense.findMany({
    where: {
      userId,
      spentAt: {
        gte: new Date(`${year}-01-01`),
        lt: new Date(`${year + 1}-01-01`),
      },
    },
  });
  
  return {
    totalExpenses: expenses.reduce((sum, e) => sum + e.amount, 0),
    byCategory: groupBy(expenses, 'category'),
    deductibleExpenses: filterDeductible(expenses),
    csvExport: generateCSV(expenses),
  };
};
```

---

## Summary

Your expense model now has:

✅ **Smart Classification** - Automatically classify as Useful/Neutral/Useless
✅ **Waste Detection** - 0-100 waste score with detailed analysis
✅ **Emotion Detection** - Identifies stress/boredom/impulse spending
✅ **Money Leak Alerts** - Detects forgotten subscriptions & duplicate services
✅ **Role-Based Access** - Main User, Family, Accountant, Admin
✅ **Secure Sharing** - Time-limited access keys with granular permissions
✅ **Smart Recommendations** - Better alternatives & savings suggestions
✅ **Privacy-First** - Users control exactly what others can see

Start with the migration and initialization, then add endpoints one by one!
