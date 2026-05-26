# Migration Guide: From Basic Expense Model to Advanced Intelligent System

## Overview

This guide helps you migrate from a simple expense tracking system to the new intelligent, role-based system with classification, analysis, and secure sharing.

---

## Phase 1: Database Preparation (Week 1)

### Step 1.1: Backup Your Database

```bash
# Backup current database
cp backend/prisma/dev.db backend/prisma/dev.db.backup.$(date +%s)

# Or for production
mysqldump -u user -p database > backup.sql
```

### Step 1.2: Update Schema

The new schema adds:
- ✅ Classification fields (USEFUL/NEUTRAL/USELESS)
- ✅ Analysis fields (waste score, emotion detection)
- ✅ Role-based access control
- ✅ Expense sharing & permissions
- ✅ Future impact predictions

**Existing fields are NOT removed** - backward compatibility maintained.

### Step 1.3: Run Migration

```bash
cd backend

# Create migration
npx prisma migrate dev --name add_expense_analysis_and_access_control

# Or for production
npx prisma migrate deploy
```

### Step 1.4: Verify Migration

```bash
# Check database
npx prisma db push

# View schema
npx prisma studio
```

---

## Phase 2: Initialize System (Week 1)

### Step 2.1: Initialize Default Roles

Add to your `backend/src/index.ts` or server startup:

```typescript
import { initializeDefaultRoles } from './utils/accessControl';

// On app startup
app.listen(3000, async () => {
  // Initialize roles once
  try {
    await initializeDefaultRoles();
    console.log('✅ Roles initialized');
  } catch (error) {
    console.error('❌ Failed to initialize roles:', error);
  }
});
```

### Step 2.2: Assign Existing Users to MAIN_USER Role

Run this migration script:

```typescript
// scripts/migrate-existing-users.ts
import { assignRoleToUser } from '../src/utils/accessControl';
import { prisma } from '../src/lib/prisma';

async function migrateUsers() {
  const users = await prisma.user.findMany();
  
  for (const user of users) {
    try {
      await assignRoleToUser(user.id, 'MAIN_USER');
      console.log(`✅ ${user.email} -> MAIN_USER`);
    } catch (error) {
      console.error(`❌ ${user.email}:`, error.message);
    }
  }
  
  console.log(`✅ Migration complete: ${users.length} users updated`);
}

migrateUsers().catch(console.error);
```

Run it:
```bash
npx ts-node scripts/migrate-existing-users.ts
```

### Step 2.3: Backfill Analysis for Existing Expenses

Run this script to analyze existing expenses:

```typescript
// scripts/backfill-expense-analysis.ts
import {
  calculateWasteScore,
  detectEmotion,
  classifyExpense,
  calculateLifeAlignmentScore,
  suggestBetterAlternative,
  calculateSavingsPotential,
  isLateNightPurchase,
} from '../src/utils/expenseClassifier';
import { prisma } from '../src/lib/prisma';

async function backfillAnalysis() {
  const expenses = await prisma.expense.findMany({
    where: { classification: 'PENDING' }, // Only unprocessed
  });
  
  console.log(`🔄 Processing ${expenses.length} expenses...`);
  
  for (const expense of expenses) {
    try {
      const emotion = detectEmotion(expense.reason + ' ' + (expense.description || ''));
      
      // Get average for category
      const avg = await prisma.expense.aggregate({
        where: {
          userId: expense.userId,
          category: expense.category,
        },
        _avg: { amount: true },
      });
      
      const avgAmount = avg._avg.amount || expense.amount;
      
      const wasteScore = calculateWasteScore(
        expense.category,
        expense.amount,
        expense.reason + ' ' + (expense.description || ''),
        false, // isRecurring (set manually if needed)
        null, // frequency
        avgAmount,
        isLateNightPurchase(expense.spentAt),
        emotion,
        false
      );
      
      const classification = classifyExpense(wasteScore);
      const alignmentScore = calculateLifeAlignmentScore(expense.category, expense.reason);
      const alternative = suggestBetterAlternative(expense.category, expense.reason, expense.amount);
      const savings = calculateSavingsPotential(expense.amount, null, false);
      
      // Update expense
      await prisma.expense.update({
        where: { id: expense.id },
        data: {
          classification,
          wasteScore,
          emotionDetected: emotion,
          lifeAlignmentScore: alignmentScore,
          betterAlternative: alternative,
          yearlySavingsPotential: savings.yearly,
        },
      });
      
      console.log(`✅ Expense #${expense.id}: ${classification} (score: ${wasteScore})`);
    } catch (error) {
      console.error(`❌ Expense #${expense.id}:`, error.message);
    }
  }
  
  console.log(`✅ Backfill complete`);
}

backfillAnalysis().catch(console.error);
```

Run it:
```bash
npx ts-node scripts/backfill-expense-analysis.ts
```

---

## Phase 3: API Integration (Week 2)

### Step 3.1: Update Create Expense Endpoint

**Before:**
```typescript
app.post('/api/expenses', async (req, res) => {
  const { userId, amount, category, reason } = req.body;
  
  const expense = await prisma.expense.create({
    data: { userId, amount, category, reason },
  });
  
  res.json(expense);
});
```

**After:**
```typescript
import { calculateWasteScore, detectEmotion, classifyExpense, /* ... */ } from './utils/expenseClassifier';

app.post('/api/expenses', async (req, res) => {
  const { userId, amount, category, reason, description, frequency, isRecurring } = req.body;
  
  // Step 1: Analyze
  const emotion = detectEmotion(description || reason);
  const avg = await getAverageSpending(userId, category);
  const wasteScore = calculateWasteScore(
    category, amount, description || reason,
    isRecurring, frequency, avg,
    isLateNightPurchase(new Date()),
    emotion, false
  );
  
  // Step 2: Classify
  const classification = classifyExpense(wasteScore);
  const alignmentScore = calculateLifeAlignmentScore(category, description);
  const alternative = suggestBetterAlternative(category, reason, amount);
  const savings = calculateSavingsPotential(amount, frequency, isRecurring);
  
  // Step 3: Create with full data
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
      analysis: {
        create: {
          impulsivityScore: wasteScore,
          suggestedBudget: avg * 1.2,
          costSavingTips: JSON.stringify(generateCostSavingTips(category, amount)),
        },
      },
    },
    include: { analysis: true },
  });
  
  res.json(expense);
});
```

### Step 3.2: Add Sharing Endpoints

```typescript
import { createAccessKey, getSharedExpenses } from './utils/accessControl';

// Share expenses
app.post('/api/access-keys', async (req, res) => {
  const userId = req.user.id;
  const { expenseIds, recipientEmail, canSeeWasteScore, expiresIn } = req.body;
  
  const accessKey = await createAccessKey(userId, {
    expenseIds,
    recipientEmail,
    accessLevel: 'VIEW',
    canSeeWasteScore: canSeeWasteScore || false,
    expiresIn: expiresIn || 30,
  });
  
  res.json(accessKey);
});

// Get shared expenses
app.get('/api/expenses/shared', async (req, res) => {
  const userId = req.user.id;
  
  const shared = await getSharedExpenses(userId, { includeAnalysis: true });
  res.json(shared);
});
```

### Step 3.3: Add Role-Based Filtering

```typescript
import { filterExpensesByRole } from './utils/accessControl';

app.get('/api/expenses/mine', async (req, res) => {
  const userId = req.user.id;
  
  const expenses = await prisma.expense.findMany({
    where: { userId },
    include: { analysis: true },
  });
  
  // Filter based on user's role
  const filtered = await filterExpensesByRole(expenses, userId);
  res.json(filtered);
});
```

---

## Phase 4: Frontend Updates (Week 2-3)

### Step 4.1: Update Expense Card Component

**Before:**
```tsx
<div className="expense-card">
  <h3>{expense.category}</h3>
  <p>{expense.reason}</p>
  <span>${expense.amount}</span>
</div>
```

**After:**
```tsx
const classificationColors = {
  USEFUL: '#10b981',
  NEUTRAL: '#f59e0b',
  USELESS: '#ef4444',
};

<div className="expense-card">
  <div className="header">
    <h3>{expense.category}</h3>
    <span 
      className="badge" 
      style={{ backgroundColor: classificationColors[expense.classification] }}
    >
      {expense.classification}
    </span>
  </div>
  
  <p className="reason">{expense.reason}</p>
  <p className="description">{expense.description}</p>
  
  <div className="metrics">
    <span className="waste-score">
      Waste: {expense.wasteScore}/100
    </span>
    {expense.emotionDetected && (
      <span className="emotion">
        😟 {expense.emotionDetected}
      </span>
    )}
  </div>
  
  <span className="amount">${expense.amount}</span>
  
  {expense.betterAlternative && (
    <div className="suggestion">
      💡 {expense.betterAlternative}
    </div>
  )}
</div>
```

### Step 4.2: Add Share Modal

```tsx
function ShareExpenseModal({ expenseId, onShare }) {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [canSeeWasteScore, setCanSeeWasteScore] = useState(false);
  const [expiresIn, setExpiresIn] = useState(30);
  
  const handleShare = async () => {
    const response = await fetch('/api/access-keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expenseIds: [expenseId],
        recipientEmail,
        canSeeWasteScore,
        expiresIn,
      }),
    });
    
    const accessKey = await response.json();
    onShare(accessKey);
  };
  
  return (
    <Modal>
      <input
        type="email"
        placeholder="Recipient email"
        value={recipientEmail}
        onChange={(e) => setRecipientEmail(e.target.value)}
      />
      
      <label>
        <input
          type="checkbox"
          checked={canSeeWasteScore}
          onChange={(e) => setCanSeeWasteScore(e.target.checked)}
        />
        Can see waste score
      </label>
      
      <input
        type="number"
        min="1"
        max="365"
        value={expiresIn}
        onChange={(e) => setExpiresIn(parseInt(e.target.value))}
      />
      
      <button onClick={handleShare}>
        Generate Share Link
      </button>
    </Modal>
  );
}
```

### Step 4.3: Add Analytics Dashboard

```tsx
function Dashboard() {
  const [stats, setStats] = useState(null);
  
  useEffect(() => {
    fetch('/api/analytics/dashboard')
      .then(r => r.json())
      .then(setStats);
  }, []);
  
  if (!stats) return <div>Loading...</div>;
  
  return (
    <div className="dashboard">
      <div className="summary">
        <Card title="Total Spent">${stats.totalExpenses}</Card>
        <Card title="Savings Potential">${stats.potentialSavings}</Card>
      </div>
      
      <div className="breakdown">
        <div>
          <h3>Useful: {stats.breakdown.useful.count}</h3>
          <p>${stats.breakdown.useful.amount}</p>
        </div>
        <div>
          <h3>Neutral: {stats.breakdown.neutral.count}</h3>
          <p>${stats.breakdown.neutral.amount}</p>
        </div>
        <div>
          <h3>Useless: {stats.breakdown.useless.count}</h3>
          <p>${stats.breakdown.useless.amount}</p>
        </div>
      </div>
      
      {stats.moneyleaks.length > 0 && (
        <div className="alerts">
          <h3>💰 Money Leaks Detected:</h3>
          {stats.moneyleaks.map(leak => (
            <div key={leak.reason}>
              <strong>{leak.reason}</strong>
              <p>Could save ${leak.savings}/year</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

---

## Phase 5: Testing & Validation (Week 3)

### Step 5.1: Unit Tests

```typescript
// tests/expenseClassifier.test.ts
import { calculateWasteScore, classifyExpense } from '../utils/expenseClassifier';

describe('Expense Classification', () => {
  test('Should classify useful expense', () => {
    const score = calculateWasteScore(
      'Groceries', 50, 'Weekly shopping',
      true, 'WEEKLY', 50,
      false, null, false
    );
    
    expect(score).toBeLessThan(35);
    expect(classifyExpense(score)).toBe('USEFUL');
  });
  
  test('Should classify useless expense', () => {
    const score = calculateWasteScore(
      'Impulse Shopping', 100, 'Random online purchase',
      false, null, 30,
      true, 'boredom', false
    );
    
    expect(score).toBeGreaterThan(65);
    expect(classifyExpense(score)).toBe('USELESS');
  });
});
```

### Step 5.2: Integration Tests

```typescript
describe('Access Control', () => {
  test('Should create access key', async () => {
    const key = await createAccessKey(1, {
      expenseIds: [1, 2, 3],
      recipientEmail: 'test@example.com',
      accessLevel: 'VIEW',
    });
    
    expect(key.keyId).toBeDefined();
    expect(key.accessUrl).toBeDefined();
    expect(key.expiresAt).toBeInstanceOf(Date);
  });
});
```

### Step 5.3: Manual Testing Checklist

- [ ] Create expense → Check classification assigned
- [ ] View expense → Confirm analysis displays
- [ ] Share expense → Generate access key works
- [ ] Recipient view → Sees only permitted fields
- [ ] Money leak detection → Identifies forgotten subscriptions
- [ ] Dashboard → Stats calculate correctly
- [ ] Export → Generates valid PDF/CSV
- [ ] Role-based filtering → Different roles see different data

---

## Phase 6: Deployment (Week 4)

### Step 6.1: Database Backup

```bash
# For SQLite
cp prisma/dev.db prisma/prod.db.backup.$(date +%s)

# For MySQL/PostgreSQL
mysqldump -u user -p database | gzip > backup-$(date +%s).sql.gz
```

### Step 6.2: Run Migrations on Production

```bash
# Build
npm run build

# Run migrations
npx prisma migrate deploy

# Seed default roles
npx ts-node scripts/migrate-existing-users.ts
```

### Step 6.3: Deploy Containerized

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY ./backend ./
RUN npx prisma generate

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

Deploy:
```bash
docker build -t household-expenses .
docker push your-registry/household-expenses:latest
```

---

## Rollback Plan

If issues occur:

```bash
# Restore from backup
restore-database-from-backup

# Revert schema
npx prisma migrate resolve --rolled-back add_expense_analysis_and_access_control

# Restart services
docker-compose restart
```

---

## Post-Deployment Monitoring

1. **Check logs** for migration errors
2. **Verify data** - Run queries to confirm backfill complete
3. **Test APIs** - Call new endpoints
4. **Monitor performance** - Check query times
5. **User feedback** - Get feedback from testers

---

## Troubleshooting

### Issue: Migration fails due to existing data

```
Solution: Check data types, ensure no conflicts
npx prisma migrate dev --name fix_schema_conflict
```

### Issue: Slow backfill script

```
Solution: Process in batches
const batchSize = 100;
for (let i = 0; i < expenses.length; i += batchSize) {
  const batch = expenses.slice(i, i + batchSize);
  // Process batch
}
```

### Issue: Users not assigned roles

```
Solution: Verify migration script ran
npx ts-node scripts/verify-user-roles.ts
```

---

## Success Metrics

After migration, you should see:

✅ All expenses classified (0% PENDING)
✅ Analysis data populated for 95%+ expenses
✅ Roles assigned to all users
✅ Sharing working end-to-end
✅ No performance regression
✅ Zero data loss

---

## Support

If you encounter issues:

1. Check logs: `docker logs household-expenses`
2. Run verification: `npx prisma db pull`
3. Review migration: `npx prisma migrate status`
4. Restore backup: See rollback plan above

