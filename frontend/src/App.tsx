import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import dayjs from "dayjs";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell
} from "recharts";

const api = axios.create({ baseURL: "http://localhost:4000/api" });

type IncomeState = { salary: number; loan: number; other: number; totalBalance: number };
type Expense = {
  id: number;
  amount: number;
  category: string;
  reason: string;
  spentAt: string;
  expenseType: "USEFUL" | "USELESS";
  proofFile?: string | null;
};
type Dashboard = {
  totalIncome: number;
  totalExpenses: number;
  remainingBalance: number;
  usefulAmount: number;
  uselessAmount: number;
  byCategory: { category: string; amount: number }[];
  monthlyTrend: { date: string; amount: number }[];
};
type RangeFilter = "all" | "week" | "month";
type AuthMode = "signin" | "signup";
type ThemeMode = "light" | "dark";
type SessionUser = {
  id: number;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  address?: string | null;
  dateOfBirth?: string | null;
};
type AccessMode = "only_me" | "family" | "custom";

const defaultIncome: IncomeState = { salary: 0, loan: 0, other: 0, totalBalance: 0 };
const categories = ["EB Bill", "Food", "Rent", "Travel", "Medical", "Groceries", "Education", "Other"];

// Color palette for pie chart - vibrant and distinct colors
const PIE_COLORS = [
  "#FF6B6B",  // EB Bill - Red
  "#4ECDC4",  // Food - Teal
  "#45B7D1",  // Rent - Blue
  "#FFA07A",  // Travel - Salmon
  "#98D8C8",  // Medical - Mint
  "#F7DC6F",  // Groceries - Yellow
  "#BB8FCE",  // Education - Purple
  "#85C1E2"   // Other - Light Blue
];

export default function App() {
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUserName, setCurrentUserName] = useState("");
  const [token, setToken] = useState("");
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const stored = localStorage.getItem("expense_theme");
    return stored === "dark" ? "dark" : "light";
  });
  const [income, setIncome] = useState<IncomeState>(defaultIncome);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [range, setRange] = useState<RangeFilter>("all");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>(categories[0]);
  const [customCategory, setCustomCategory] = useState<string>("");
  const [showUserInfo, setShowUserInfo] = useState(false);
  const [accessMode, setAccessMode] = useState<AccessMode>("only_me");
  const [allowedMembers, setAllowedMembers] = useState<string[]>([]);
  const [memberInput, setMemberInput] = useState("");
  const [userProfile, setUserProfile] = useState<SessionUser | null>(null);
  const [showProfileEdit, setShowProfileEdit] = useState(false);

  const needsIncomeSetup = useMemo(() => income.totalBalance <= 0, [income.totalBalance]);

  // Custom label renderer for pie chart to show percentages
  const renderCustomLabel = (entry: any) => {
    const total = (dashboard?.byCategory ?? []).reduce((sum, item) => sum + item.amount, 0);
    const percent = ((entry.amount / total) * 100).toFixed(0);
    return `${percent}%`;
  };

  // Custom tooltip for pie chart
  const CustomPieTooltip = (props: any) => {
    const { active, payload } = props;
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          backgroundColor: "var(--panel)",
          border: "1px solid var(--panel-border)",
          borderRadius: "8px",
          padding: "8px 12px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)"
        }}>
          <p style={{ margin: "0", fontSize: "13px", fontWeight: "600" }}>
            {data.category}
          </p>
          <p style={{ margin: "4px 0 0", fontSize: "12px" }}>
            Amount: Rs. {data.amount}
          </p>
        </div>
      );
    }
    return null;
  };

  useEffect(() => {
    document.body.setAttribute("data-theme", theme);
    localStorage.setItem("expense_theme", theme);
  }, [theme]);

  useEffect(() => {
    const storedSession = localStorage.getItem("expense_current_user");
    const storedToken = localStorage.getItem("expense_token");
    if (!storedToken) return;
    if (!storedSession) return;
    try {
      const session = JSON.parse(storedSession) as SessionUser;
      setToken(storedToken);
      setCurrentUserName(session.fullName);
      setIsAuthenticated(true);
    } catch {
      localStorage.removeItem("expense_current_user");
      localStorage.removeItem("expense_token");
    }
  }, []);

  useEffect(() => {
    if (!currentUserName) return;
    const key = `expense_access_${currentUserName}`;
    const stored = localStorage.getItem(key);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored) as { mode: AccessMode; members: string[] };
      setAccessMode(parsed.mode ?? "only_me");
      setAllowedMembers(parsed.members ?? []);
    } catch {
      setAccessMode("only_me");
      setAllowedMembers([]);
    }
  }, [currentUserName]);

  function saveAccessSettings(nextMode: AccessMode, nextMembers: string[]) {
    setAccessMode(nextMode);
    setAllowedMembers(nextMembers);
    const key = `expense_access_${currentUserName}`;
    localStorage.setItem(key, JSON.stringify({ mode: nextMode, members: nextMembers }));
    setStatus("Expense access settings updated.");
  }

  async function loadAll(selectedRange: RangeFilter = range) {
    const headers = { Authorization: `Bearer ${token}` };
    const [incomeRes, expensesRes, dashboardRes, profileRes] = await Promise.all([
      api.get<IncomeState>("/income", { headers }),
      api.get<Expense[]>("/expenses", { params: { range: selectedRange }, headers }),
      api.get<Dashboard>("/dashboard", { params: { range: selectedRange }, headers }),
      api.get<SessionUser>("/profile", { headers })
    ]);
    setIncome(incomeRes.data);
    setExpenses(expensesRes.data);
    setDashboard(dashboardRes.data);
    setUserProfile(profileRes.data);
  }

  async function updateUserProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      const form = new FormData(e.currentTarget);
      const fullName = String(form.get("profileFullName") ?? "").trim();
      const phoneNumber = String(form.get("profilePhone") ?? "").trim();
      const address = String(form.get("profileAddress") ?? "").trim();
      const dateOfBirth = String(form.get("profileDOB") ?? "").trim();

      const response = await api.put("/profile", {
        fullName,
        phoneNumber: phoneNumber || undefined,
        address: address || undefined,
        dateOfBirth: dateOfBirth || undefined
      }, { headers: { Authorization: `Bearer ${token}` } });

      setUserProfile(response.data);
      setCurrentUserName(response.data.fullName);
      const storedUser = JSON.parse(localStorage.getItem("expense_current_user") || "{}");
      localStorage.setItem("expense_current_user", JSON.stringify({ ...storedUser, fullName: response.data.fullName }));
      setStatus("Profile updated successfully.");
      setShowProfileEdit(false);
    } catch {
      setStatus("Failed to update profile. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!isAuthenticated || !token) return;
    loadAll().catch(() => setStatus("Failed to connect backend. Start backend server first."));
  }, [isAuthenticated, token]);

  const passwordRules = {
    length: false,
    upper: false,
    lower: false,
    number: false,
    special: false
  };

  const [passwordInput, setPasswordInput] = useState("");
  const [passwordChecks, setPasswordChecks] = useState(passwordRules);

  useEffect(() => {
    setPasswordChecks({
      length: passwordInput.length >= 8,
      upper: /[A-Z]/.test(passwordInput),
      lower: /[a-z]/.test(passwordInput),
      number: /\d/.test(passwordInput),
      special: /[^A-Za-z\d]/.test(passwordInput)
    });
  }, [passwordInput]);

  async function onAuthSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("");
    const form = new FormData(e.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "").trim();
    const phoneNumber = String(form.get("phoneNumber") ?? "").trim();
    const address = String(form.get("address") ?? "").trim();
    const dateOfBirth = String(form.get("dateOfBirth") ?? "").trim();
    
    try {
      if (authMode === "signup") {
        const response = await api.post("/auth/signup", {
          fullName,
          email,
          password,
          phoneNumber: phoneNumber || undefined,
          address: address || undefined,
          dateOfBirth: dateOfBirth || undefined
        });
        const user = response.data.user as SessionUser;
        const nextToken = String(response.data.token);
        localStorage.setItem("expense_current_user", JSON.stringify(user));
        localStorage.setItem("expense_token", nextToken);
        setToken(nextToken);
        setCurrentUserName(user.fullName);
        setIsAuthenticated(true);
        setStatus("Account created and signed in successfully!");
        return;
      }
      const response = await api.post("/auth/signin", { email, password });
      const user = response.data.user as SessionUser;
      const nextToken = String(response.data.token);
      localStorage.setItem("expense_current_user", JSON.stringify(user));
      localStorage.setItem("expense_token", nextToken);
      setToken(nextToken);
      setCurrentUserName(user.fullName);
      setIsAuthenticated(true);
      setStatus("Sign in successful.");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setStatus(error.response?.data?.message ?? "Authentication failed.");
      } else {
        setStatus("Authentication failed.");
      }
    }
  }

  async function onIncomeSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      const form = new FormData(e.currentTarget);
      await api.put("/income", {
        salary: Number(form.get("salary") ?? 0),
        loan: Number(form.get("loan") ?? 0),
        other: Number(form.get("other") ?? 0)
      }, { headers: { Authorization: `Bearer ${token}` } });
      await loadAll(range);
      setStatus("Total balance saved successfully.");
    } catch {
      setStatus("Failed to save income. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onExpenseSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      const form = new FormData(e.currentTarget);
      const payload = new FormData();
      payload.append("amount", String(form.get("amount") ?? ""));
      const categoryValue = selectedCategory === "Other" && customCategory.trim() ? customCategory.trim() : selectedCategory;
      payload.append("category", categoryValue);
      payload.append("reason", String(form.get("reason") ?? ""));
      payload.append("spentAt", String(form.get("spentAt") ?? ""));
      const file = form.get("proof");
      if (file instanceof File && file.size > 0) {
        payload.append("proof", file);
      }

      if (editing) {
        await api.put(`/expenses/${editing.id}`, payload, {
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" }
        });
        setStatus("Expense updated.");
      } else {
        await api.post("/expenses", payload, {
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" }
        });
        setStatus("Expense added successfully.");
      }

      await loadAll(range);
      setShowModal(false);
      setEditing(null);
      setSelectedCategory(categories[0]);
      setCustomCategory("");
    } catch {
      setStatus("Failed to save expense. Ensure amount/category/reason are valid.");
    } finally {
      setBusy(false);
    }
  }

  async function removeExpense(id: number) {
    if (!window.confirm("Delete this expense?")) return;
    try {
      await api.delete(`/expenses/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      await loadAll(range);
      setStatus("Expense deleted.");
    } catch {
      setStatus("Unable to delete expense.");
    }
  }

  async function changeRange(next: RangeFilter) {
    setRange(next);
    try {
      await loadAll(next);
    } catch {
      setStatus("Unable to refresh data for selected filter.");
    }
  }

  async function downloadCsv() {
    const res = await api.get("/reports/csv", {
      params: { range },
      responseType: "blob",
      headers: { Authorization: `Bearer ${token}` }
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement("a");
    a.href = url;
    a.download = "expenses-report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }

  function logout() {
    setIsAuthenticated(false);
    setToken("");
    setCurrentUserName("");
    localStorage.removeItem("expense_current_user");
    localStorage.removeItem("expense_token");
    setStatus("Signed out successfully.");
  }

  if (!isAuthenticated) {
    return (
      <div className="container auth-page">
        <div className="auth-header">
          <h1>Expense Tracker</h1>
          <button className="theme-toggle" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
            {theme === "light" ? "Dark Mode" : "Light Mode"}
          </button>
        </div>
        <div className="auth-shell">
          <div className="auth-copy">
            <h2>Manage Money Better</h2>
            <p>
              Track daily expenses, monitor balance, and make better spending decisions with a
              clean and professional dashboard.
            </p>
          </div>
          <div className="card auth-card">
            <div className="auth-toggle-row">
              <button
                type="button"
                className={authMode === "signin" ? "auth-toggle active" : "auth-toggle"}
                onClick={() => setAuthMode("signin")}
              >
                Sign In
              </button>
              <button
                type="button"
                className={authMode === "signup" ? "auth-toggle active" : "auth-toggle"}
                onClick={() => setAuthMode("signup")}
              >
                Sign Up
              </button>
            </div>
            <form className="auth-form" onSubmit={onAuthSubmit}>
              {authMode === "signup" ? (
                <>
                  <label>
                    Full Name *
                    <input name="fullName" placeholder="Enter full name" required />
                  </label>
                  <label>
                    Phone Number (optional)
                    <input name="phoneNumber" type="tel" placeholder="Enter phone number" />
                  </label>
                  <label>
                    Address (optional)
                    <input name="address" placeholder="Enter your address" />
                  </label>
                  <label>
                    Date of Birth (optional)
                    <input name="dateOfBirth" type="date" />
                  </label>
                </>
              ) : null}
              <label>
                Email *
                <input name="email" type="email" placeholder="Enter email" required />
              </label>
              <label>
                Password *
                <input
                  name="password"
                  type="password"
                  placeholder="Enter password"
                  required
                  onChange={(e) => setPasswordInput(e.target.value)}
                />
              </label>
              {authMode === "signup" ? (
                <div className="password-hint">
                  <p>Password must include:</p>
                  <ul>
                    <li className={passwordChecks.length ? "ok" : ""}>At least 8 characters</li>
                    <li className={passwordChecks.upper ? "ok" : ""}>One uppercase letter</li>
                    <li className={passwordChecks.lower ? "ok" : ""}>One lowercase letter</li>
                    <li className={passwordChecks.number ? "ok" : ""}>One number</li>
                    <li className={passwordChecks.special ? "ok" : ""}>One special character</li>
                  </ul>
                </div>
              ) : null}
              <button className="primary" type="submit">
                {authMode === "signin" ? "Sign In" : "Create Account"}
              </button>
            </form>
          </div>
        </div>
        {status ? <p className="status">{status}</p> : null}
      </div>
    );
  }

  return (
    <div className="container">
      <header className="hero">
        <div>
          <h1>Expense Tracker</h1>
          <p>Welcome, {currentUserName}. Track income and monitor your remaining balance.</p>
        </div>
        <div className="header-actions">
          <button onClick={() => setShowUserInfo(true)}>User Info</button>
          <button className="theme-toggle" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
            {theme === "light" ? "Dark Mode" : "Light Mode"}
          </button>
          <button onClick={logout}>Logout</button>
        </div>
      </header>
      <div className="quick-actions">
        <button
          className="primary"
          onClick={() => {
            if (needsIncomeSetup) {
              setStatus("Please save income details first, then add expense.");
              return;
            }
            setEditing(null);
            setSelectedCategory(categories[0]);
            setCustomCategory("");
            setShowModal(true);
          }}
        >
          Add Expense
        </button>
      </div>

      <section className="card">
        <h2>Income / Total Amount Setup</h2>
        <form className="income-grid" onSubmit={onIncomeSubmit}>
          <label>
            Salary
            <input name="salary" type="number" min={0} step="0.01" defaultValue={income.salary} required />
          </label>
          <label>
            Loan
            <input name="loan" type="number" min={0} step="0.01" defaultValue={income.loan} required />
          </label>
          <label>
            Other Income
            <input name="other" type="number" min={0} step="0.01" defaultValue={income.other} required />
          </label>
          <button className="primary" disabled={busy} type="submit">
            {busy ? "Saving..." : "Save Total Balance"}
          </button>
        </form>
      </section>

      <section className="stats">
        <article className="card metric">
          <p>Total Income</p>
          <h3>Rs. {dashboard?.totalIncome ?? 0}</h3>
        </article>
        <article className="card metric">
          <p>Total Expenses</p>
          <h3>Rs. {dashboard?.totalExpenses ?? 0}</h3>
        </article>
        <article className="card metric">
          <p>Remaining Balance</p>
          <h3 className={(dashboard?.remainingBalance ?? 0) < 0 ? "danger" : ""}>
            Rs. {dashboard?.remainingBalance ?? 0}
          </h3>
        </article>
        <article className="card metric">
          <p>Useful Expenses</p>
          <h3>Rs. {dashboard?.usefulAmount ?? 0}</h3>
        </article>
        <article className="card metric">
          <p>Useless Expenses</p>
          <h3>Rs. {dashboard?.uselessAmount ?? 0}</h3>
        </article>
      </section>

      <section className="card">
        <div className="toolbar">
          <h2>Dashboard & Expense Table</h2>
          <div className="toolbar-actions">
            <select value={range} onChange={(e) => changeRange(e.target.value as RangeFilter)}>
              <option value="all">All Time</option>
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
            </select>
            <button onClick={downloadCsv}>Download CSV</button>
          </div>
        </div>

        <div className="charts">
          <div className="card chart">
            <h3>Category-wise Spending (Pie)</h3>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={dashboard?.byCategory ?? []}
                  dataKey="amount"
                  nameKey="category"
                  outerRadius={90}
                  label={renderCustomLabel}
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  isAnimationActive={true}
                  animationDuration={400}
                  animationEasing="ease-out"
                >
                  {(dashboard?.byCategory ?? []).map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={PIE_COLORS[index % PIE_COLORS.length]}
                      opacity={activeIndex === null || activeIndex === index ? 1 : 0.6}
                      style={{ transition: "opacity 200ms ease" }}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="card chart">
            <h3>Last Month Expense Trend (Line)</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={dashboard?.monthlyTrend ?? []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="amount" stroke="#4f46e5" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="card chart">
            <h3>Category-wise Spending (Bar)</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={dashboard?.byCategory ?? []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="amount" fill="#14b8a6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Amount</th>
                <th>Category</th>
                <th>Date & Time</th>
                <th>Reason / Details</th>
                <th>Proof / Document</th>
                <th>Type</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense.id}>
                  <td>Rs. {expense.amount}</td>
                  <td>{expense.category}</td>
                  <td>{dayjs(expense.spentAt).format("DD MMM YYYY, hh:mm A")}</td>
                  <td>{accessMode === "only_me" ? expense.reason : "Hidden (limited access)"}</td>
                  <td>
                    {accessMode === "only_me" && expense.proofFile ? (
                      <a href={`http://localhost:4000/uploads/${expense.proofFile}`} target="_blank" rel="noreferrer">
                        View Proof
                      </a>
                    ) : (
                      accessMode === "only_me" ? "No file" : "Hidden (limited access)"
                    )}
                  </td>
                  <td>
                    <span className={expense.expenseType === "USEFUL" ? "tag useful" : "tag useless"}>
                      {expense.expenseType}
                    </span>
                  </td>
                  <td className="action-cell">
                    <button
                      onClick={() => {
                        setEditing(expense);
                        const isCustom = !categories.includes(expense.category);
                        if (isCustom) {
                          setSelectedCategory("Other");
                          setCustomCategory(expense.category);
                        } else {
                          setSelectedCategory(expense.category);
                          setCustomCategory("");
                        }
                        setShowModal(true);
                      }}
                    >
                      Edit
                    </button>
                    <button className="danger-btn" onClick={() => removeExpense(expense.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {showModal ? (
        <div className="modal-overlay">
          <div className="modal card">
            <h3>{editing ? "Edit Expense" : "Add Expense"}</h3>
            <form className="modal-form" onSubmit={onExpenseSubmit}>
              <label>
                Amount Spent
                <input name="amount" type="number" min={0.01} step="0.01" defaultValue={editing?.amount ?? ""} required />
              </label>
              <label>
                Category
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    if (e.target.value !== "Other") {
                      setCustomCategory("");
                    }
                  }}
                  required
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              {selectedCategory === "Other" && (
                <label>
                  Custom Category
                  <input
                    type="text"
                    placeholder="Enter your custom expense category (e.g., Entertainment, Gifts)"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    required
                  />
                </label>
              )}
              <label>
                Reason / Description
                <textarea name="reason" rows={3} defaultValue={editing?.reason ?? ""} required />
              </label>
              <label>
                Date & Time
                <input
                  name="spentAt"
                  type="datetime-local"
                  defaultValue={dayjs(editing?.spentAt ?? new Date()).format("YYYY-MM-DDTHH:mm")}
                  required
                />
              </label>
              <label>
                Upload Proof (optional)
                <input name="proof" type="file" accept=".jpg,.jpeg,.png,.pdf,.doc,.docx" />
              </label>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button className="primary" disabled={busy} type="submit">
                  {busy ? "Saving..." : editing ? "Update Expense" : "Save Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      {showUserInfo ? (
        <div className="modal-overlay">
          <div className="modal card">
            <h3>{showProfileEdit ? "Edit Profile" : "User Info & Access"}</h3>
            {showProfileEdit ? (
              <form className="modal-form" onSubmit={updateUserProfile}>
                <label>
                  Full Name
                  <input name="profileFullName" placeholder="Enter full name" defaultValue={userProfile?.fullName ?? ""} required />
                </label>
                <label>
                  Email
                  <input type="email" value={userProfile?.email ?? ""} readOnly />
                </label>
                <label>
                  Phone Number
                  <input name="profilePhone" type="tel" placeholder="Enter phone number" defaultValue={userProfile?.phoneNumber ?? ""} />
                </label>
                <label>
                  Address
                  <input name="profileAddress" placeholder="Enter your address" defaultValue={userProfile?.address ?? ""} />
                </label>
                <label>
                  Date of Birth
                  <input name="profileDOB" type="date" defaultValue={userProfile?.dateOfBirth ? dayjs(userProfile.dateOfBirth).format("YYYY-MM-DD") : ""} />
                </label>
                <div className="modal-actions">
                  <button type="button" onClick={() => setShowProfileEdit(false)}>
                    Cancel
                  </button>
                  <button className="primary" disabled={busy} type="submit">
                    {busy ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="modal-form">
                <label>
                  Full Name
                  <input value={userProfile?.fullName ?? ""} readOnly />
                </label>
                <label>
                  Email
                  <input type="email" value={userProfile?.email ?? ""} readOnly />
                </label>
                <label>
                  Phone Number
                  <input type="tel" value={userProfile?.phoneNumber ?? "Not provided"} readOnly />
                </label>
                <label>
                  Address
                  <input value={userProfile?.address ?? "Not provided"} readOnly />
                </label>
                <label>
                  Date of Birth
                  <input type="date" value={userProfile?.dateOfBirth ? dayjs(userProfile.dateOfBirth).format("YYYY-MM-DD") : ""} readOnly />
                </label>
                <label>
                  Member Since
                  <input value={userProfile?.createdAt ? dayjs(userProfile.createdAt).format("DD MMM YYYY") : ""} readOnly />
                </label>
                <label>
                  Who can access my expense details?
                  <select
                    value={accessMode}
                    onChange={(e) => saveAccessSettings(e.target.value as AccessMode, allowedMembers)}
                  >
                    <option value="only_me">Only Me</option>
                    <option value="family">Family Pack (shared)</option>
                    <option value="custom">Custom Members</option>
                  </select>
                </label>
                {accessMode === "custom" ? (
                  <label>
                    Add Member (email)
                    <div className="member-row">
                      <input
                        type="email"
                        placeholder="family@example.com"
                        value={memberInput}
                        onChange={(e) => setMemberInput(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const email = memberInput.trim().toLowerCase();
                          if (!email || allowedMembers.includes(email)) return;
                          const nextMembers = [...allowedMembers, email];
                          saveAccessSettings(accessMode, nextMembers);
                          setMemberInput("");
                        }}
                      >
                        Add
                      </button>
                    </div>
                  </label>
                ) : null}
                {accessMode === "custom" && allowedMembers.length > 0 ? (
                  <div className="members-list">
                    {allowedMembers.map((member) => (
                      <div key={member} className="member-chip">
                        <span>{member}</span>
                        <button
                          type="button"
                          onClick={() => saveAccessSettings(accessMode, allowedMembers.filter((m) => m !== member))}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
                <div className="modal-actions">
                  <button type="button" onClick={() => setShowProfileEdit(true)}>
                    Edit Profile
                  </button>
                  <button type="button" onClick={() => setShowUserInfo(false)}>
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
      {status ? <p className="status">{status}</p> : null}
    </div>
  );
}
