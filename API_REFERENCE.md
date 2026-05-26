# API Endpoints Reference

## Base URLs
```
Backend: http://localhost:3000/api
Frontend: http://localhost:5173
```

---

## Expenses Endpoints

### 1. Create Expense (with auto-classification)

**POST** `/expenses`

```json
{
  "amount": 50.00,
  "category": "Groceries",
  "reason": "Weekly shopping",
  "description": "Bought vegetables, milk, bread at supermarket",
  "frequency": "WEEKLY",
  "isRecurring": true
}
```

**Response:**
```json
{
  "id": 1,
  "userId": 1,
  "amount": 50.00,
  "category": "Groceries",
  "reason": "Weekly shopping",
  "classification": "USEFUL",
  "wasteScore": 15,
  "emotionDetected": null,
  "lifeAlignmentScore": 85,
  "isMoneyleak": false,
  "yearlySavingsPotential": 0,
  "betterAlternative": null,
  "spentAt": "2026-05-09T10:30:00Z",
  "createdAt": "2026-05-09T10:30:00Z"
}
```

---

### 2. Get My Expenses

**GET** `/expenses/mine?skip=0&take=20&category=Groceries&classification=USEFUL`

**Query Parameters:**
- `skip` - Pagination offset (default: 0)
- `take` - Results per page (default: 20)
- `category` - Filter by category
- `classification` - Filter by USEFUL/NEUTRAL/USELESS
- `startDate` - Filter from date
- `endDate` - Filter to date

**Response:**
```json
[
  {
    "id": 1,
    "amount": 50.00,
    "category": "Groceries",
    "reason": "Weekly shopping",
    "classification": "USEFUL",
    "wasteScore": 15,
    "emotionDetected": null,
    "lifeAlignmentScore": 85,
    "isMoneyleak": false,
    "spentAt": "2026-05-09T10:30:00Z"
  }
]
```

---

### 3. Get Expense Details (Full Analysis)

**GET** `/expenses/:id`

**Response:**
```json
{
  "id": 1,
  "amount": 50.00,
  "category": "Groceries",
  "reason": "Weekly shopping",
  "description": "Bought vegetables, milk, bread",
  "classification": "USEFUL",
  "wasteScore": 15,
  "emotionDetected": null,
  "lifeAlignmentScore": 85,
  "isMoneyleak": false,
  "monthlyWasteTrend": 0,
  "yearlySavingsPotential": 0,
  "financialRiskLevel": "LOW",
  "betterAlternative": null,
  "spentAt": "2026-05-09T10:30:00Z",
  "analysis": {
    "impulsivityScore": 5,
    "repetitionCount": 4,
    "emotionalSpendingScore": 0,
    "isDuplicateService": false,
    "isDuplicatePurchase": false,
    "isLateNightOrder": false,
    "isMicroSpending": false,
    "comparedToAverage": -10,
    "similarExpensesCount": 4,
    "suggestedBudget": 60,
    "costSavingTips": ["Plan meals ahead to save 20%"],
    "moneyLeakCategory": null,
    "estimatedMonthlySavings": 0
  }
}
```

---

### 4. Get Expense Analysis Only

**GET** `/expenses/:id/analysis`

```
Requires: view:emotional_analysis permission
Response: { analysis object only }
```

---

### 5. Update Expense

**PATCH** `/expenses/:id`

```json
{
  "amount": 55.00,
  "reason": "Weekly shopping + snacks",
  "description": "Updated description"
}
```

---

### 6. Delete Expense

**DELETE** `/expenses/:id`

```
Returns: { success: true }
```

---

### 7. Get Expenses by Classification

**GET** `/expenses/classification/USELESS?skip=0&take=10`

```
Returns: Array of USELESS expenses
```

---

### 8. Get Money Leaks (Forgotten Subscriptions, etc.)

**GET** `/expenses/money-leaks`

**Response:**
```json
{
  "totalMonthlySavings": 450,
  "leaks": [
    {
      "id": 5,
      "reason": "Netflix subscription",
      "amount": 15,
      "lastUsed": "2026-04-15",
      "status": "unused",
      "potentialMonthlySavings": 15,
      "potentialYearlySavings": 180
    },
    {
      "id": 6,
      "reason": "Gym membership",
      "amount": 50,
      "lastUsed": "2026-01-10",
      "status": "unused",
      "potentialMonthlySavings": 50,
      "potentialYearlySavings": 600
    }
  ]
}
```

---

### 9. Get Category Statistics

**GET** `/expenses/stats/category?month=2026-05`

**Response:**
```json
{
  "Groceries": {
    "total": 200,
    "average": 50,
    "count": 4,
    "classification": "USEFUL",
    "trend": "stable"
  },
  "Entertainment": {
    "total": 100,
    "average": 25,
    "count": 4,
    "classification": "NEUTRAL",
    "trend": "increasing"
  },
  "Impulse Shopping": {
    "total": 150,
    "average": 50,
    "count": 3,
    "classification": "USELESS",
    "trend": "high"
  }
}
```

---

## Sharing & Access Control Endpoints

### 10. Create Access Key (Generate Shareable Link)

**POST** `/access-keys`

```json
{
  "expenseIds": [1, 2, 3, 4, 5],
  "recipientEmail": "mom@example.com",
  "accessLevel": "VIEW",
  "canSeeAmount": true,
  "canSeeCategory": true,
  "canSeeDescription": true,
  "canSeeEmotionData": false,
  "canSeeAnalysis": false,
  "canSeeWasteScore": false,
  "expiresIn": 30
}
```

**Response:**
```json
{
  "keyId": "KEY_ab12cd34ef56gh78ij90",
  "expenseIds": [1, 2, 3, 4, 5],
  "recipientEmail": "mom@example.com",
  "accessLevel": "VIEW",
  "visibilityFlags": {
    "canSeeAmount": true,
    "canSeeCategory": true,
    "canSeeDescription": true,
    "canSeeEmotionData": false,
    "canSeeAnalysis": false,
    "canSeeWasteScore": false
  },
  "expiresAt": "2026-06-09T00:00:00Z",
  "createdAt": "2026-05-09T00:00:00Z",
  "accessUrl": "https://app.com/access/KEY_ab12cd34ef56gh78ij90"
}
```

---

### 11. Get My Shared Expenses (Expenses shared with me)

**GET** `/expenses/shared?filterExpired=true`

**Response:**
```json
[
  {
    "id": 1,
    "amount": 50.00,
    "category": "Groceries",
    "reason": "Weekly shopping",
    "spentAt": "2026-05-09T10:30:00Z"
    // Other fields hidden based on permissions
  }
]
```

---

### 12. Get My Shared Expenses (Expenses I've shared)

**GET** `/my-shared-expenses`

**Response:**
```json
[
  {
    "expenseId": 1,
    "amount": 50.00,
    "category": "Groceries",
    "sharedWith": {
      "id": 2,
      "email": "mom@example.com",
      "fullName": "Mom"
    },
    "accessLevel": "VIEW",
    "canSee": {
      "amount": true,
      "category": true,
      "description": true,
      "emotion": false,
      "analysis": false,
      "wasteScore": false
    },
    "expiresAt": "2026-06-09T00:00:00Z"
  }
]
```

---

### 13. Get Access Summary for Expense

**GET** `/expenses/:id/access-summary`

```
Shows who the expense is shared with and what they can see
```

**Response:**
```json
[
  {
    "sharedWith": {
      "id": 2,
      "email": "mom@example.com",
      "fullName": "Mom"
    },
    "accessLevel": "VIEW",
    "canSee": {
      "amount": true,
      "category": true,
      "description": true,
      "emotion": false,
      "analysis": false,
      "wasteScore": false
    },
    "expiresAt": "2026-06-09T00:00:00Z"
  }
]
```

---

### 14. Update Share Permissions

**PUT** `/access/:expenseId/:userId`

```json
{
  "accessLevel": "VIEW",
  "canSeeWasteScore": true,
  "canSeeEmotionData": false,
  "canSeeAnalysis": false
}
```

---

### 15. Revoke Access to Shared Expense

**DELETE** `/access/:expenseId/:userId`

```
Returns: { success: true }
```

---

## Role Management Endpoints

### 16. Get My Roles

**GET** `/roles/me`

**Response:**
```json
{
  "roles": ["MAIN_USER"],
  "permissions": [
    "view:all_expenses",
    "view:emotional_analysis",
    "view:waste_score",
    "manage:sharing",
    "manage:roles",
    "export:all_data"
  ]
}
```

---

### 17. Get All Roles (ADMIN only)

**GET** `/roles`

**Response:**
```json
[
  {
    "id": 1,
    "name": "MAIN_USER",
    "description": "Primary user with full access",
    "permissions": ["view:all_expenses", "manage:sharing", ...]
  },
  {
    "id": 2,
    "name": "FAMILY_MEMBER",
    "description": "Limited view access",
    "permissions": ["view:shared_expenses", ...]
  }
]
```

---

### 18. Assign Role to User (ADMIN only)

**POST** `/users/:userId/roles`

```json
{
  "roleName": "FAMILY_MEMBER"
}
```

---

### 19. Check Permission

**GET** `/permissions/check/:permission`

```
Returns: { hasPermission: true/false }
```

---

## Analytics & Reports Endpoints

### 20. Get Monthly Dashboard

**GET** `/analytics/dashboard?month=2026-05`

**Response:**
```json
{
  "month": "2026-05",
  "totalExpenses": 500,
  "breakdown": {
    "useful": { "count": 10, "amount": 200 },
    "neutral": { "count": 5, "amount": 150 },
    "useless": { "count": 3, "amount": 150 }
  },
  "potentialSavings": 450,
  "moneyleaks": [
    {
      "reason": "Netflix",
      "amount": 15,
      "savings": 180
    }
  ],
  "trends": {
    "wasteful_spending": "increasing",
    "emotional_spending": "high_on_weekends"
  }
}
```

---

### 21. Get Yearly Report

**GET** `/analytics/yearly?year=2026`

**Response:**
```json
{
  "year": 2026,
  "totalSpent": 6000,
  "byCategory": { ... },
  "byMonth": [ ... ],
  "trends": { ... },
  "estimatedYearlySavings": 5400
}
```

---

### 22. Export Expenses (Accountant)

**GET** `/export?format=csv&type=tax&year=2026`

**Query Parameters:**
- `format` - csv, pdf, excel
- `type` - all, tax, personal, business
- `year` - Year to export
- `month` - Specific month (optional)

**Response:** File download

---

### 23. Get Spending Trends

**GET** `/analytics/trends?period=6months`

**Response:**
```json
{
  "period": "6months",
  "trend": "increasing",
  "monthlyAverage": 500,
  "prediction": {
    "nextMonth": 550,
    "nextYear": 6600
  },
  "alerts": [
    "Spending increased 20% last month",
    "Weekend spending is 40% higher than weekdays"
  ]
}
```

---

## Error Responses

### Standard Error Format

```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "status": 400
}
```

### Common Errors

```
400 Bad Request
{
  "error": "Invalid expense data",
  "code": "INVALID_EXPENSE"
}

401 Unauthorized
{
  "error": "Authentication required",
  "code": "UNAUTHORIZED"
}

403 Forbidden
{
  "error": "You don't have permission to view this",
  "code": "FORBIDDEN"
}

404 Not Found
{
  "error": "Expense not found",
  "code": "NOT_FOUND"
}

409 Conflict
{
  "error": "Already shared with this user",
  "code": "ALREADY_SHARED"
}
```

---

## Authentication

All endpoints (except login/signup) require:

**Header:**
```
Authorization: Bearer {JWT_TOKEN}
```

**Get Token:**
```
POST /auth/login
{
  "email": "user@example.com",
  "password": "password123"
}

Response:
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { id, email, fullName }
}
```

---

## Rate Limiting

- 100 requests per minute per user
- Export requests: 5 per hour
- Share links generation: 20 per hour

---

## Pagination

Use `skip` and `take` parameters:

```
GET /expenses/mine?skip=0&take=20
```

Default: skip=0, take=20
Max: take=100

---

## Sorting

Add `sortBy` and `sortOrder` parameters:

```
GET /expenses/mine?sortBy=spentAt&sortOrder=desc
GET /expenses/mine?sortBy=amount&sortOrder=asc
```

Valid fields: spentAt, amount, category, wasteScore

---

## Filtering

Chain multiple filters:

```
GET /expenses/mine?category=Groceries&classification=USEFUL&startDate=2026-05-01&endDate=2026-05-31
```

---

## Testing Endpoints

Use Postman collection: [Download](./postman-collection.json)

Or use cURL examples:

```bash
# Create expense
curl -X POST http://localhost:3000/api/expenses \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount": 50, "category": "Groceries", "reason": "Shopping"}'

# Get my expenses
curl -X GET "http://localhost:3000/api/expenses/mine?skip=0&take=20" \
  -H "Authorization: Bearer TOKEN"

# Create share link
curl -X POST http://localhost:3000/api/access-keys \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "expenseIds": [1, 2, 3],
    "recipientEmail": "mom@example.com",
    "expiresIn": 30
  }'
```

---

## Webhook Events (Optional)

Subscribe to events:

```
- expense.created
- expense.classified
- expense.money_leak_detected
- share.created
- share.expired
- role.assigned
```

---

## Versioning

Current API Version: `v1`

Future: `/api/v2/...`

---

