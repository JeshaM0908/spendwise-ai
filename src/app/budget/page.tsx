
"use client";

import { useEffect, useState } from "react";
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
};

type Transaction = {
  id: string;
  date: string;
  category: string;
  amount: number;
  paymentMethod: string;
  customName?: string;
};

const categoryGroups = [
  {
    name: "Food & Essentials",
    plannedCategories: [
      "Groceries",
      "Restaurants/Food",
      "Snacks & Beverages",
      "Food Ordering",
      "Hostel/Mess Fees",
    ],
    actualCategories: ["Food"],
    icon: "🍔",
  },
  {
    name: "Travel & Transport",
    plannedCategories: [
      "Petrol/Diesel",
      "Bus/Train",
      "Cab/Auto",
      "Vehicle EMI",
      "Vehicle Maintenance",
      "Parking/Toll",
    ],
    actualCategories: ["Petrol", "Travel"],
    icon: "🚗",
  },
  {
    name: "Home & Bills",
    plannedCategories: [
      "Rent/House",
      "Electricity Bill",
      "Water Bill",
      "Internet/Wi-Fi",
      "Mobile Recharge",
      "Gas/LPG",
      "House Maintenance",
    ],
    actualCategories: ["Bills", "Household"],
    icon: "🏠",
  },
  {
    name: "Personal & Lifestyle",
    plannedCategories: [
      "Shopping",
      "Outing",
      "Movies/Entertainment",
      "Beauty & Personal Care",
      "Subscriptions",
      "Gifts",
    ],
    actualCategories: ["Shopping", "Entertainment", "Personal Care"],
    icon: "🛍️",
  },
  {
    name: "Financial & Other",
    plannedCategories: [
      "EMI/Loan",
      "Insurance",
      "Credit Card Payment",
      "Education Fees",
      "Medical Expenses",
    ],
    actualCategories: ["EMI", "Medical", "Education", "Other"],
    icon: "💳",
  },
];

const getLocalMonth = () => {
  const now = new Date();

  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;
};

export default function BudgetPage() {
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
            (total: number, item: { name?: string; amount?: string | number }) =>
              total + Number(item.amount || 0),
            0
          );

          setSetup({
            income: Number(row.monthly_income || 0),
            expenses: plannedExpenses,
            customExpenses,
            totalExpenses: standardTotal + customTotal,
            monthlySavings: Number(row.monthly_savings_target || 0),
            goalAmount: Number(row.savings_goal_amount || 0),
            purpose: row.savings_goal_purpose || "",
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
          paymentMethod: item.payment_method || "",
          customName: item.custom_name || "",
        }));

        setTransactions(formattedTransactions);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your budget data."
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

  const monthOptions = Array.from({ length: 12 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - index);

    return {
      value: `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`,
      label: date.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      }),
    };
  });

  const monthlyTransactions = transactions.filter(
    (transaction) => transaction.date?.slice(0, 7) === selectedMonth
  );

  const getPlannedAmount = (categories: string[]) => {
    if (!setup?.expenses) return 0;

    return categories.reduce(
      (total, category) =>
        total + Number(setup.expenses[category] || 0),
      0
    );
  };

  const getActualAmount = (categories: string[]) => {
    return monthlyTransactions
      .filter((transaction) =>
        categories.includes(transaction.category)
      )
      .reduce(
        (total, transaction) => total + Number(transaction.amount || 0),
        0
      );
  };

  const budgetDetails = categoryGroups.map((group) => {
    const planned = getPlannedAmount(group.plannedCategories);
    const actual = getActualAmount(group.actualCategories);

    const difference = planned - actual;
    const percentage =
      planned > 0 ? (actual / planned) * 100 : actual > 0 ? 100 : 0;

    return {
      ...group,
      planned,
      actual,
      difference,
      percentage,
      overBudget: actual > planned && planned > 0,
      noBudget: planned === 0 && actual > 0,
    };
  });

  const income = Number(setup?.income || 0);
  const totalPlanned = Number(setup?.totalExpenses || 0);

  const totalActual = monthlyTransactions.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const remainingBudget = totalPlanned - totalActual;
  const availableBalance = income - totalActual;

  const overBudgetCount = budgetDetails.filter(
    (item) => item.overBudget || item.noBudget
  ).length;

  const formatMoney = (amount: number) =>
    `₹${Math.abs(amount).toLocaleString("en-IN", {
      maximumFractionDigits: 0,
    })}`;

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex min-h-[70vh] items-center justify-center">
          <p className="font-semibold text-[#6D3CC8]">
            Loading your budget...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex min-h-[70vh] items-center justify-center px-5">
          <div className="w-full max-w-md rounded-3xl border border-[#E9E1F5] bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-red-500">
              Unable to Load Budget
            </h1>
            <p className="mt-3 text-sm text-[#89839A]">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-xl bg-[#6D3CC8] px-6 py-3 font-semibold text-white"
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
        <div className="flex min-h-[70vh] items-center justify-center px-5">
          <div className="w-full max-w-md rounded-3xl border border-[#E9E1F5] bg-white p-8 text-center shadow-sm">
            <div className="mb-4 text-5xl">💰</div>
            <h1 className="text-2xl font-bold text-[#292044]">
              Set Up Your Budget
            </h1>
            <p className="mt-3 text-[#89839A]">
              Complete your financial setup to view your budget analysis.
            </p>
            <Link
              href="/setup"
              className="mt-6 inline-block rounded-xl bg-[#6D3CC8] px-6 py-3 font-semibold text-white hover:bg-[#5529A8]"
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

      <div className="px-5 py-8 md:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <Link
                href="/dashboard"
                className="text-sm font-semibold text-[#6D3CC8] hover:underline"
              >
                ← Back to Dashboard
              </Link>

              <h1 className="mt-3 text-3xl font-bold md:text-4xl">
                Budget Analysis
              </h1>

              <p className="mt-2 text-[#89839A]">
                Compare your planned budget with your actual spending.
              </p>
            </div>

            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-xl border border-[#E5DDF2] bg-white px-4 py-3 font-semibold text-[#292044] outline-none focus:ring-2 focus:ring-[#6D3CC8]"
            >
              {monthOptions.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E9E1F5] bg-white p-5 shadow-sm">
              <p className="text-sm text-[#89839A]">Planned Budget</p>
              <h2 className="mt-2 text-2xl font-bold">
                {formatMoney(totalPlanned)}
              </h2>
              <p className="mt-2 text-xs text-[#89839A]">
                Your planned monthly expenses
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9E1F5] bg-white p-5 shadow-sm">
              <p className="text-sm text-[#89839A]">Actual Spending</p>
              <h2 className="mt-2 text-2xl font-bold text-[#6D3CC8]">
                {formatMoney(totalActual)}
              </h2>
              <p className="mt-2 text-xs text-[#89839A]">
                Total expenses recorded
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9E1F5] bg-white p-5 shadow-sm">
              <p className="text-sm text-[#89839A]">Budget Remaining</p>
              <h2
                className={`mt-2 text-2xl font-bold ${
                  remainingBudget >= 0
                    ? "text-green-600"
                    : "text-red-500"
                }`}
              >
                {remainingBudget < 0 ? "-" : ""}
                {formatMoney(remainingBudget)}
              </h2>
              <p className="mt-2 text-xs text-[#89839A]">
                {remainingBudget >= 0
                  ? "Still available in your budget"
                  : "You exceeded your planned budget"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9E1F5] bg-white p-5 shadow-sm">
              <p className="text-sm text-[#89839A]">Available Balance</p>
              <h2
                className={`mt-2 text-2xl font-bold ${
                  availableBalance >= 0
                    ? "text-green-600"
                    : "text-red-500"
                }`}
              >
                {availableBalance < 0 ? "-" : ""}
                {formatMoney(availableBalance)}
              </h2>
              <p className="mt-2 text-xs text-[#89839A]">
                Income minus actual spending
              </p>
            </div>
          </div>

          <section className="mb-8 rounded-2xl border border-[#E9E1F5] bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">
                  Overall Budget Usage
                </h2>
                <p className="mt-1 text-sm text-[#89839A]">
                  How much of your planned budget have you spent?
                </p>
              </div>

              <span className="text-xl font-bold text-[#6D3CC8]">
                {totalPlanned > 0
                  ? `${Math.round((totalActual / totalPlanned) * 100)}%`
                  : "0%"}
              </span>
            </div>

            <div className="h-4 w-full overflow-hidden rounded-full bg-[#F0E9FF]">
              <div
                className={`h-full rounded-full transition-all ${
                  totalActual > totalPlanned
                    ? "bg-red-500"
                    : "bg-[#6D3CC8]"
                }`}
                style={{
                  width: `${
                    totalPlanned > 0
                      ? Math.min((totalActual / totalPlanned) * 100, 100)
                      : 0
                  }%`,
                }}
              />
            </div>

            <div className="mt-3 flex justify-between text-sm">
              <span className="text-[#89839A]">
                Spent: {formatMoney(totalActual)}
              </span>
              <span className="text-[#89839A]">
                Budget: {formatMoney(totalPlanned)}
              </span>
            </div>
          </section>

          {overBudgetCount > 0 && (
            <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 p-5">
              <div className="flex items-start gap-3">
                <span className="text-2xl">⚠️</span>
                <div>
                  <h3 className="font-bold text-red-700">
                    Budget Alert!
                  </h3>
                  <p className="mt-1 text-sm text-red-600">
                    {overBudgetCount} categor{" "}
                    {overBudgetCount === 1 ? "y needs" : "ies need"} your
                    attention. Check your spending below.
                  </p>
                </div>
              </div>
            </div>
          )}

          <section className="mb-8 rounded-2xl border border-[#E9E1F5] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              Category-wise Budget Comparison
            </h2>
            <p className="mb-6 mt-1 text-sm text-[#89839A]">
              See how much you planned and how much you actually spent.
            </p>

            <div className="space-y-7">
              {budgetDetails.map((item) => (
                <div key={item.name}>
                  <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{item.icon}</span>
                      <div>
                        <h3 className="font-bold">{item.name}</h3>
                        <p className="text-xs text-[#89839A]">
                          Planned: {formatMoney(item.planned)}
                        </p>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <p className="font-bold">
                        {formatMoney(item.actual)}
                      </p>

                      {item.overBudget || item.noBudget ? (
                        <span className="text-xs font-semibold text-red-500">
                          {item.noBudget
                            ? "No planned budget"
                            : `Over by ${formatMoney(
                                item.actual - item.planned
                              )}`}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-green-600">
                          {item.planned > 0
                            ? `Under by ${formatMoney(item.difference)}`
                            : "No spending"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#F0E9FF]">
                    <div
                      className={`h-full rounded-full ${
                        item.overBudget || item.noBudget
                          ? "bg-red-500"
                          : "bg-[#8B5BD6]"
                      }`}
                      style={{
                        width: `${
                          item.planned > 0
                            ? Math.min(item.percentage, 100)
                            : item.actual > 0
                            ? 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  <p className="mt-2 text-xs text-[#89839A]">
                    {item.planned > 0
                      ? `${Math.round(item.percentage)}% of planned budget used`
                      : item.actual > 0
                      ? "Spending recorded without a planned budget"
                      : "No budget or spending recorded"}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#E9E1F5] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              Actual Expense Details
            </h2>

            <p className="mb-5 mt-1 text-sm text-[#89839A]">
              Expenses recorded for the selected month.
            </p>

            {monthlyTransactions.length === 0 ? (
              <div className="py-10 text-center">
                <span className="text-4xl">🧾</span>
                <p className="mt-3 font-semibold">
                  No expenses recorded
                </p>
                <p className="mt-1 text-sm text-[#89839A]">
                  Add expenses in your calendar to see the analysis here.
                </p>
                <Link
                  href="/calendar"
                  className="mt-5 inline-block rounded-xl bg-[#6D3CC8] px-5 py-3 font-semibold text-white hover:bg-[#5529A8]"
                >
                  Add Expenses
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[550px] text-left">
                  <thead>
                    <tr className="border-b border-[#EEE8F6] text-sm text-[#89839A]">
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 pr-4">Category</th>
                      <th className="py-3 pr-4">Payment Method</th>
                      <th className="py-3 text-right">Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {[...monthlyTransactions]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((transaction) => (
                        <tr
                          key={transaction.id}
                          className="border-b border-[#F3EFF8] last:border-0"
                        >
                          <td className="py-4 pr-4 text-sm text-[#777087]">
                            {new Date(
                              `${transaction.date}T00:00:00`
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>

                          <td className="py-4 pr-4 text-sm font-semibold">
                            {transaction.customName || transaction.category}
                          </td>

                          <td className="py-4 pr-4 text-sm text-[#777087]">
                            {transaction.paymentMethod || "-"}
                          </td>

                          <td className="py-4 text-right text-sm font-bold">
                            {formatMoney(Number(transaction.amount))}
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
              className="rounded-xl bg-[#6D3CC8] px-5 py-3 font-semibold text-white hover:bg-[#5529A8]"
            >
              Back to Dashboard
            </Link>

            <Link
              href="/calendar"
              className="rounded-xl border border-[#DCCFF2] bg-white px-5 py-3 font-semibold text-[#6D3CC8] hover:bg-[#F7F3FF]"
            >
              Manage Expenses
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
