"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/navbar";

type Expense = {
  id: string;
  expense_date: string;
  category: string;
  custom_name: string | null;
  amount: number | string;
  payment_method: string;
};

type FinancialSetup = {
  monthly_income: number | string;
  planned_expenses: Record<string, unknown> | null;
  custom_expenses: { name?: string; amount?: string | number }[] | null;
  monthly_savings_target: number | string | null;
  savings_goal_amount: number | string | null;
  savings_goal_purpose: string | null;
};

type Insight = {
  title: string;
  description: string;
  icon: string;
  color: string;
};

const categoryColors = [
  "#8055D9",
  "#A78BFA",
  "#D39AE8",
  "#E6A0B4",
  "#F0B58A",
  "#7E9FE8",
  "#75B9AD",
  "#B3A0D9",
];

function sumNumericValues(value: unknown): number {
  if (typeof value === "number" || typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (Array.isArray(value)) {
    return value.reduce<number>(
      (sum, item) => sum + sumNumericValues(item),
      0
    );
  }

  if (value !== null && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).reduce<number>(
      (sum, item) => sum + sumNumericValues(item),
      0
    );
  }

  return 0;
}

function formatCurrency(amount: number): string {
  return "₹" + Math.round(amount).toLocaleString("en-IN");
}

export default function InsightsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [setup, setSetup] = useState<FinancialSetup | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, "0")}`;
  });

  // Load user financial data from Supabase
  useEffect(() => {
    let active = true;

    async function loadInsights() {
      const supabase = createClient();

      try {
        setLoading(true);
        setError("");

        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData.user) {
          router.replace("/login");
          return;
        }

        const userId = authData.user.id;

        const [
          { data: setupData, error: setupError },
          { data: expenseData, error: expenseError },
        ] = await Promise.all([
          supabase
            .from("financial_setup")
            .select("*")
            .eq("user_id", userId)
            .maybeSingle(),

          supabase
            .from("expenses")
            .select(
              "id, expense_date, category, custom_name, amount, payment_method"
            )
            .eq("user_id", userId)
            .order("expense_date", { ascending: false }),
        ]);

        if (setupError) throw setupError;
        if (expenseError) throw expenseError;

        if (!setupData) {
          router.replace("/setup");
          return;
        }

        if (active) {
          setSetup(setupData as FinancialSetup);
          setExpenses((expenseData || []) as Expense[]);
        }
      } catch (err) {
        console.error("Insights loading error:", err);

        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your insights."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInsights();

    return () => {
      active = false;
    };
  }, [router]);

  // Month selector
  const monthOptions = useMemo(() => {
    const options: { value: string; label: string }[] = [];
    const now = new Date();

    for (let i = 0; i < 12; i++) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - i,
        1
      );

      options.push({
        value: `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}`,
        label: date.toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        }),
      });
    }

    return options;
  }, []);

  const income = Number(setup?.monthly_income || 0);

  const plannedExpenses = setup?.planned_expenses || {};
  const customExpenses = setup?.custom_expenses || [];

  const totalPlanned = useMemo(() => {
    const standardTotal = sumNumericValues(plannedExpenses);

    const customTotal = customExpenses.reduce<number>(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );

    return standardTotal + customTotal;
  }, [plannedExpenses, customExpenses]);

  // Selected month expenses
  const monthlyTransactions = useMemo(() => {
    return expenses.filter(
      (expense) =>
        expense.expense_date?.slice(0, 7) === selectedMonth
    );
  }, [expenses, selectedMonth]);

  const actualSpending = useMemo(() => {
    return monthlyTransactions.reduce<number>(
      (sum, expense) => sum + Number(expense.amount || 0),
      0
    );
  }, [monthlyTransactions]);

  const availableToSave = income - actualSpending;

  const savingsTarget = Number(
    setup?.monthly_savings_target || 0
  );

  const savingsProgress =
    savingsTarget > 0
      ? Math.max(
          0,
          Math.min((availableToSave / savingsTarget) * 100, 100)
        )
      : 0;

  const budgetUsed =
    totalPlanned > 0
      ? (actualSpending / totalPlanned) * 100
      : 0;

  // Category-wise spending
  const categoryAnalysis = useMemo(() => {
    const categoryTotals: Record<string, number> = {};

    monthlyTransactions.forEach((expense) => {
      const category = expense.category || "Other";

      categoryTotals[category] =
        (categoryTotals[category] || 0) +
        Number(expense.amount || 0);
    });

    return Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage:
          actualSpending > 0
            ? (amount / actualSpending) * 100
            : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthlyTransactions, actualSpending]);

  const highestCategory = categoryAnalysis[0];

  // Previous month calculation
  const previousMonth = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number);
    const date = new Date(year, month - 2, 1);

    return `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}`;
  }, [selectedMonth]);

  const previousMonthSpending = useMemo(() => {
    return expenses
      .filter(
        (expense) =>
          expense.expense_date?.slice(0, 7) === previousMonth
      )
      .reduce<number>(
        (sum, expense) => sum + Number(expense.amount || 0),
        0
      );
  }, [expenses, previousMonth]);

  const spendingDifference =
    actualSpending - previousMonthSpending;

  const spendingChangePercentage =
    previousMonthSpending > 0
      ? (Math.abs(spendingDifference) /
          previousMonthSpending) *
        100
      : 0;

  // Smart insights
  const insights = useMemo<Insight[]>(() => {
    const result: Insight[] = [];

    if (monthlyTransactions.length === 0) {
      result.push({
        title: "Start tracking your expenses",
        description:
          "Add your daily expenses in the calendar to receive personalized monthly insights.",
        icon: "📊",
        color: "bg-purple-50",
      });

      return result;
    }

    if (budgetUsed > 100) {
      result.push({
        title: "Budget exceeded",
        description: `You have spent ${formatCurrency(
          actualSpending - totalPlanned
        )} more than your planned expenses.`,
        icon: "⚠️",
        color: "bg-rose-50",
      });
    } else if (totalPlanned > 0) {
      result.push({
        title: "You are within your budget",
        description: `You have ${formatCurrency(
          totalPlanned - actualSpending
        )} remaining from your planned expense budget.`,
        icon: "✅",
        color: "bg-green-50",
      });
    }

    if (highestCategory) {
      result.push({
        title: "Your highest spending category",
        description: `${highestCategory.category} accounts for ${highestCategory.percentage.toFixed(
          1
        )}% of your total spending this month.`,
        icon: "📌",
        color: "bg-purple-50",
      });
    }

    if (previousMonthSpending > 0) {
      if (spendingDifference > 0) {
        result.push({
          title: "Spending increased",
          description: `Your spending increased by ${formatCurrency(
            spendingDifference
          )} (${spendingChangePercentage.toFixed(
            1
          )}%) compared with the previous month.`,
          icon: "📈",
          color: "bg-orange-50",
        });
      } else if (spendingDifference < 0) {
        result.push({
          title: "Great spending control!",
          description: `You spent ${formatCurrency(
            Math.abs(spendingDifference)
          )} less than the previous month.`,
          icon: "🎉",
          color: "bg-green-50",
        });
      } else {
        result.push({
          title: "Spending remained the same",
          description:
            "Your spending is almost the same as the previous month.",
          icon: "📊",
          color: "bg-blue-50",
        });
      }
    }

    if (availableToSave < 0) {
      result.push({
        title: "Expenses are higher than income",
        description:
          "Your recorded expenses are greater than your monthly income. Review your spending.",
        icon: "🚨",
        color: "bg-rose-50",
      });
    } else if (
      savingsTarget > 0 &&
      availableToSave >= savingsTarget
    ) {
      result.push({
        title: "Savings target achieved",
        description:
          "Your remaining balance is enough to meet your monthly savings target.",
        icon: "💰",
        color: "bg-green-50",
      });
    }

    return result;
  }, [
    monthlyTransactions.length,
    budgetUsed,
    actualSpending,
    totalPlanned,
    highestCategory,
    previousMonthSpending,
    spendingDifference,
    spendingChangePercentage,
    availableToSave,
    savingsTarget,
  ]);

  // Saving tips
  const savingTips = useMemo(() => {
    const tips: string[] = [];

    if (highestCategory) {
      tips.push(
        `Review your ${highestCategory.category} expenses. This is currently your highest spending category.`
      );
    }

    if (budgetUsed > 80) {
      tips.push(
        "You have used most of your planned expense budget. Try to limit unnecessary purchases for the rest of the month."
      );
    }

    if (
      availableToSave > 0 &&
      savingsTarget > 0 &&
      availableToSave < savingsTarget
    ) {
      tips.push(
        `You need to retain another ${formatCurrency(
          savingsTarget - availableToSave
        )} to reach your monthly savings target.`
      );
    }

    if (categoryAnalysis.length >= 2) {
      tips.push(
        `Compare ${categoryAnalysis[0].category} and ${categoryAnalysis[1].category} spending to identify where you can reduce expenses.`
      );
    }

    if (tips.length === 0) {
      tips.push(
        "Keep recording your expenses regularly to receive useful saving suggestions."
      );
    }

    return tips;
  }, [
    highestCategory,
    budgetUsed,
    availableToSave,
    savingsTarget,
    categoryAnalysis,
  ]);

  const selectedMonthLabel =
    monthOptions.find((month) => month.value === selectedMonth)
      ?.label || selectedMonth;

  // Loading screen
  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex min-h-[70vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E8DFFF] border-t-[#6D3CC8]" />
            <p className="mt-4 text-sm text-[#777087]">
              Loading your insights...
            </p>
          </div>
        </div>
      </main>
    );
  }

  // Error screen
  if (error) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="p-8">
          <div className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#292044]">
              Unable to load insights
            </h2>
            <p className="mt-2 text-sm text-rose-600">
              {error}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#6D3CC8] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF9FF] text-[#292044]">
      <Navbar />

      <div className="px-4 py-6 md:px-8">
        <div className="mx-auto max-w-7xl">

          {/* Header */}
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <button
                onClick={() => router.push("/dashboard")}
                className="mb-3 text-sm font-medium text-[#8055D9] hover:underline"
              >
                ← Back to Dashboard
              </button>

              <h1 className="text-3xl font-bold">
                Smart Insights ✨
              </h1>

              <p className="mt-2 text-sm text-[#89839A]">
                Understand your spending habits and make smarter financial decisions.
              </p>
            </div>

            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-xl border border-[#E7DDF8] bg-white px-4 py-3 text-sm font-medium text-[#5529A8] outline-none focus:border-[#8055D9]"
            >
              {monthOptions.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
          </div>

          {/* Summary cards */}
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#EEE8F8] bg-white p-5 shadow-sm">
              <p className="text-sm text-[#89839A]">
                Monthly Income
              </p>
              <h2 className="mt-3 text-2xl font-bold">
                {formatCurrency(income)}
              </h2>
              <p className="mt-2 text-xs text-[#89839A]">
                Your monthly income
              </p>
            </div>

            <div className="rounded-2xl border border-[#EEE8F8] bg-white p-5 shadow-sm">
              <p className="text-sm text-[#89839A]">
                Total Spending
              </p>
              <h2 className="mt-3 text-2xl font-bold text-[#DC6480]">
                {formatCurrency(actualSpending)}
              </h2>
              <p className="mt-2 text-xs text-[#89839A]">
                {monthlyTransactions.length} recorded expenses
              </p>
            </div>

            <div className="rounded-2xl border border-[#EEE8F8] bg-white p-5 shadow-sm">
              <p className="text-sm text-[#89839A]">
                Available Balance
              </p>
              <h2
                className={`mt-3 text-2xl font-bold ${
                  availableToSave >= 0
                    ? "text-[#319B78]"
                    : "text-rose-600"
                }`}
              >
                {formatCurrency(availableToSave)}
              </h2>
              <p className="mt-2 text-xs text-[#89839A]">
                Income minus recorded spending
              </p>
            </div>

            <div className="rounded-2xl border border-[#EEE8F8] bg-white p-5 shadow-sm">
              <p className="text-sm text-[#89839A]">
                Budget Used
              </p>
              <h2 className="mt-3 text-2xl font-bold text-[#8055D9]">
                {budgetUsed.toFixed(1)}%
              </h2>
              <p className="mt-2 text-xs text-[#89839A]">
                Of your planned expense budget
              </p>
            </div>
          </div>

          {/* Budget progress */}
          <section className="mb-8 rounded-2xl border border-[#EEE8F8] bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">
                  Monthly Budget Overview
                </h2>
                <p className="mt-1 text-sm text-[#89839A]">
                  {selectedMonthLabel}
                </p>
              </div>

              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  budgetUsed > 100
                    ? "bg-rose-50 text-rose-600"
                    : "bg-purple-50 text-[#6D3CC8]"
                }`}
              >
                {budgetUsed > 100 ? "Over budget" : "Budget status"}
              </span>
            </div>

            <div className="mb-2 flex justify-between text-sm">
              <span className="text-[#777087]">
                Actual spending
              </span>
              <span className="font-semibold">
                {formatCurrency(actualSpending)} /{" "}
                {formatCurrency(totalPlanned)}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-[#F0EAF9]">
              <div
                className={`h-full rounded-full transition-all ${
                  budgetUsed > 100
                    ? "bg-[#DC6480]"
                    : "bg-[#8055D9]"
                }`}
                style={{
                  width: `${Math.min(budgetUsed, 100)}%`,
                }}
              />
            </div>

            <p className="mt-3 text-sm text-[#89839A]">
              {totalPlanned > 0
                ? budgetUsed > 100
                  ? `You exceeded your planned budget by ${formatCurrency(
                      actualSpending - totalPlanned
                    )}.`
                  : `${formatCurrency(
                      totalPlanned - actualSpending
                    )} remaining in your planned budget.`
                : "Add planned expenses in your financial setup to track your budget."}
            </p>
          </section>

          {/* Category analysis and month comparison */}
          <section className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">

            {/* Category analysis */}
            <div className="rounded-2xl border border-[#EEE8F8] bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold">
                Spending by Category
              </h2>
              <p className="mt-1 text-sm text-[#89839A]">
                Where your money goes this month
              </p>

              {categoryAnalysis.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="text-4xl">📊</div>
                  <p className="mt-3 text-sm text-[#89839A]">
                    No expenses recorded for this month.
                  </p>
                </div>
              ) : (
                <>
                  <div className="my-7 flex justify-center">
                    <div
                      className="relative h-48 w-48 rounded-full"
                      style={{
                        background: `conic-gradient(${categoryAnalysis
                          .map((item, index, array) => {
                            const start = array
                              .slice(0, index)
                              .reduce(
                                (sum, previous) =>
                                  sum + previous.percentage,
                                0
                              );

                            const end = start + item.percentage;

                            return `${
                              categoryColors[
                                index % categoryColors.length
                              ]
                            } ${start}% ${end}%`;
                          })
                          .join(", ")})`,
                      }}
                    >
                      <div className="absolute inset-7 flex flex-col items-center justify-center rounded-full bg-white">
                        <span className="text-xs text-[#89839A]">
                          Total spent
                        </span>
                        <span className="mt-1 text-lg font-bold">
                          {formatCurrency(actualSpending)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {categoryAnalysis.map((item, index) => (
                      <div key={item.category}>
                        <div className="mb-1 flex justify-between gap-3 text-sm">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3 w-3 rounded-sm"
                              style={{
                                backgroundColor:
                                  categoryColors[
                                    index % categoryColors.length
                                  ],
                              }}
                            />
                            <span className="text-[#514A62]">
                              {item.category}
                            </span>
                          </div>

                          <span className="font-semibold">
                            {formatCurrency(item.amount)}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-[#F0EAF9]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${item.percentage}%`,
                              backgroundColor:
                                categoryColors[
                                  index % categoryColors.length
                                ],
                            }}
                          />
                        </div>

                        <p className="mt-1 text-right text-xs text-[#89839A]">
                          {item.percentage.toFixed(1)}%
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Month comparison */}
            <div className="rounded-2xl border border-[#EEE8F8] bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold">
                Month-to-Month Comparison
              </h2>

              <p className="mt-1 text-sm text-[#89839A]">
                Compare your current spending with the previous month
              </p>

              <div className="mt-8 space-y-7">
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-[#777087]">
                      Previous month
                    </span>
                    <span className="font-semibold">
                      {formatCurrency(previousMonthSpending)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-[#F0EAF9]">
                    <div
                      className="h-full rounded-full bg-[#B9A1EA]"
                      style={{
                        width: `${
                          previousMonthSpending > 0
                            ? Math.max(
                                5,
                                (previousMonthSpending /
                                  Math.max(
                                    previousMonthSpending,
                                    actualSpending
                                  )) *
                                  100
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-[#777087]">
                      Selected month
                    </span>
                    <span className="font-semibold">
                      {formatCurrency(actualSpending)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-[#F0EAF9]">
                    <div
                      className="h-full rounded-full bg-[#8055D9]"
                      style={{
                        width: `${
                          actualSpending > 0
                            ? Math.max(
                                5,
                                (actualSpending /
                                  Math.max(
                                    previousMonthSpending,
                                    actualSpending
                                  )) *
                                  100
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-9 rounded-xl bg-[#F6F1FF] p-5">
                <p className="text-sm text-[#777087]">
                  Spending difference
                </p>

                <h3
                  className={`mt-2 text-2xl font-bold ${
                    spendingDifference > 0
                      ? "text-[#DC6480]"
                      : "text-[#319B78]"
                  }`}
                >
                  {spendingDifference > 0 ? "+" : ""}
                  {formatCurrency(spendingDifference)}
                </h3>

                <p className="mt-2 text-sm text-[#777087]">
                  {previousMonthSpending === 0
                    ? "No previous month spending data available."
                    : spendingDifference > 0
                    ? `You spent ${spendingChangePercentage.toFixed(
                        1
                      )}% more than the previous month.`
                    : spendingDifference < 0
                    ? `You spent ${spendingChangePercentage.toFixed(
                        1
                      )}% less than the previous month.`
                    : "Your spending is unchanged."}
                </p>
              </div>
            </div>
          </section>

          {/* Smart insights */}
          <section className="mb-8 rounded-2xl border border-[#EEE8F8] bg-white p-6 shadow-sm">
            <div className="mb-5">
              <h2 className="text-lg font-bold">
                Your Smart Insights ✨
              </h2>
              <p className="mt-1 text-sm text-[#89839A]">
                Observations based on your recorded financial activity
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {insights.map((insight, index) => (
                <div
                  key={`${insight.title}-${index}`}
                  className={`rounded-xl p-5 ${insight.color}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">
                      {insight.icon}
                    </span>
                    <div>
                      <h3 className="font-semibold">
                        {insight.title}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-[#625B70]">
                        {insight.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Saving tips */}
          <section className="mb-8 rounded-2xl border border-[#E8DDF9] bg-gradient-to-br from-[#F4EEFF] to-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#5529A8]">
              Saving Tips for You 💡
            </h2>

            <p className="mt-1 text-sm text-[#777087]">
              Small changes can help you save more money.
            </p>

            <div className="mt-5 space-y-4">
              {savingTips.map((tip, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-[#8055D9]">
                    {index + 1}
                  </span>

                  <p className="pt-1 text-sm leading-6 text-[#514A62]">
                    {tip}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Recent expenses */}
          <section className="rounded-2xl border border-[#EEE8F8] bg-white p-6 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">
                  Recent Expenses
                </h2>
                <p className="mt-1 text-sm text-[#89839A]">
                  Your latest recorded expenses for{" "}
                  {selectedMonthLabel}
                </p>
              </div>

              <button
                onClick={() => router.push("/calendar")}
                className="rounded-xl bg-[#F0E9FF] px-4 py-2.5 text-sm font-semibold text-[#6D3CC8] transition hover:bg-[#E6D9FF]"
              >
                View Calendar →
              </button>
            </div>

            {monthlyTransactions.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-3xl">🧾</p>
                <p className="mt-3 text-sm text-[#89839A]">
                  No expenses recorded for this month.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[550px] text-left">
                  <thead>
                    <tr className="border-b border-[#F0EAF9] text-xs uppercase text-[#89839A]">
                      <th className="px-3 py-3 font-medium">
                        Date
                      </th>
                      <th className="px-3 py-3 font-medium">
                        Category
                      </th>
                      <th className="px-3 py-3 font-medium">
                        Payment
                      </th>
                      <th className="px-3 py-3 text-right font-medium">
                        Amount
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {monthlyTransactions
                      .slice(0, 10)
                      .map((expense) => (
                        <tr
                          key={expense.id}
                          className="border-b border-[#F5F1FA] last:border-0"
                        >
                          <td className="px-3 py-4 text-sm text-[#625B70]">
                            {new Date(
                              `${expense.expense_date}T00:00:00`
                            ).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>

                          <td className="px-3 py-4">
                            <p className="text-sm font-medium">
                              {expense.category}
                            </p>

                            {expense.custom_name && (
                              <p className="mt-1 text-xs text-[#89839A]">
                                {expense.custom_name}
                              </p>
                            )}
                          </td>

                          <td className="px-3 py-4 text-sm text-[#777087]">
                            {expense.payment_method}
                          </td>

                          <td className="px-3 py-4 text-right text-sm font-semibold text-[#DC6480]">
                            {formatCurrency(
                              Number(expense.amount)
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <p className="mt-6 text-center text-xs text-[#A39CAF]">
            Insights are calculated from your manually recorded expenses.
          </p>
        </div>
      </div>
    </main>
  );
}