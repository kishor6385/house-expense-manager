import cors from "cors";
import express, { Request } from "express";
import helmet from "helmet";
import morgan from "morgan";
import multer from "multer";
import path from "path";
import fs from "fs";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Prisma } from "@prisma/client";
import { config } from "./config";
import { prisma } from "./lib/prisma";

const app = express();
const uploadDirectory = path.resolve(process.cwd(), config.uploadDir);
fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDirectory),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  }
});
const upload = multer({ storage });

type FilterRange = "all" | "week" | "month";

type ExpenseInput = {
  amount: number;
  category: string;
  reason: string;
  spentAt?: string;
};
type AuthRequest = Request & { userId?: number };

app.use(cors());
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json({ limit: "5mb" }));
app.use("/uploads", express.static(uploadDirectory));

function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getRangeFromQuery(req: Request): FilterRange {
  const queryRange = String(req.query.range ?? "all").toLowerCase();
  return queryRange === "week" || queryRange === "month" ? queryRange : "all";
}

function getRangeDate(range: FilterRange) {
  const now = new Date();
  if (range === "week") {
    return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
  if (range === "month") {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }
  return undefined;
}

function getFirstDayOfCurrentMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function classifyExpense(category: string, reason: string): "USEFUL" | "USELESS" {
  const text = `${category} ${reason}`.toLowerCase();
  const usefulKeywords = [
    "rent",
    "food",
    "grocery",
    "medical",
    "medicine",
    "bill",
    "eb",
    "electricity",
    "education",
    "travel to office",
    "school",
    "insurance"
  ];
  return usefulKeywords.some((keyword) => text.includes(keyword)) ? "USEFUL" : "USELESS";
}

function isStrongPassword(password: string): boolean {
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;
  return regex.test(password);
}

function signToken(userId: number): string {
  return jwt.sign({ userId }, config.jwtSecret, { expiresIn: "7d" });
}

function requireAuth(req: AuthRequest, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { userId: number };
    req.userId = payload.userId;
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}

async function getIncome(userId: number) {
  let income = await prisma.incomeSetup.findUnique({ where: { userId } });
  if (!income) {
    income = await prisma.incomeSetup.create({
      data: { userId, salary: 0, loan: 0, other: 0 }
    });
  }
  return income;
}

app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/api/auth/signup", async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName ?? "").trim();
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");
    const phoneNumber = String(req.body.phoneNumber ?? "").trim() || null;
    const address = String(req.body.address ?? "").trim() || null;
    const dateOfBirth = req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : null;
    
    if (fullName.length < 2 || !email) {
      return res.status(400).json({ message: "Name and email are required." });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message:
          "Password must be 8+ chars with uppercase, lowercase, number, and special character."
      });
    }
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return res.status(409).json({ message: "Email already exists." });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        passwordHash,
        phoneNumber: phoneNumber || undefined,
        address: address || undefined,
        dateOfBirth: dateOfBirth || undefined
      }
    });
    const token = signToken(user.id);
    return res.status(201).json({
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        address: user.address,
        dateOfBirth: user.dateOfBirth
      }
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/signin", async (req, res, next) => {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials." });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid credentials." });
    }
    const token = signToken(user.id);
    return res.json({
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        address: user.address,
        dateOfBirth: user.dateOfBirth
      }
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/income", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const income = await getIncome(req.userId as number);
    res.json({
      salary: income.salary,
      loan: income.loan,
      other: income.other,
      totalBalance: income.salary + income.loan + income.other
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/profile", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId as number } });
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    res.json({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      address: user.address,
      dateOfBirth: user.dateOfBirth,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    });
  } catch (error) {
    next(error);
  }
});

app.put("/api/profile", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const fullName = String(req.body.fullName ?? "").trim();
    const phoneNumber = String(req.body.phoneNumber ?? "").trim() || null;
    const address = String(req.body.address ?? "").trim() || null;
    const dateOfBirth = req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : null;

    if (fullName.length < 2) {
      return res.status(400).json({ message: "Full name must be at least 2 characters." });
    }

    const updated = await prisma.user.update({
      where: { id: req.userId as number },
      data: {
        fullName,
        phoneNumber: phoneNumber || undefined,
        address: address || undefined,
        dateOfBirth: dateOfBirth || undefined
      }
    });

    res.json({
      id: updated.id,
      fullName: updated.fullName,
      email: updated.email,
      phoneNumber: updated.phoneNumber,
      address: updated.address,
      dateOfBirth: updated.dateOfBirth,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt
    });
  } catch (error) {
    next(error);
  }
});

app.put("/api/income", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const salary = toNumber(req.body.salary);
    const loan = toNumber(req.body.loan);
    const other = toNumber(req.body.other);
    const updated = await prisma.incomeSetup.upsert({
      where: { userId: req.userId as number },
      update: { salary, loan, other },
      create: { userId: req.userId as number, salary, loan, other }
    });
    res.json({
      salary: updated.salary,
      loan: updated.loan,
      other: updated.other,
      totalBalance: updated.salary + updated.loan + updated.other
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/expenses", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const range = getRangeFromQuery(req);
    const startDate = getRangeDate(range);
    const where = startDate
      ? { userId: req.userId as number, spentAt: { gte: startDate } }
      : { userId: req.userId as number };
    const expenses = await prisma.expense.findMany({ where, orderBy: { spentAt: "desc" } });
    res.json(expenses);
  } catch (error) {
    next(error);
  }
});

app.post("/api/expenses", requireAuth, upload.single("proof"), async (req: AuthRequest, res, next) => {
  try {
    const body = req.body as ExpenseInput;
    const amount = toNumber(body.amount);
    const category = (body.category ?? "").trim();
    const reason = (body.reason ?? "").trim();
    if (amount <= 0 || !category || !reason) {
      return res.status(400).json({ message: "Amount, category, and reason are required." });
    }
    const spentAt = body.spentAt ? new Date(body.spentAt) : new Date();
    const expenseType = classifyExpense(category, reason);
    const created = await prisma.expense.create({
      data: {
        userId: req.userId as number,
        amount,
        category,
        reason,
        expenseType,
        spentAt,
        proofFile: req.file?.filename
      }
    });
    return res.status(201).json(created);
  } catch (error) {
    next(error);
  }
});

app.put(
  "/api/expenses/:id",
  requireAuth,
  upload.single("proof"),
  async (req: AuthRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.expense.findFirst({ where: { id, userId: req.userId as number } });
    if (!existing) {
      return res.status(404).json({ message: "Expense not found." });
    }
    const body = req.body as ExpenseInput;
    const amount = toNumber(body.amount);
    const category = (body.category ?? "").trim();
    const reason = (body.reason ?? "").trim();
    if (amount <= 0 || !category || !reason) {
      return res.status(400).json({ message: "Amount, category, and reason are required." });
    }
    const spentAt = body.spentAt ? new Date(body.spentAt) : existing.spentAt;
    const expenseType = classifyExpense(category, reason);
    const updated = await prisma.expense.update({
      where: { id },
      data: {
        amount,
        category,
        reason,
        expenseType,
        spentAt,
        proofFile: req.file?.filename ?? existing.proofFile
      }
    });
    return res.json(updated);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/expenses/:id", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.expense.findFirst({ where: { id, userId: req.userId as number } });
    if (!existing) {
      return res.status(404).json({ message: "Expense not found." });
    }
    if (existing.proofFile) {
      const targetFile = path.join(uploadDirectory, existing.proofFile);
      if (fs.existsSync(targetFile)) {
        fs.unlinkSync(targetFile);
      }
    }
    await prisma.expense.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.get("/api/dashboard", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const range = getRangeFromQuery(req);
    const startDate = getRangeDate(range);
    const where = startDate
      ? { userId: req.userId as number, spentAt: { gte: startDate } }
      : { userId: req.userId as number };
    const [income, filteredExpenses, monthExpenses] = await Promise.all([
      getIncome(req.userId as number),
      prisma.expense.findMany({ where }),
      prisma.expense.findMany({
        where: {
          userId: req.userId as number,
          spentAt: { gte: getFirstDayOfCurrentMonth() }
        },
        orderBy: { spentAt: "asc" }
      })
    ]);

    const totalIncome = income.salary + income.loan + income.other;
    const totalExpenses = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const remainingBalance = totalIncome - totalExpenses;

    const categoryMap = new Map<string, number>();
    for (const expense of filteredExpenses) {
      const current = categoryMap.get(expense.category) ?? 0;
      categoryMap.set(expense.category, current + expense.amount);
    }
    const byCategory = Array.from(categoryMap.entries()).map(([category, amount]) => ({
      category,
      amount: Number(amount.toFixed(2))
    }));

    const dayMap = new Map<string, number>();
    for (const expense of monthExpenses) {
      const day = expense.spentAt.toISOString().slice(0, 10);
      const current = dayMap.get(day) ?? 0;
      dayMap.set(day, current + expense.amount);
    }
    const monthlyTrend = Array.from(dayMap.entries()).map(([date, amount]) => ({
      date,
      amount: Number(amount.toFixed(2))
    }));
    const usefulAmount = filteredExpenses
      .filter((expense) => expense.expenseType === "USEFUL")
      .reduce((sum, expense) => sum + expense.amount, 0);
    const uselessAmount = filteredExpenses
      .filter((expense) => expense.expenseType === "USELESS")
      .reduce((sum, expense) => sum + expense.amount, 0);

    res.json({
      totalIncome: Number(totalIncome.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      remainingBalance: Number(remainingBalance.toFixed(2)),
      usefulAmount: Number(usefulAmount.toFixed(2)),
      uselessAmount: Number(uselessAmount.toFixed(2)),
      byCategory,
      monthlyTrend
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/reports/csv", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const range = getRangeFromQuery(req);
    const startDate = getRangeDate(range);
    const where = startDate
      ? { userId: req.userId as number, spentAt: { gte: startDate } }
      : { userId: req.userId as number };
    const expenses = await prisma.expense.findMany({ where, orderBy: { spentAt: "desc" } });
    const rows = expenses.map((expense) => {
      const reasonEscaped = `"${expense.reason.replace(/"/g, '""')}"`;
      const proofUrl = expense.proofFile
        ? `${req.protocol}://${req.get("host")}/uploads/${expense.proofFile}`
        : "";
      return [
        expense.id,
        expense.amount,
        expense.category,
        expense.spentAt.toISOString(),
        reasonEscaped,
        expense.expenseType,
        proofUrl
      ].join(",");
    });
    const header = "id,amount,category,spentAt,reason,expenseType,proofUrl";
    const csv = [header, ...rows].join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", 'attachment; filename="expenses-report.csv"');
    res.send(csv);
  } catch (error) {
    next(error);
  }
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof Prisma.PrismaClientInitializationError) {
    return res.status(503).json({
      message: "Database unavailable. Verify DATABASE_URL in backend/.env."
    });
  }
  console.error(err);
  return res.status(500).json({ message: "Internal server error" });
});

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});
