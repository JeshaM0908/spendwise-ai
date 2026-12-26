
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/navbar";

type SetupData = {
  income: number;
  monthlySavings: number;
  goalAmount: number;
  purpose: string;
};

type Transaction = {
  id: string;
  date: string;
  category: string;
  amount: number;
  paymentMethod?: string;
};

export default function SavingsPage() {
  const router = useRouter();

  const [setup, setSetup] = useState<SetupData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadSavingsData() {
      const supabase = createClient();

      try {
        setLoading(true);
        setError("");

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data: setupData, error: setupError } = await supabase
          .from("financial_setup")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (setupError) throw setupError;

        if (setupData) {
          setSetup({
            income: Number(setupData.monthly_income || 0),
            monthlySavings: Number(setupData.monthly_savings_target || 0),
            goalAmount: Number(setupData.savings_goal_amount || 0),
            purpose: setupData.savings_goal_purpose || "",
          });
        } else {
          setSetup(null);
        }

        const { data: expenseData, error: expenseError } = await supabase
          .from("expenses")
          .select("id, expense_date, category, amount, payment_method")
          .eq("user_id", user.id);

        if (expenseError) throw expenseError;

        const formattedTransactions: Transaction[] = (
          expenseData || []
        ).map((expense) => ({
          id: expense.id,
          date: expense.expense_date,
          category: expense.category,
          amount: Number(expense.amount || 0),
          paymentMethod: expense.payment_method,
        }));

        setTransactions(formattedTransactions);
      } catch (err) {
        console.error("Savings loading error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load savings information."
        );
      } finally {
        setLoading(false);
      }
    }

    loadSavingsData();
  }, [router]);

  const income = Number(setup?.income || 0);
  const savingsTarget = Number(setup?.monthlySavings || 0);
  const goalAmount = Number(setup?.goalAmount || 0);

  const monthlyTransactions = transactions.filter((transaction) =>
    transaction.date.startsWith(selectedMonth)
  );

  const totalExpenses = monthlyTransactions.reduce(
    (total, transaction) => total + Number(transaction.amount || 0),
    0
  );

  const availableToSave = income - totalExpenses;

  const progress =
    savingsTarget > 0
      ? Math.min(
          (Math.max(availableToSave, 0) / savingsTarget) * 100,
          100
        )
      : 0;

  const formatMoney = (amount: number) =>
    `₹${Math.abs(amount).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  const monthName = new Date(
    `${selectedMonth}-01T00:00:00`
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex min-h-[70vh] items-center justify-center text-[#6D3CC8]">
          <p className="font-semibold">Loading your savings...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#FAF9FF]">
        <Navbar />
        <div className="flex min-h-[70vh] items-center justify-center px-4">
          <div className="w-full max-w-lg rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-bold text-[#292044]">
              Unable to load savings
            </h2>
            <p className="mt-3 text-sm text-red-600">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#6D3CC8] px-6 py-3 font-semibold text-white hover:bg-[#5529A8]"
            >
              Try Again
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF9FF] text-[#292044]">
      <Navbar />

      <div className="px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link
                href="/dashboard"
                className="mb-3 inline-block text-sm font-medium text-[#6D3CC8] hover:underline"
              >
                ← Back to Dashboard
              </Link>
              <h1 className="text-3xl font-bold">Savings Overview</h1>
              <p className="mt-2 text-sm text-[#777087]">
                Track how much money is available to save every month.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Select Month
              </label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border border-[#E5DDF5] bg-white px-4 py-3 text-[#292044] outline-none focus:border-[#6D3CC8]"
              />
            </div>
          </div>

          {!setup ? (
            <div className="rounded-2xl border border-[#E5DDF5] bg-white p-8 text-center shadow-sm">
              <h2 className="text-xl font-bold">
                No financial setup found
              </h2>
              <p className="mt-2 text-sm text-[#777087]">
                Complete your financial setup to view your savings.
              </p>
              <Link
                href="/setup"
                className="mt-5 inline-block rounded-xl bg-[#6D3CC8] px-6 py-3 font-semibold text-white hover:bg-[#5529A8]"
              >
                Go to Setup
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6 rounded-3xl bg-gradient-to-br from-[#6D3CC8] to-[#5529A8] p-7 text-white shadow-lg">
                <p className="text-sm font-medium text-purple-100">
                  Available to Save · {monthName}
                </p>

                <h2 className="mt-3 text-4xl font-bold">
                  {availableToSave < 0 ? "-" : ""}
                  {formatMoney(availableToSave)}
                </h2>

                <p className="mt-3 text-sm text-purple-100">
                  {availableToSave >= 0
                    ? "This is the amount remaining after your recorded expenses."
                    : "Your recorded expenses have exceeded your monthly income."}
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-2xl border border-[#EAE4F5] bg-white p-6 shadow-sm">
                  <p className="text-sm text-[#777087]">Monthly Income</p>
                  <h3 className="mt-3 text-2xl font-bold">
                    {formatMoney(income)}
                  </h3>
                </div>

                <div className="rounded-2xl border border-[#EAE4F5] bg-white p-6 shadow-sm">
                  <p className="text-sm text-[#777087]">Actual Expenses</p>
                  <h3 className="mt-3 text-2xl font-bold text-[#DC6480]">
                    {formatMoney(totalExpenses)}
                  </h3>
                </div>

                <div className="rounded-2xl border border-[#EAE4F5] bg-white p-6 shadow-sm">
                  <p className="text-sm text-[#777087]">
                    Monthly Savings Target
                  </p>
                  <h3 className="mt-3 text-2xl font-bold text-[#6D3CC8]">
                    {formatMoney(savingsTarget)}
                  </h3>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-[#EAE4F5] bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">
                      Savings Target Progress
                    </h2>
                    <p className="mt-1 text-sm text-[#777087]">
                      Based on your remaining monthly balance.
                    </p>
                  </div>
                  <span className="text-xl font-bold text-[#6D3CC8]">
                    {Math.round(progress)}%
                  </span>
                </div>

                <div className="mt-5 h-3 overflow-hidden rounded-full bg-[#F0E9FF]">
                  <div
                    className="h-full rounded-full bg-[#6D3CC8] transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="mt-3 flex justify-between gap-3 text-sm text-[#777087]">
                  <span>
                    Available: {formatMoney(Math.max(availableToSave, 0))}
                  </span>
                  <span>Target: {formatMoney(savingsTarget)}</span>
                </div>

                {availableToSave >= savingsTarget && savingsTarget > 0 ? (
                  <p className="mt-4 text-sm font-semibold text-green-600">
                    Great! Your available balance has reached your savings target.
                  </p>
                ) : (
                  <p className="mt-4 text-sm text-[#777087]">
                    {availableToSave < 0
                      ? "Your expenses are currently higher than your income."
                      : "Keep tracking your expenses to reach your savings target."}
                  </p>
                )}
              </div>

              <div className="mt-6 rounded-2xl border border-[#EAE4F5] bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold">Your Savings Goal</h2>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#777087]">Goal Purpose</p>
                    <p className="mt-1 text-lg font-semibold">
                      {setup.purpose || "Not specified"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-[#777087]">Goal Amount</p>
                    <p className="mt-1 text-xl font-bold text-[#6D3CC8]">
                      {formatMoney(goalAmount)}
                    </p>
                  </div>
                </div>

                <p className="mt-4 rounded-xl bg-[#F7F3FF] p-4 text-sm text-[#777087]">
                  Your available balance is an estimate of what you could save.
                  It is not automatically counted as money actually saved or
                  added to your goal.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/calendar"
                  className="rounded-xl bg-[#6D3CC8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5529A8]"
                >
                  View Daily Expenses
                </Link>

                <Link
                  href="/dashboard"
                  className="rounded-xl border border-[#DCCFF2] bg-white px-5 py-3 text-sm font-semibold text-[#6D3CC8] hover:bg-[#F7F3FF]"
                >
                  Back to Dashboard
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
