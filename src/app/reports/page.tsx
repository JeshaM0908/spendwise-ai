
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/navbar";

type SetupData = {
  income: number;
  expenses: Record<string, string>;
  totalExpenses: number;
  monthlySavings: number;
};

type Transaction = {
  id: string;
  date: string;
  category: string;
  amount: number | string;
  customName?: string;
};

const groups = [
  { name: "Food & Essentials", categories: ["Food"] },
  { name: "Travel & Transport", categories: ["Petrol", "Travel"] },
  { name: "Home & Bills", categories: ["Bills", "Household"] },
  {
    name: "Personal & Lifestyle",
    categories: ["Shopping", "Entertainment", "Personal Care"],
  },
  {
    name: "Financial & Other",
    categories: ["EMI", "Medical", "Education", "Other"],
  },
];

const colors = [
  "#8052C9",
  "#A17BD9",
  "#C0A8E8",
  "#DC6480",
  "#E8A5B6",
];

const money = (value: number) =>
  `₹${Math.abs(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const getLocalMonth = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
};

const getPreviousMonth = (month: string) => {
  const date = new Date(`${month}-01T00:00:00`);
  date.setMonth(date.getMonth() - 1);

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
};

const getMonthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

export default function ReportsPage() {
  const router = useRouter();

  const [setup, setSetup] = useState<SetupData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(getLocalMonth());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const supabase = createClient();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/login");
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

        if (setupResult.error) throw setupResult.error;
        if (expensesResult.error) throw expensesResult.error;

        if (!active) return;

        if (setupResult.data) {
          const row = setupResult.data;

          const plannedExpenses =
            (row.planned_expenses || {}) as Record<string, string>;

          const customExpenses = Array.isArray(row.custom_expenses)
            ? row.custom_expenses
            : [];

          const standardTotal = Object.values(plannedExpenses).reduce(
            (total, amount) => total + Number(amount || 0),
            0
          );

          const customTotal = customExpenses.reduce(
            (total: number, item: { amount?: string | number }) =>
              total + Number(item.amount || 0),
            0
          );

          setSetup({
            income: Number(row.monthly_income || 0),
            expenses: plannedExpenses,
            totalExpenses: standardTotal + customTotal,
            monthlySavings: Number(row.monthly_savings_target || 0),
          });
        } else {
          setSetup(null);
        }

        const formattedTransactions: Transaction[] = (
          expensesResult.data || []
        ).map((item) => ({
          id: item.id,
          date: item.expense_date,
          category: item.category,
          amount: Number(item.amount || 0),
          customName: item.custom_name || "",
        }));

        setTransactions(formattedTransactions);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load report data."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [router]);

  const income = Number(setup?.income || 0);
  const plannedExpenses = Number(setup?.totalExpenses || 0);
  const previousMonth = getPreviousMonth(selectedMonth);

  const currentTransactions = transactions.filter((item) =>
    item.date.startsWith(selectedMonth)
  );

  const previousTransactions = transactions.filter((item) =>
    item.date.startsWith(previousMonth)
  );

  const calculateTotal = (items: Transaction[]) =>
    items.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

  const currentSpending = calculateTotal(currentTransactions);
  const previousSpending = calculateTotal(previousTransactions);
  const available = income - currentSpending;

  const categoryData = groups.map((group, index) => {
    const amount = currentTransactions
      .filter((item) => group.categories.includes(item.category))
      .reduce(
        (total, item) => total + Number(item.amount || 0),
        0
      );

    return {
      name: group.name,
      amount,
      color: colors[index],
    };
  });

  const categoriesWithSpending = categoryData.filter(
    (item) => item.amount > 0
  );

  const totalForChart = categoriesWithSpending.reduce(
    (total, item) => total + item.amount,
    0
  );

  let currentAngle = 0;

  const chartGradient =
    totalForChart > 0
      ? `conic-gradient(${categoriesWithSpending
          .map((item) => {
            const start = currentAngle;
            currentAngle += (item.amount / totalForChart) * 100;
            return `${item.color} ${start}% ${currentAngle}%`;
          })
          .join(", ")})`
      : "#EEE8F7";

  const comparisonDifference = currentSpending - previousSpending;

  const comparisonPercentage =
    previousSpending > 0
      ? (Math.abs(comparisonDifference) / previousSpending) * 100
      : null;

  const monthOptions = Array.from({ length: 12 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - index);

    const value = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}`;

    return {
      value,
      label: getMonthLabel(value),
    };
  });

  const insights: string[] = [];

  if (currentSpending === 0) {
    insights.push(
      "No expenses have been recorded for this month yet. Start tracking your expenses to generate insights."
    );
  } else {
    if (currentSpending > income) {
      insights.push(
        "Your recorded expenses are higher than your monthly income. Review your spending."
      );
    } else {
      insights.push(
        `You currently have ${money(available)} available after your recorded expenses.`
      );
    }

    if (plannedExpenses > 0 && currentSpending > plannedExpenses) {
      insights.push(
        `Your spending has exceeded your planned expense budget by ${money(
          currentSpending - plannedExpenses
        )}.`
      );
    } else if (plannedExpenses > 0) {
      insights.push(
        `You are ${money(
          plannedExpenses - currentSpending
        )} below your total planned expense budget.`
      );
    }

    if (comparisonDifference > 0) {
      insights.push(
        `You spent ${money(
          comparisonDifference
        )} more than the previous month.`
      );
    } else if (comparisonDifference < 0) {
      insights.push(
        `You spent ${money(
          Math.abs(comparisonDifference)
        )} less than the previous month.`
      );
    } else if (previousSpending > 0) {
      insights.push("Your spending is the same as the previous month.");
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex min-h-[70vh] items-center justify-center">
          <p className="font-semibold text-[#6D3CC8]">
            Loading your reports...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex min-h-[70vh] items-center justify-center p-5">
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-[#DC6480]">
              Unable to Load Reports
            </h1>
            <p className="mt-3 text-sm text-[#777087]">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#6D3CC8] px-5 py-3 text-white"
            >
              Try Again
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!setup) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex min-h-[70vh] items-center justify-center p-5">
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
            <h1 className="text-2xl font-bold">Complete Your Setup</h1>
            <p className="mt-3 text-sm text-[#777087]">
              Set up your income and budget to view reports.
            </p>
            <Link
              href="/setup"
              className="mt-5 inline-block rounded-xl bg-[#6D3CC8] px-5 py-3 text-white"
            >
              Go to Setup
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF9FF] text-[#292044]">
      <Navbar />

      <div className="px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link
                href="/dashboard"
                className="mb-3 inline-block text-sm font-semibold text-[#6D3CC8] hover:underline"
              >
                ← Back to Dashboard
              </Link>

              <h1 className="text-3xl font-bold">Monthly Reports</h1>

              <p className="mt-2 text-sm text-[#777087]">
                Understand your spending and financial progress.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Select Month
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border border-[#E5DDF5] bg-white px-4 py-3 text-sm outline-none focus:border-[#6D3CC8]"
              >
                {monthOptions.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            </div>
          </header>

          <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                title: "Monthly Income",
                amount: income,
                color: "text-[#292044]",
              },
              {
                title: "Planned Expenses",
                amount: plannedExpenses,
                color: "text-[#292044]",
              },
              {
                title: "Actual Spending",
                amount: currentSpending,
                color: "text-[#DC6480]",
              },
              {
                title: "Available to Save",
                amount: available,
                color:
                  available < 0
                    ? "text-[#DC6480]"
                    : "text-[#6D3CC8]",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[#EAE4F5] bg-white p-5 shadow-sm"
              >
                <p className="text-sm text-[#777087]">{item.title}</p>
                <h2 className={`mt-3 text-2xl font-bold ${item.color}`}>
                  {item.amount < 0 ? "-" : ""}
                  {money(item.amount)}
                </h2>
              </div>
            ))}
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#EAE4F5] bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold">Expense Distribution</h2>
              <p className="mt-1 text-sm text-[#777087]">
                Where your money is being spent.
              </p>

              <div className="mt-7 flex flex-col items-center gap-7 sm:flex-row sm:justify-around">
                <div
                  className="relative h-52 w-52 shrink-0 rounded-full"
                  style={{ background: chartGradient }}
                >
                  <div className="absolute inset-9 flex flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-xs text-[#777087]">
                      Total Spent
                    </span>
                    <strong className="mt-1 text-xl">
                      {money(currentSpending)}
                    </strong>
                  </div>
                </div>

                <div className="w-full space-y-4">
                  {categoriesWithSpending.length === 0 ? (
                    <p className="text-sm text-[#777087]">
                      No spending data available.
                    </p>
                  ) : (
                    categoriesWithSpending.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ background: item.color }}
                          />
                          <span>{item.name}</span>
                        </div>
                        <strong>{money(item.amount)}</strong>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#EAE4F5] bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold">
                Category-wise Spending
              </h2>
              <p className="mt-1 text-sm text-[#777087]">
                Amount spent in each category.
              </p>

              <div className="mt-7 space-y-6">
                {categoryData.map((item) => {
                  const percentage =
                    currentSpending > 0
                      ? (item.amount / currentSpending) * 100
                      : 0;

                  return (
                    <div key={item.name}>
                      <div className="mb-2 flex justify-between gap-3 text-sm">
                        <span className="font-medium">{item.name}</span>
                        <span className="font-semibold">
                          {money(item.amount)}
                        </span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-[#F0E9FF]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${percentage}%`,
                            background: item.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-[#EAE4F5] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              Month-to-Month Comparison
            </h2>

            <p className="mt-1 text-sm text-[#777087]">
              Compare {getMonthLabel(selectedMonth)} with{" "}
              {getMonthLabel(previousMonth)}.
            </p>

            <div className="mt-7 grid gap-6 sm:grid-cols-2">
              <div className="rounded-xl bg-[#F7F3FF] p-5">
                <p className="text-sm text-[#777087]">
                  {getMonthLabel(previousMonth)}
                </p>
                <h3 className="mt-3 text-2xl font-bold">
                  {money(previousSpending)}
                </h3>
                <p className="mt-2 text-xs text-[#777087]">
                  Previous month spending
                </p>
              </div>

              <div className="rounded-xl bg-[#F0E9FF] p-5">
                <p className="text-sm text-[#777087]">
                  {getMonthLabel(selectedMonth)}
                </p>
                <h3 className="mt-3 text-2xl font-bold text-[#6D3CC8]">
                  {money(currentSpending)}
                </h3>
                <p className="mt-2 text-xs text-[#777087]">
                  Selected month spending
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-[#EAE4F5] p-5">
              <p className="text-sm text-[#777087]">
                Spending Difference
              </p>

              {previousSpending === 0 ? (
                <p className="mt-2 font-semibold">
                  No previous month spending data available for comparison.
                </p>
              ) : (
                <>
                  <h3
                    className={`mt-2 text-2xl font-bold ${
                      comparisonDifference > 0
                        ? "text-[#DC6480]"
                        : comparisonDifference < 0
                        ? "text-green-600"
                        : "text-[#6D3CC8]"
                    }`}
                  >
                    {comparisonDifference > 0
                      ? "+"
                      : comparisonDifference < 0
                      ? "-"
                      : ""}
                    {money(comparisonDifference)}
                  </h3>

                  <p className="mt-2 text-sm text-[#777087]">
                    {comparisonDifference > 0
                      ? `Spending increased by ${comparisonPercentage?.toFixed(1)}% compared to the previous month.`
                      : comparisonDifference < 0
                      ? `Spending decreased by ${comparisonPercentage?.toFixed(1)}% compared to the previous month.`
                      : "Spending remained the same."}
                  </p>
                </>
              )}
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-[#EAE4F5] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">Spending Insights</h2>
            <p className="mt-1 text-sm text-[#777087]">
              Observations based on your recorded financial data.
            </p>

            <div className="mt-5 space-y-3">
              {insights.map((insight, index) => (
                <div
                  key={index}
                  className="flex gap-3 rounded-xl bg-[#F7F3FF] p-4"
                >
                  <span className="font-bold text-[#6D3CC8]">
                    {index + 1}.
                  </span>
                  <p className="text-sm leading-6 text-[#4D4266]">
                    {insight}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-[#EAE4F5] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">Expense Details</h2>
            <p className="mt-1 text-sm text-[#777087]">
              All recorded expenses for {getMonthLabel(selectedMonth)}.
            </p>

            {currentTransactions.length === 0 ? (
              <p className="mt-5 rounded-xl bg-[#F7F3FF] p-5 text-center text-sm text-[#777087]">
                No expenses recorded for this month.
              </p>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[500px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#EAE4F5] text-[#777087]">
                      <th className="pb-3 font-medium">Date</th>
                      <th className="pb-3 font-medium">Category</th>
                      <th className="pb-3 text-right font-medium">
                        Amount
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {[...currentTransactions]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-[#F0EBF7]"
                        >
                          <td className="py-4">
                            {new Date(
                              `${item.date}T00:00:00`
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}
                          </td>

                          <td className="py-4">
                            {item.category === "Other"
                              ? item.customName || "Other"
                              : item.category}
                          </td>

                          <td className="py-4 text-right font-semibold text-[#DC6480]">
                            {money(Number(item.amount || 0))}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="rounded-xl bg-[#6D3CC8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5529A8]"
            >
              Back to Dashboard
            </Link>

            <Link
              href="/calendar"
              className="rounded-xl border border-[#DCCFF2] bg-white px-5 py-3 text-sm font-semibold text-[#6D3CC8]"
            >
              Add Expenses
            </Link>
          </div>

          <footer className="py-8 text-center text-xs text-[#89839A]">
            SpendWise · Your money, better managed.
          </footer>
        </div>
      </div>
    </main>
  );
}
