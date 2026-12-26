
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const expenseGroups = [
  {
    title: "Home & Bills",
    items: [
      "Rent / House",
      "Electricity Bill",
      "Water Bill",
      "Internet / Wi-Fi",
      "Mobile Recharge",
      "Gas / LPG",
      "House Maintenance",
    ],
  },
  {
    title: "Food & Essentials",
    items: [
      "Groceries",
      "Restaurants / Food",
      "Snacks & Beverages",
      "Food Ordering",
      "Hostel / Mess Fees",
    ],
  },
  {
    title: "Travel & Transport",
    items: [
      "Petrol / Diesel",
      "Bus / Train",
      "Cab / Auto",
      "Vehicle EMI",
      "Vehicle Maintenance",
      "Parking / Toll",
    ],
  },
  {
    title: "Personal & Lifestyle",
    items: [
      "Shopping",
      "Outing",
      "Movies / Entertainment",
      "Beauty & Personal Care",
      "Subscriptions",
      "Gifts",
    ],
  },
  {
    title: "Financial & Other",
    items: [
      "EMI / Loan",
      "Insurance",
      "Credit Card Payment",
      "Education Fees",
      "Medical Expenses",
    ],
  },
];

export default function SetupPage() {
  const router = useRouter();

  const [income, setIncome] = useState("");
  const [expenses, setExpenses] = useState<Record<string, string>>({});
  const [customExpenses, setCustomExpenses] = useState([
    { name: "", amount: "" },
  ]);

  const [monthlySavings, setMonthlySavings] = useState("");
  const [goalAmount, setGoalAmount] = useState("");
  const [purpose, setPurpose] = useState("");
  const [customPurpose, setCustomPurpose] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const totalExpenses =
    Object.values(expenses).reduce(
      (total, amount) => total + (Number(amount) || 0),
      0
    ) +
    customExpenses.reduce(
      (total, item) => total + (Number(item.amount) || 0),
      0
    );

  const remaining =
    (Number(income) || 0) -
    totalExpenses -
    (Number(monthlySavings) || 0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaveError("");

    if (remaining < 0) {
      setSaveError(
        "Your planned expenses and savings are higher than your income."
      );
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setSaveError("Your session has expired. Please login again.");
        router.push("/login");
        return;
      }

      const setupData = {
        income: Number(income) || 0,
        expenses,
        customExpenses: customExpenses.filter(
          (item) => item.name.trim() !== ""
        ),
        totalExpenses,
        monthlySavings: Number(monthlySavings) || 0,
        goalAmount: Number(goalAmount) || 0,
        purpose: purpose === "Other" ? customPurpose : purpose,
        createdAt: new Date().toISOString(),
      };

      const { error: databaseError } = await supabase
        .from("financial_setup")
        .upsert(
          {
            user_id: user.id,
            monthly_income: setupData.income,
            planned_expenses: setupData.expenses,
            custom_expenses: setupData.customExpenses,
            monthly_savings_target: setupData.monthlySavings,
            savings_goal_amount: setupData.goalAmount,
            savings_goal_purpose: setupData.purpose,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "user_id",
          }
        );

      if (databaseError) {
        setSaveError(databaseError.message);
        return;
      }

      localStorage.setItem(
        "spendwiseSetup",
        JSON.stringify(setupData)
      );

      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      console.error(error);
      setSaveError("Unable to save your plan. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const inputStyle =
    "w-full rounded-xl border border-[#E5DDF5] bg-white px-4 py-3 text-[#292044] placeholder:text-[#89839A] outline-none focus:border-[#8054D9] focus:ring-2 focus:ring-[#F0E9FF]";

  return (
    <main className="min-h-screen bg-[#FAF9FF] px-4 py-10 text-[#292044] sm:px-8">
      <div className="mx-auto max-w-4xl">

        <div className="mb-8 text-center">
          <p className="text-xl font-extrabold text-[#6D3CC8]">
            SpendWise.
          </p>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">
            Let's plan your money 💜
          </h1>
          <p className="mt-3 text-[#777087]">
            Set up your monthly income, expenses and savings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-7">

          {/* Monthly Income */}
          <section className="rounded-3xl border border-[#EEE8F8] bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold">01. Monthly Income</h2>
            <p className="mb-5 mt-2 text-sm text-[#89839A]">
              How much money do you receive every month?
            </p>

            <label className="mb-2 block text-sm font-semibold">
              Monthly salary / income (₹)
            </label>

            <input
              type="number"
              min="0"
              step="1"
              required
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              placeholder="Example: 35000"
              className={inputStyle}
            />
          </section>

          {/* Monthly Expenses */}
          <section className="rounded-3xl border border-[#EEE8F8] bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold">02. Monthly Expenses</h2>
            <p className="mb-6 mt-2 text-sm text-[#89839A]">
              Enter how much you usually spend in each category per month.
              Leave unused categories empty.
            </p>

            <div className="space-y-7">
              {expenseGroups.map((group) => (
                <div key={group.title}>
                  <h3 className="mb-4 font-bold text-[#6D3CC8]">
                    {group.title}
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {group.items.map((item) => (
                      <div key={item}>
                        <label className="mb-2 block text-sm font-medium">
                          {item}
                        </label>

                        <input
                          type="number"
                          min="0"
                          step="1"
                          placeholder="₹ Monthly amount"
                          value={expenses[item] ?? ""}
                          onChange={(e) => {
                            const value = e.target.value;

                            setExpenses((previous) => ({
                              ...previous,
                              [item]: value,
                            }));
                          }}
                          className={inputStyle}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Other Expenses */}
            <div className="mt-8 border-t border-[#EEE8F8] pt-6">
              <h3 className="font-bold text-[#6D3CC8]">
                Other Expenses
              </h3>

              <p className="mb-4 mt-1 text-sm text-[#89839A]">
                Add any expense that is not listed above.
              </p>

              {customExpenses.map((item, index) => (
                <div key={index} className="mb-3 grid gap-3 sm:grid-cols-2">

                  <input
                    type="text"
                    placeholder="Expense name"
                    value={item.name}
                    className={inputStyle}
                    onChange={(e) => {
                      const value = e.target.value;

                      setCustomExpenses((previous) =>
                        previous.map((x, i) =>
                          i === index
                            ? { ...x, name: value }
                            : x
                        )
                      );
                    }}
                  />

                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Monthly amount (₹)"
                    value={item.amount}
                    className={inputStyle}
                    onChange={(e) => {
                      const value = e.target.value;

                      setCustomExpenses((previous) =>
                        previous.map((x, i) =>
                          i === index
                            ? { ...x, amount: value }
                            : x
                        )
                      );
                    }}
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setCustomExpenses((previous) => [
                    ...previous,
                    { name: "", amount: "" },
                  ])
                }
                className="mt-2 rounded-xl border border-[#DCCDF7] px-4 py-2.5 text-sm font-semibold text-[#6D3CC8] hover:bg-[#F0E9FF]"
              >
                + Add another expense
              </button>
            </div>
          </section>

          {/* Savings */}
          <section className="rounded-3xl border border-[#EEE8F8] bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold">03. Your Savings</h2>
            <p className="mb-5 mt-2 text-sm text-[#89839A]">
              Decide how much you want to save every month.
            </p>

            <label className="mb-2 block text-sm font-semibold">
              Monthly savings target (₹)
            </label>

            <input
              type="number"
              min="0"
              step="1"
              value={monthlySavings}
              onChange={(e) => setMonthlySavings(e.target.value)}
              placeholder="Example: 5000"
              className={inputStyle}
            />
          </section>

          {/* Savings Goal */}
          <section className="rounded-3xl border border-[#EEE8F8] bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold">04. Your Savings Goal 🎯</h2>
            <p className="mb-5 mt-2 text-sm text-[#89839A]">
              What are you planning to save money for?
            </p>

            <label className="mb-2 block text-sm font-semibold">
              Total goal amount (₹)
            </label>

            <input
              type="number"
              min="0"
              step="1"
              value={goalAmount}
              onChange={(e) => setGoalAmount(e.target.value)}
              placeholder="Example: 50000"
              className={inputStyle}
            />

            <label className="mb-2 mt-5 block text-sm font-semibold">
              Savings purpose
            </label>

            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className={inputStyle}
            >
              <option value="">Select your purpose</option>
              <option>Emergency Fund</option>
              <option>Education</option>
              <option>Shopping</option>
              <option>Travel / Vacation</option>
              <option>Buying a Vehicle</option>
              <option>Buying a Gadget</option>
              <option>Future Investment</option>
              <option>Other</option>
            </select>

            {purpose === "Other" && (
              <input
                type="text"
                value={customPurpose}
                onChange={(e) => setCustomPurpose(e.target.value)}
                placeholder="Enter your savings purpose"
                className={`${inputStyle} mt-4`}
              />
            )}
          </section>

          {/* Budget Summary */}
          <section className="rounded-3xl bg-[#F0E9FF] p-6 sm:p-8">
            <h2 className="text-xl font-bold">05. Your Monthly Plan</h2>

            <div className="mt-5 space-y-4">
              <div className="flex justify-between gap-3">
                <span>Monthly Income</span>
                <strong>
                  ₹{(Number(income) || 0).toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="flex justify-between gap-3">
                <span>Planned Expenses</span>
                <strong>
                  ₹{totalExpenses.toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="flex justify-between gap-3">
                <span>Monthly Savings</span>
                <strong>
                  ₹{(Number(monthlySavings) || 0).toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="border-t border-[#DCCDF7] pt-4">
                <div className="flex justify-between gap-3 font-bold">
                  <span>Remaining Balance</span>

                  <span className={remaining < 0 ? "text-red-600" : "text-[#6D3CC8]"}>
                    ₹{remaining.toLocaleString("en-IN")}
                  </span>
                </div>

                {remaining < 0 && (
                  <p className="mt-2 text-sm text-red-600">
                    Your planned expenses and savings are higher than your income.
                    Please review your amounts.
                  </p>
                )}
              </div>
            </div>
          </section>

          {saveError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
              {saveError}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[#6D3CC8] py-4 font-bold text-white shadow-lg shadow-purple-200 transition hover:bg-[#5529A8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving Your Plan..." : "Save My Plan & Continue →"}
          </button>

        </form>
      </div>
    </main>
  );
}
