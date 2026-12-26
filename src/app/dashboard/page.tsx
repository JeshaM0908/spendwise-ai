
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/navbar";

type SetupData = {
  income: number;
  expenses: Record<string, string>;
  customExpenses: { name: string; amount: string }[];
  totalExpenses: number;
  monthlySavings: number;
  goalAmount: number;
  purpose: string;
  createdAt: string;
};

type Transaction = {
  id: string;
  date: string;
  category: string;
  amount: number;
  paymentMethod: string;
  customName?: string;
};

const categoryGroups: Record<string, string[]> = {
  Food: [
    "Groceries",
    "Restaurants / Food",
    "Snacks & Beverages",
    "Food Ordering",
    "Hostel / Mess Fees",
  ],
  Petrol: ["Petrol / Diesel"],
  Travel: [
    "Bus / Train",
    "Cab / Auto",
    "Vehicle Maintenance",
    "Parking / Toll",
  ],
  Shopping: ["Shopping", "Gifts"],
  Bills: [
    "Rent / House",
    "Electricity Bill",
    "Water Bill",
    "Internet / Wi-Fi",
    "Mobile Recharge",
    "Gas / LPG",
    "House Maintenance",
  ],
  EMI: ["EMI / Loan", "Vehicle EMI", "Credit Card Payment"],
  Medical: ["Medical Expenses", "Insurance"],
  Education: ["Education Fees"],
  Entertainment: [
    "Movies / Entertainment",
    "Subscriptions",
    "Outing",
  ],
  "Personal Care": ["Beauty & Personal Care"],
  Household: ["Household"],
  Other: ["Other"],
};

const categoryColors: Record<string, string> = {
  Food: "#8B5CF6",
  Petrol: "#F59E0B",
  Travel: "#0EA5E9",
  Shopping: "#EC4899",
  Bills: "#14B8A6",
  EMI: "#EF4444",
  Medical: "#22C55E",
  Education: "#6366F1",
  Entertainment: "#D946EF",
  "Personal Care": "#F97316",
  Household: "#64748B",
  Other: "#A78BFA",
};

const money = (value: number) =>
  "₹" +
  Math.max(0, value).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  });

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function DashboardPage() {
  const router = useRouter();

  const [setup, setSetup] = useState<SetupData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Load dashboard data from Supabase
  const loadData = useCallback(async () => {
    try {
      setLoadError("");

      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      const [setupResult, expensesResult] = await Promise.all([
        supabase
          .from("financial_setup")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle(),

        supabase
          .from("expenses")
          .select(
            "id, expense_date, category, custom_name, amount, payment_method"
          )
          .eq("user_id", user.id)
          .order("expense_date", { ascending: false }),
      ]);

      if (setupResult.error) {
        throw new Error(setupResult.error.message);
      }

      if (expensesResult.error) {
        throw new Error(expensesResult.error.message);
      }

      if (setupResult.data) {
        const row = setupResult.data;

        const plannedExpenses =
          (row.planned_expenses as Record<string, string>) || {};

        const customExpenses =
          (row.custom_expenses as { name: string; amount: string }[]) || [];

        const totalPlanned =
          Object.values(plannedExpenses).reduce(
            (total, amount) => total + (Number(amount) || 0),
            0
          ) +
          customExpenses.reduce(
            (total, item) => total + (Number(item.amount) || 0),
            0
          );

        setSetup({
          income: Number(row.monthly_income) || 0,
          expenses: plannedExpenses,
          customExpenses,
          totalExpenses: totalPlanned,
          monthlySavings: Number(row.monthly_savings_target) || 0,
          goalAmount: Number(row.savings_goal_amount) || 0,
          purpose: row.savings_goal_purpose || "",
          createdAt: row.created_at || "",
        });
      } else {
        setSetup(null);
      }

      const databaseTransactions: Transaction[] = (
        expensesResult.data || []
      ).map((item) => ({
        id: item.id,
        date: item.expense_date,
        category: item.category,
        amount: Number(item.amount) || 0,
        paymentMethod: item.payment_method || "",
        customName: item.custom_name || undefined,
      }));

      setTransactions(databaseTransactions);
    } catch (error) {
      console.error("Dashboard loading error:", error);
      setLoadError(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setSelectedMonth(getCurrentMonth());
    loadData();

    const handleFocus = () => {
      loadData();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadData]);

  // Month selector
  const monthOptions = useMemo(() => {
    const options = [];

    for (let i = 0; i < 12; i++) {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - i);

      const value = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      options.push({
        value,
        label: date.toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        }),
      });
    }

    return options;
  }, []);

  // Transactions for selected month
  const monthlyTransactions = useMemo(() => {
    return transactions.filter(
      (transaction) =>
        transaction.date?.slice(0, 7) === selectedMonth
    );
  }, [transactions, selectedMonth]);

  const income = setup?.income || 0;

  const actualSpending = monthlyTransactions.reduce(
    (total, transaction) =>
      total + Number(transaction.amount || 0),
    0
  );

  const plannedExpenses = setup?.totalExpenses || 0;
  const availableToSave = income - actualSpending;
  const budgetRemaining = plannedExpenses - actualSpending;

  const budgetUsed =
    plannedExpenses > 0
      ? (actualSpending / plannedExpenses) * 100
      : 0;

  // Category-wise spending analysis
  const categoryAnalysis = Object.keys(categoryGroups).map(
    (category) => {
      const actual = monthlyTransactions
        .filter(
          (transaction) => transaction.category === category
        )
        .reduce(
          (total, transaction) =>
            total + Number(transaction.amount || 0),
          0
        );

      const plannedNames = categoryGroups[category];

      const planned = Object.entries(setup?.expenses || {})
        .filter(([name]) =>
          plannedNames.some(
            (plannedName) =>
              name.toLowerCase().replace(/\s/g, "").includes(
                plannedName.toLowerCase().replace(/\s/g, "")
              ) ||
              plannedName.toLowerCase().replace(/\s/g, "").includes(
                name.toLowerCase().replace(/\s/g, "")
              )
          )
        )
        .reduce(
          (total, [, amount]) =>
            total + Number(amount || 0),
          0
        );

      return {
        category,
        actual,
        planned,
        color: categoryColors[category],
      };
    }
  );

  const recentTransactions = [...monthlyTransactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const selectedMonthLabel =
    monthOptions.find(
      (month) => month.value === selectedMonth
    )?.label || "Selected Month";

  // Loading screen
  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex items-center justify-center p-6 min-h-[70vh]">
          <div className="text-center">
            <div className="text-5xl mb-4">💜</div>
            <h2 className="text-xl font-bold text-[#292044]">
              Loading your dashboard...
            </h2>
            <p className="text-sm text-[#89839A] mt-2">
              Fetching your financial data.
            </p>
          </div>
        </div>
      </main>
    );
  }

  // Error screen
  if (loadError) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex items-center justify-center p-6 min-h-[70vh]">
          <div className="bg-white p-8 rounded-3xl shadow-sm text-center max-w-md w-full">
            <div className="text-4xl mb-4">⚠️</div>
            <h1 className="text-xl font-bold text-[#292044] mb-3">
              Unable to load dashboard
            </h1>
            <p className="text-sm text-red-600 mb-6 break-words">
              {loadError}
            </p>
            <button
              onClick={() => {
                setLoading(true);
                loadData();
              }}
              className="bg-[#6D3CC8] text-white px-7 py-3 rounded-xl font-semibold hover:bg-[#5529A8]"
            >
              Try Again
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Setup not completed
  if (!setup) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex items-center justify-center p-6 min-h-[70vh]">
          <div className="bg-white p-10 rounded-3xl shadow-sm text-center max-w-md w-full">
            <div className="text-5xl mb-4">💜</div>
            <h1 className="text-2xl font-bold text-[#292044] mb-3">
              Welcome to SpendWise!
            </h1>
            <p className="text-[#777087] mb-6">
              Complete your financial setup to start managing your
              monthly expenses.
            </p>
            <Link
              href="/setup"
              className="inline-block bg-[#6D3CC8] text-white px-7 py-3 rounded-xl font-semibold hover:bg-[#5529A8]"
            >
              Start Financial Setup
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF9FF] text-[#292044]">
      <Navbar />

      <div className="max-w-7xl mx-auto px-5 md:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-8">
          <div>
            <p className="text-sm text-[#89839A] mb-1">
              Welcome back 👋
            </p>
            <h1 className="text-3xl font-bold">
              Your Dashboard
            </h1>
            <p className="text-[#89839A] mt-2">
              Track your money. Plan your future.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-white border border-[#E5DDF5] rounded-xl px-4 py-3 outline-none text-[#292044]"
            >
              {monthOptions.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>

            <Link
              href="/setup"
              className="bg-white border border-[#DCCFF2] px-5 py-3 rounded-xl font-medium hover:bg-[#F0E9FF]"
            >
              Edit Budget
            </Link>
          </div>
        </div>

        {/* Quick Navigation */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
          <Link
            href="/calendar"
            className="bg-[#6D3CC8] text-white rounded-xl p-4 text-center font-semibold hover:bg-[#5529A8] transition"
          >
            + Add Expenses
          </Link>

          <Link
            href="/savings"
            className="bg-white border border-[#E5DDF5] rounded-xl p-4 text-center font-semibold hover:bg-[#F0E9FF] transition"
          >
            Savings Tracker
          </Link>

          <Link
            href="/reports"
            className="bg-white border border-[#E5DDF5] rounded-xl p-4 text-center font-semibold hover:bg-[#F0E9FF] transition"
          >
            Monthly Reports
          </Link>

          <Link
            href="/budget"
            className="bg-white border border-[#E5DDF5] rounded-xl p-4 text-center font-semibold hover:bg-[#F0E9FF] transition"
          >
            Budget Analysis
          </Link>

          <Link
            href="/insights"
            className="bg-[#292044] text-white rounded-xl p-4 text-center font-semibold hover:bg-[#49366C] transition"
          >
            ✨ AI Insights
          </Link>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="bg-white p-6 rounded-2xl border border-[#EEE8F8] shadow-sm">
            <p className="text-sm text-[#89839A] mb-3">
              Monthly Income
            </p>
            <h2 className="text-2xl font-bold text-[#292044]">
              {money(income)}
            </h2>
            <p className="text-xs text-[#89839A] mt-3">
              Your planned monthly income
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-[#EEE8F8] shadow-sm">
            <p className="text-sm text-[#89839A] mb-3">
              Planned Expenses
            </p>
            <h2 className="text-2xl font-bold text-[#6D3CC8]">
              {money(plannedExpenses)}
            </h2>
            <p className="text-xs text-[#89839A] mt-3">
              Your planned monthly budget
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-[#EEE8F8] shadow-sm">
            <p className="text-sm text-[#89839A] mb-3">
              Actual Spending
            </p>
            <h2 className="text-2xl font-bold text-[#DC6480]">
              {money(actualSpending)}
            </h2>
            <p className="text-xs text-[#89839A] mt-3">
              Total recorded expenses
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-[#EEE8F8] shadow-sm">
            <p className="text-sm text-[#89839A] mb-3">
              Available Balance
            </p>
            <h2
              className={`text-2xl font-bold ${
                availableToSave >= 0
                  ? "text-emerald-600"
                  : "text-red-500"
              }`}
            >
              {availableToSave < 0 ? "-" : ""}
              {money(Math.abs(availableToSave))}
            </h2>
            <p className="text-xs text-[#89839A] mt-3">
              Income minus actual expenses
            </p>
          </div>
        </div>

        {/* Budget Overview */}
        <div className="bg-white rounded-2xl border border-[#EEE8F8] shadow-sm p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl font-bold">
                Monthly Budget Overview
              </h2>
              <p className="text-sm text-[#89839A] mt-1">
                {selectedMonthLabel}
              </p>
            </div>

            <span
              className={`text-sm font-semibold px-4 py-2 rounded-full ${
                budgetRemaining < 0
                  ? "bg-red-50 text-red-600"
                  : "bg-[#F0E9FF] text-[#6D3CC8]"
              }`}
            >
              {budgetRemaining < 0
                ? "Budget Exceeded"
                : "Within Budget"}
            </span>
          </div>

          <div className="flex justify-between text-sm mb-2">
            <span className="text-[#89839A]">Budget used</span>
            <span className="font-semibold">
              {budgetUsed.toFixed(1)}%
            </span>
          </div>

          <div className="w-full bg-[#F0E9FF] rounded-full h-3 overflow-hidden">
            <div
              className={`h-3 rounded-full transition-all ${
                budgetUsed > 100 ? "bg-red-500" : "bg-[#6D3CC8]"
              }`}
              style={{
                width: `${Math.min(budgetUsed, 100)}%`,
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-6">
            <div>
              <p className="text-sm text-[#89839A]">Planned Budget</p>
              <p className="text-lg font-bold mt-1">
                {money(plannedExpenses)}
              </p>
            </div>

            <div>
              <p className="text-sm text-[#89839A]">Amount Spent</p>
              <p className="text-lg font-bold text-[#DC6480] mt-1">
                {money(actualSpending)}
              </p>
            </div>

            <div>
              <p className="text-sm text-[#89839A]">
                Budget Remaining
              </p>
              <p
                className={`text-lg font-bold mt-1 ${
                  budgetRemaining < 0
                    ? "text-red-500"
                    : "text-emerald-600"
                }`}
              >
                {budgetRemaining < 0 ? "-" : ""}
                {money(Math.abs(budgetRemaining))}
              </p>
            </div>
          </div>
        </div>

        {/* Category Analysis */}
        <div className="bg-white rounded-2xl border border-[#EEE8F8] shadow-sm p-6 mb-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold">
              Spending by Category
            </h2>
            <p className="text-sm text-[#89839A] mt-1">
              See where your money goes this month.
            </p>
          </div>

          {actualSpending === 0 ? (
            <div className="text-center py-10">
              <div className="text-4xl mb-3">📊</div>
              <p className="font-semibold">
                No expenses recorded yet
              </p>
              <p className="text-sm text-[#89839A] mt-2">
                Add your daily expenses to see the analysis.
              </p>
              <Link
                href="/calendar"
                className="inline-block mt-4 text-[#6D3CC8] font-semibold"
              >
                Add your first expense →
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {categoryAnalysis
                .filter((item) => item.actual > 0)
                .sort((a, b) => b.actual - a.actual)
                .map((item) => {
                  const percentage =
                    (item.actual / actualSpending) * 100;

                  const isOverBudget =
                    item.planned > 0 &&
                    item.actual > item.planned;

                  return (
                    <div key={item.category}>
                      <div className="flex justify-between items-center gap-3 mb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{
                              backgroundColor: item.color,
                            }}
                          />
                          <span className="font-medium text-sm">
                            {item.category}
                          </span>
                        </div>

                        <div className="text-right">
                          <span className="font-semibold text-sm">
                            {money(item.actual)}
                          </span>
                          <span className="text-xs text-[#89839A] ml-2">
                            {percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>

                      <div className="w-full bg-[#F0E9FF] rounded-full h-2.5 overflow-hidden">
                        <div
                          className="h-2.5 rounded-full"
                          style={{
                            width: `${percentage}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>

                      {isOverBudget && (
                        <p className="text-xs text-red-500 mt-1">
                          Budget exceeded for this category.
                        </p>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Savings Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-gradient-to-br from-[#6D3CC8] to-[#9872E5] text-white rounded-2xl p-7">
            <p className="text-white/80 text-sm">
              Your Potential Savings
            </p>
            <h2 className="text-3xl font-bold mt-3">
              {availableToSave < 0 ? "-" : ""}
              {money(Math.abs(availableToSave))}
            </h2>
            <p className="text-white/80 text-sm mt-3">
              Remaining amount after your recorded expenses.
            </p>
            <Link
              href="/savings"
              className="inline-block bg-white text-[#6D3CC8] px-5 py-3 rounded-xl font-semibold mt-6 hover:bg-[#F0E9FF]"
            >
              View Savings Tracker →
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-[#EEE8F8] shadow-sm p-7">
            <p className="text-sm text-[#89839A]">
              Monthly Savings Target
            </p>
            <h2 className="text-3xl font-bold text-[#292044] mt-3">
              {money(setup.monthlySavings || 0)}
            </h2>

            <p className="text-sm text-[#89839A] mt-3">
              Your planned savings amount for the month.
            </p>

            <div className="mt-5 pt-5 border-t border-[#EEE8F8]">
              <p className="text-sm text-[#89839A]">
                Savings Goal
              </p>
              <h3 className="text-xl font-bold mt-1">
                {setup.purpose || "Your Future Goal"}
              </h3>
              <p className="text-sm text-[#6D3CC8] mt-1">
                Target: {money(setup.goalAmount || 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-2xl border border-[#EEE8F8] shadow-sm p-6 mb-8">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl font-bold">
                Recent Transactions
              </h2>
              <p className="text-sm text-[#89839A] mt-1">
                Your latest recorded expenses.
              </p>
            </div>

            <Link
              href="/calendar"
              className="text-sm font-semibold text-[#6D3CC8] hover:underline"
            >
              View All →
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-[#89839A]">
                No transactions available for this month.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#EEE8F8] text-[#89839A]">
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 pr-4 font-medium">Category</th>
                    <th className="py-3 pr-4 font-medium">Payment</th>
                    <th className="py-3 font-medium text-right">
                      Amount
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {recentTransactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="border-b border-[#F3EFF9] last:border-0"
                    >
                      <td className="py-4 pr-4 whitespace-nowrap">
                        {new Date(
                          `${transaction.date}T00:00:00`
                        ).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      <td className="py-4 pr-4">
                        {transaction.customName ||
                          transaction.category}
                      </td>

                      <td className="py-4 pr-4">
                        {transaction.paymentMethod || "—"}
                      </td>

                      <td className="py-4 text-right font-semibold text-[#DC6480]">
                        {money(Number(transaction.amount || 0))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Bottom Navigation */}
        <div className="bg-[#F0E9FF] rounded-2xl p-6 text-center">
          <h2 className="text-xl font-bold">
            Make smarter financial decisions 💜
          </h2>
          <p className="text-sm text-[#777087] mt-2 mb-5">
            Explore your reports and get insights into your spending habits.
          </p>

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/reports"
              className="bg-white text-[#6D3CC8] px-5 py-3 rounded-xl font-semibold hover:bg-[#E5D9FA]"
            >
              View Reports
            </Link>

            <Link
              href="/budget"
              className="bg-white text-[#6D3CC8] px-5 py-3 rounded-xl font-semibold hover:bg-[#E5D9FA]"
            >
              Budget Analysis
            </Link>

            <Link
              href="/insights"
              className="bg-[#6D3CC8] text-white px-5 py-3 rounded-xl font-semibold hover:bg-[#5529A8]"
            >
              ✨ Explore AI Insights
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-[#A29AAF] mt-8">
          SpendWise · Manage your money wisely.
        </p>
      </div>
    </main>
  );
}
