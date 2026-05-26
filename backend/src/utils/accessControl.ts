import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Access Control Service
 * Manages role-based access, expense sharing, and permission verification
 */

// Permission Definitions
export const ROLE_PERMISSIONS = {
  MAIN_USER: [
    'view:all_expenses',
    'view:emotional_analysis',
    'view:waste_score',
    'view:future_predictions',
    'view:money_leak_alerts',
    'manage:sharing',
    'manage:roles',
    'export:all_data',
  ],
  FAMILY_MEMBER: [
    'view:shared_expenses',
    'view:monthly_totals',
    'view:family_bills',
    'view:category_summaries',
  ],
  ACCOUNTANT: [
    'view:categorized_transactions',
    'view:tax_data',
    'export:reports',
    'export:tax_format',
    'view:deductions',
  ],
  ADMIN: [
    'manage:permissions',
    'manage:roles',
    'view:security_logs',
    'manage:user_accounts',
    'manage:all_expenses',
    'export:all_data',
  ],
};

export type UserRole = keyof typeof ROLE_PERMISSIONS;

/**
 * Initialize default roles in database
 */
export const initializeDefaultRoles = async (): Promise<void> => {
  const roles = ['MAIN_USER', 'FAMILY_MEMBER', 'ACCOUNTANT', 'ADMIN'] as const;

  for (const roleName of roles) {
    const existingRole = await prisma.userRole.findUnique({
      where: { name: roleName },
    });

    if (!existingRole) {
      await prisma.userRole.create({
        data: {
          name: roleName,
          permissions: JSON.stringify(ROLE_PERMISSIONS[roleName]),
          description: getDefaultRoleDescription(roleName),
        },
      });
    }
  }
};

export const getDefaultRoleDescription = (role: UserRole): string => {
  const descriptions = {
    MAIN_USER:
      'Primary account owner with full access to all expenses, analysis, and sharing controls.',
    FAMILY_MEMBER: 'Family member with limited access to shared expenses and family bills.',
    ACCOUNTANT: 'Accountant with access to tax-relevant data and export reports.',
    ADMIN: 'System administrator with access to all accounts and security logs.',
  };
  return descriptions[role];
};

/**
 * Assign role to user
 */
export const assignRoleToUser = async (userId: number, roleName: UserRole): Promise<void> => {
  const role = await prisma.userRole.findUnique({
    where: { name: roleName },
  });

  if (!role) {
    throw new Error(`Role ${roleName} does not exist`);
  }

  // Check if user already has this role
  const existingAssignment = await prisma.userRoleAssignment.findUnique({
    where: {
      userId_roleId: {
        userId,
        roleId: role.id,
      },
    },
  });

  if (!existingAssignment) {
    await prisma.userRoleAssignment.create({
      data: {
        userId,
        roleId: role.id,
      },
    });
  }
};

/**
 * Get user roles
 */
export const getUserRoles = async (userId: number): Promise<UserRole[]> => {
  const assignments = await prisma.userRoleAssignment.findMany({
    where: { userId },
    include: { role: true },
  });

  return assignments.map((a) => a.role.name as UserRole);
};

/**
 * Get user permissions
 */
export const getUserPermissions = async (userId: number): Promise<Set<string>> => {
  const roles = await getUserRoles(userId);
  const permissions = new Set<string>();

  for (const role of roles) {
    const rolePermissions = ROLE_PERMISSIONS[role];
    rolePermissions.forEach((p) => permissions.add(p));
  }

  return permissions;
};

/**
 * Check if user has permission
 */
export const hasPermission = async (userId: number, permission: string): Promise<boolean> => {
  const permissions = await getUserPermissions(userId);
  return permissions.has(permission);
};

/**
 * Create Access Key for sharing expenses
 */
export interface CreateAccessKeyOptions {
  expenseIds: number[];
  recipientEmail: string;
  accessLevel: 'VIEW' | 'EDIT' | 'ANALYZE';
  canSeeAmount?: boolean;
  canSeeCategory?: boolean;
  canSeeDescription?: boolean;
  canSeeEmotionData?: boolean;
  canSeeAnalysis?: boolean;
  canSeeWasteScore?: boolean;
  expiresIn?: number; // Days
}

export interface AccessKey {
  keyId: string;
  expenseIds: number[];
  recipientEmail: string;
  accessLevel: string;
  visibilityFlags: {
    canSeeAmount: boolean;
    canSeeCategory: boolean;
    canSeeDescription: boolean;
    canSeeEmotionData: boolean;
    canSeeAnalysis: boolean;
    canSeeWasteScore: boolean;
  };
  expiresAt: Date;
  createdAt: Date;
  accessUrl: string;
}

export const createAccessKey = async (
  mainUserId: number,
  options: CreateAccessKeyOptions
): Promise<AccessKey> => {
  // Verify main user has permission to share
  const hasSharePermission = await hasPermission(mainUserId, 'manage:sharing');
  if (!hasSharePermission) {
    throw new Error('User does not have permission to share expenses');
  }

  // Get or create recipient user
  let recipient = await prisma.user.findUnique({
    where: { email: options.recipientEmail },
  });

  if (!recipient) {
    throw new Error(
      `User with email ${options.recipientEmail} does not exist. They must sign up first.`
    );
  }

  // Create expense shares
  const shareRecords = options.expenseIds.map((expenseId) => ({
    expenseId,
    sharedWithUserId: recipient!.id,
    sharedByUserId: mainUserId,
    accessLevel: options.accessLevel,
    canSeeAmount: options.canSeeAmount ?? true,
    canSeeCategory: options.canSeeCategory ?? true,
    canSeeDescription: options.canSeeDescription ?? true,
    canSeeEmotionData: options.canSeeEmotionData ?? false,
    canSeeAnalysis: options.canSeeAnalysis ?? false,
    canSeeWasteScore: options.canSeeWasteScore ?? false,
    expiredAt: new Date(Date.now() + (options.expiresIn || 30) * 24 * 60 * 60 * 1000),
  }));

  await prisma.expenseShare.createMany({
    data: shareRecords,
    skipDuplicates: true,
  });

  // Generate access key
  const keyId = `KEY_${generateRandomString(16)}`;
  const expiresAt = new Date(Date.now() + (options.expiresIn || 30) * 24 * 60 * 60 * 1000);

  const accessUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/access/${keyId}`;

  return {
    keyId,
    expenseIds: options.expenseIds,
    recipientEmail: options.recipientEmail,
    accessLevel: options.accessLevel,
    visibilityFlags: {
      canSeeAmount: options.canSeeAmount ?? true,
      canSeeCategory: options.canSeeCategory ?? true,
      canSeeDescription: options.canSeeDescription ?? true,
      canSeeEmotionData: options.canSeeEmotionData ?? false,
      canSeeAnalysis: options.canSeeAnalysis ?? false,
      canSeeWasteScore: options.canSeeWasteScore ?? false,
    },
    expiresAt,
    createdAt: new Date(),
    accessUrl,
  };
};

/**
 * Get shared expenses for a user
 */
export const getSharedExpenses = async (
  userId: number,
  options: {
    includeAnalysis?: boolean;
    filterExpired?: boolean;
  } = {}
) => {
  const where: Prisma.ExpenseShareFindManyArgs['where'] = {
    sharedWithUserId: userId,
  };

  if (options.filterExpired !== false) {
    where.OR = [{ expiredAt: null }, { expiredAt: { gt: new Date() } }];
  }

  const shares = await prisma.expenseShare.findMany({
    where,
    include: {
      expense: {
        include: {
          analysis: options.includeAnalysis || false,
        },
      },
    },
  });

  // Filter expense data based on visibility permissions
  return shares.map((share) => filterExpenseByShare(share.expense, share));
};

/**
 * Filter expense data based on share visibility settings
 */
export const filterExpenseByShare = (expense: any, share: any) => {
  const filtered: any = {
    id: expense.id,
    spentAt: expense.spentAt,
  };

  if (share.canSeeAmount) filtered.amount = expense.amount;
  if (share.canSeeCategory) filtered.category = expense.category;
  if (share.canSeeDescription) {
    filtered.reason = expense.reason;
    filtered.description = expense.description;
  }
  if (share.canSeeEmotionData) filtered.emotionDetected = expense.emotionDetected;
  if (share.canSeeWasteScore) {
    filtered.wasteScore = expense.wasteScore;
    filtered.classification = expense.classification;
  }
  if (share.canSeeAnalysis && expense.analysis) {
    filtered.analysis = {
      impulsivityScore: expense.analysis.impulsivityScore,
      costSavingTips: expense.analysis.costSavingTips,
      estimatedMonthlySavings: expense.analysis.estimatedMonthlySavings,
    };
  }

  return filtered;
};

/**
 * Revoke access to shared expense
 */
export const revokeAccess = async (expenseId: number, userId: number, mainUserId: number) => {
  // Verify the main user owns the original expense
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
  });

  if (expense?.userId !== mainUserId) {
    throw new Error('Unauthorized: You do not own this expense');
  }

  return prisma.expenseShare.deleteMany({
    where: {
      expenseId,
      sharedWithUserId: userId,
    },
  });
};

/**
 * Get access summary for an expense
 */
export const getAccessSummary = async (expenseId: number, mainUserId: number) => {
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
  });

  if (expense?.userId !== mainUserId) {
    throw new Error('Unauthorized');
  }

  const shares = await prisma.expenseShare.findMany({
    where: { expenseId },
    include: {
      sharedWith: {
        select: { id: true, email: true, fullName: true },
      },
    },
  });

  return shares.map((share) => ({
    sharedWith: share.sharedWith,
    accessLevel: share.accessLevel,
    canSee: {
      amount: share.canSeeAmount,
      category: share.canSeeCategory,
      description: share.canSeeDescription,
      emotion: share.canSeeEmotionData,
      analysis: share.canSeeAnalysis,
      wasteScore: share.canSeeWasteScore,
    },
    expiresAt: share.expiredAt,
  }));
};

/**
 * Role-based expense filtering
 */
export const filterExpensesByRole = async (expenses: any[], userId: number): Promise<any[]> => {
  const roles = await getUserRoles(userId);
  const permissions = await getUserPermissions(userId);

  return expenses
    .map((expense) => {
      if (!permissions.has('view:emotional_analysis')) {
        delete expense.emotionDetected;
      }
      if (!permissions.has('view:waste_score')) {
        delete expense.wasteScore;
        delete expense.classification;
      }
      if (!permissions.has('view:future_predictions')) {
        delete expense.monthlyWasteTrend;
        delete expense.yearlySavingsPotential;
        delete expense.financialRiskLevel;
      }
      if (!permissions.has('view:money_leak_alerts')) {
        delete expense.isMoneyleak;
      }
      return expense;
    })
    .filter((expense) => expense && Object.keys(expense).length > 1);
};

/**
 * Utility functions
 */
const generateRandomString = (length: number): string => {
  return Math.random().toString(36).substring(2, 2 + length);
};

/**
 * Get all shared expenses by main user (expenses they've shared)
 */
export const getMySharedExpenses = async (mainUserId: number) => {
  return prisma.expenseShare.findMany({
    where: { sharedByUserId: mainUserId },
    include: {
      expense: true,
      sharedWith: {
        select: { id: true, email: true, fullName: true },
      },
    },
  });
};

/**
 * Update share permissions
 */
export const updateSharePermissions = async (
  expenseId: number,
  sharedWithUserId: number,
  mainUserId: number,
  permissions: Partial<{
    accessLevel: string;
    canSeeAmount: boolean;
    canSeeCategory: boolean;
    canSeeDescription: boolean;
    canSeeEmotionData: boolean;
    canSeeAnalysis: boolean;
    canSeeWasteScore: boolean;
  }>
) => {
  // Verify ownership
  const expense = await prisma.expense.findUnique({ where: { id: expenseId } });
  if (expense?.userId !== mainUserId) {
    throw new Error('Unauthorized');
  }

  return prisma.expenseShare.update({
    where: {
      expenseId_sharedWithUserId: {
        expenseId,
        sharedWithUserId,
      },
    },
    data: permissions,
  });
};
