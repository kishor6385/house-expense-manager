import { Prisma } from '@prisma/client';

/**
 * Useful Expense Categories
 */
const USEFUL_CATEGORIES = [
  'groceries',
  'medicine',
  'healthcare',
  'utility bills',
  'internet',
  'phone bill',
  'rent',
  'mortgage',
  'insurance',
  'fuel',
  'work supplies',
  'education',
  'courses',
  'books',
  'gym membership',
  'transportation',
  'car maintenance',
  'home maintenance',
  'savings',
  'investments',
];

/**
 * Useless Expense Categories
 */
const USELESS_CATEGORIES = [
  'gambling',
  'alcohol',
  'tobacco',
  'junk food',
  'impulse shopping',
  'unnecessary subscriptions',
];

/**
 * Neutral Expense Categories
 */
const NEUTRAL_CATEGORIES = [
  'entertainment',
  'movies',
  'dining out',
  'hobbies',
  'gifts',
  'travel',
  'vacation',
  'cafe',
  'restaurant',
];

/**
 * Emotion Keywords in descriptions
 */
const EMOTION_KEYWORDS = {
  stress: ['stressed', 'frustrated', 'angry', 'upset', 'anxiety', 'worried', 'overwhelmed'],
  boredom: ['bored', 'nothing to do', 'idle', 'lazy', 'wasting time'],
  peer_pressure: ['friends', 'family said', 'everyone has', 'social', 'follow trend'],
  celebration: ['birthday', 'anniversary', 'celebration', 'party', 'congratulations', 'reward myself'],
  urgency: ['emergency', 'urgent', 'emergency', 'last minute', 'asap', 'rush'],
  planned: ['planned', 'budget', 'saved for', 'intended', 'scheduled'],
};

/**
 * Money Leak Keywords
 */
const MONEY_LEAK_KEYWORDS = {
  subscription: ['subscription', 'monthly', 'recurring', 'auto-renewal', 'auto-charge'],
  impulse: ['saw', 'found', 'just', 'random', 'impulse', 'tempted', 'couldn\'t resist'],
  duplicate: ['again', 'another', 'second', 'replacement', 'duplicate'],
  micro: ['small', 'just a', 'only', 'minor', 'quick'],
};

/**
 * Calculate waste score (0-100)
 */
export const calculateWasteScore = (
  category: string,
  amount: number,
  description: string,
  isRecurring: boolean,
  frequency: string | null,
  averageForCategory: number,
  isLateNight: boolean,
  emotionDetected: string | null,
  isMoneyleak: boolean
): number => {
  let score = 50; // Start at neutral

  // 1. Category Analysis (-30 to +30)
  if (USEFUL_CATEGORIES.includes(category.toLowerCase())) {
    score -= 30;
  } else if (USELESS_CATEGORIES.includes(category.toLowerCase())) {
    score += 30;
  }
  // NEUTRAL_CATEGORIES: no change

  // 2. Frequency Analysis (-20 to +25)
  if (isRecurring) {
    if (frequency === 'DAILY') {
      if (USEFUL_CATEGORIES.includes(category.toLowerCase())) {
        score -= 10;
      } else if (USELESS_CATEGORIES.includes(category.toLowerCase())) {
        score += 25;
      } else {
        score += 10;
      }
    } else if (frequency === 'WEEKLY') {
      score += 5;
    } else if (frequency === 'MONTHLY') {
      if (!USEFUL_CATEGORIES.includes(category.toLowerCase())) {
        score += 10;
      }
    }
  }

  // 3. Amount vs Average (-15 to +20)
  if (averageForCategory > 0) {
    const ratio = amount / averageForCategory;
    if (ratio > 2) {
      score += 20;
    } else if (ratio > 1.5) {
      score += 15;
    } else if (ratio > 1.2) {
      score += 10;
    } else if (ratio < 0.5) {
      score -= 10;
    }
  }

  // 4. Timing Analysis (-10 to +15)
  if (isLateNight) {
    score += 15; // Late night purchases are typically impulsive
  }

  // 5. Emotion Detection (0 to +25)
  if (emotionDetected) {
    if (['stress', 'boredom', 'urgency'].includes(emotionDetected)) {
      score += 25; // Emotional spending is wasteful
    } else if (emotionDetected === 'planned') {
      score -= 15; // Planned purchases are good
    } else if (emotionDetected === 'celebration') {
      score += 10; // Mild increase (can be justified)
    } else if (emotionDetected === 'peer_pressure') {
      score += 20;
    }
  }

  // 6. Money Leak Detection (+25)
  if (isMoneyleak) {
    score += 25;
  }

  // Clamp between 0-100
  return Math.max(0, Math.min(100, score));
};

/**
 * Detect emotion from description
 */
export const detectEmotion = (description: string): string | null => {
  const desc = description.toLowerCase();

  for (const [emotion, keywords] of Object.entries(EMOTION_KEYWORDS)) {
    if (keywords.some((keyword) => desc.includes(keyword))) {
      return emotion;
    }
  }

  return null;
};

/**
 * Detect money leak patterns
 */
export const detectMoneyLeakCategory = (description: string): string | null => {
  const desc = description.toLowerCase();

  for (const [category, keywords] of Object.entries(MONEY_LEAK_KEYWORDS)) {
    if (keywords.some((keyword) => desc.includes(keyword))) {
      return category;
    }
  }

  return null;
};

/**
 * Check if purchase was made late at night (10 PM - 5 AM)
 */
export const isLateNightPurchase = (date: Date): boolean => {
  const hour = date.getHours();
  return hour >= 22 || hour < 5;
};

/**
 * Classify expense as USEFUL, NEUTRAL, or USELESS
 */
export const classifyExpense = (wasteScore: number): string => {
  if (wasteScore < 35) {
    return 'USEFUL';
  } else if (wasteScore > 65) {
    return 'USELESS';
  }
  return 'NEUTRAL';
};

/**
 * Calculate life alignment score (0-100)
 * Higher = more aligned with goals
 */
export const calculateLifeAlignmentScore = (
  category: string,
  description: string,
  userGoals?: string[] // e.g., ['save_money', 'health', 'career']
): number => {
  let score = 50;

  // Health alignment
  if (
    ['medicine', 'healthcare', 'gym', 'fitness', 'healthy food'].includes(
      category.toLowerCase()
    )
  ) {
    score += 20;
  }

  // Career/productivity alignment
  if (
    ['work supplies', 'courses', 'education', 'software', 'tools'].includes(
      category.toLowerCase()
    )
  ) {
    score += 20;
  }

  // Money saving alignment
  if (
    ['insurance', 'savings', 'investments', 'loan payment'].includes(
      category.toLowerCase()
    )
  ) {
    score += 15;
  }

  // Goals matching
  if (userGoals) {
    if (userGoals.includes('save_money') && USEFUL_CATEGORIES.includes(category.toLowerCase())) {
      score += 10;
    }
    if (
      userGoals.includes('health') &&
      ['medicine', 'gym', 'healthy food'].includes(category.toLowerCase())
    ) {
      score += 15;
    }
    if (
      userGoals.includes('career') &&
      ['courses', 'work supplies', 'software'].includes(category.toLowerCase())
    ) {
      score += 15;
    }
  }

  // Wasteful categories reduce alignment
  if (USELESS_CATEGORIES.includes(category.toLowerCase())) {
    score -= 30;
  }

  return Math.max(0, Math.min(100, score));
};

/**
 * Suggest better alternative
 */
export const suggestBetterAlternative = (
  category: string,
  reason: string,
  amount: number
): string | null => {
  const cat = category.toLowerCase();

  const alternatives: Record<string, (reason: string, amount: number) => string | null> = {
    'dining out': () =>
      `Cook at home instead. Save ~${Math.round(amount * 0.6)}. Prep meals on weekends.`,
    'entertainment': () =>
      `Use free entertainment: parks, libraries, streaming you already pay for.`,
    'impulse shopping': () =>
      `Wait 24 hours before buying. Add to wishlist instead of buying immediately.`,
    'unnecessary subscriptions': () =>
      `Cancel unused subscriptions. Use free alternatives like YouTube instead of premium services.`,
    'junk food': () =>
      `Buy healthy snacks instead. Save ${Math.round(amount * 0.4)} and improve health.`,
    'cafe': () =>
      `Make coffee at home. Save ~${Math.round(amount * 0.7)} per month.`,
    'delivery': () => `Pick up yourself or cook at home. Save delivery fees ~${Math.round(amount * 0.3)}.`,
    'gambling': () => `Redirect funds to savings. Every ${Math.round(amount)} could be emergency fund.`,
  };

  for (const [key, fn] of Object.entries(alternatives)) {
    if (cat.includes(key)) {
      return fn(reason, amount);
    }
  }

  return null;
};

/**
 * Calculate potential savings
 */
export const calculateSavingsPotential = (
  amount: number,
  frequency: string | null,
  isRecurring: boolean
): { monthly: number; yearly: number } => {
  let monthly = 0;

  if (isRecurring) {
    switch (frequency) {
      case 'DAILY':
        monthly = amount * 30;
        break;
      case 'WEEKLY':
        monthly = amount * 4.3;
        break;
      case 'MONTHLY':
        monthly = amount;
        break;
      case 'YEARLY':
        monthly = amount / 12;
        break;
      default:
        monthly = amount;
    }
  }

  return {
    monthly: Math.round(monthly),
    yearly: Math.round(monthly * 12),
  };
};

/**
 * Generate cost-saving tips
 */
export const generateCostSavingTips = (category: string, amount: number): string[] => {
  const tips: string[] = [];
  const cat = category.toLowerCase();

  if (cat.includes('cafe')) {
    tips.push('Invest in a coffee maker: ~$50 pays for itself in 3 months');
    tips.push('Use a reusable cup for 10% discount at some places');
  }

  if (cat.includes('subscription')) {
    tips.push('Audit all subscriptions monthly');
    tips.push('Use free trials wisely, set reminders before charges');
  }

  if (cat.includes('dining') || cat.includes('restaurant')) {
    tips.push('Cook 80% of meals at home');
    tips.push('Meal prep on Sundays for the week');
    tips.push('Use grocery delivery for bulk savings');
  }

  if (cat.includes('entertainment')) {
    tips.push('Share streaming subscriptions with family');
    tips.push('Use library for books and movies (free!)');
  }

  if (amount > 100) {
    tips.push(`This single purchase could fund ${Math.floor(amount / 5)} coffees. Worth it?`);
  }

  return tips;
};

/**
 * Format expense for API response
 */
export interface ExpenseResponse {
  id: number;
  amount: number;
  category: string;
  reason: string;
  description?: string;
  classification: string;
  wasteScore: number;
  emotionDetected?: string;
  lifeAlignmentScore: number;
  isMoneyleak: boolean;
  frequency?: string;
  yearlySavingsPotential?: number;
  betterAlternative?: string;
  analysis?: {
    impulsivityScore?: number;
    isDuplicatePurchase?: boolean;
    isDuplicateService?: boolean;
    isLateNightOrder?: boolean;
    isMicroSpending?: boolean;
    suggestedBudget?: number;
    costSavingTips?: string[];
    estimatedMonthlySavings?: number;
    moneyLeakCategory?: string;
  };
}

export const formatExpenseResponse = (
  expense: any,
  includeAnalysis: boolean = false
): ExpenseResponse => {
  const response: ExpenseResponse = {
    id: expense.id,
    amount: expense.amount,
    category: expense.category,
    reason: expense.reason,
    description: expense.description,
    classification: expense.classification,
    wasteScore: expense.wasteScore,
    emotionDetected: expense.emotionDetected,
    lifeAlignmentScore: expense.lifeAlignmentScore,
    isMoneyleak: expense.isMoneyleak,
    frequency: expense.frequency,
    yearlySavingsPotential: expense.yearlySavingsPotential,
    betterAlternative: expense.betterAlternative,
  };

  if (includeAnalysis && expense.analysis) {
    response.analysis = {
      impulsivityScore: expense.analysis.impulsivityScore,
      isDuplicatePurchase: expense.analysis.isDuplicatePurchase,
      isDuplicateService: expense.analysis.isDuplicateService,
      isLateNightOrder: expense.analysis.isLateNightOrder,
      isMicroSpending: expense.analysis.isMicroSpending,
      suggestedBudget: expense.analysis.suggestedBudget,
      costSavingTips: expense.analysis.costSavingTips
        ? JSON.parse(expense.analysis.costSavingTips)
        : [],
      estimatedMonthlySavings: expense.analysis.estimatedMonthlySavings,
      moneyLeakCategory: expense.analysis.moneyLeakCategory,
    };
  }

  return response;
};
