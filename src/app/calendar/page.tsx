
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/navbar";

type Expense = {
  id: string;
  date: string;
  category: string;
  amount: number;
  paymentMethod: string;
  customName?: string;
};

type ExpenseDraft = {
  category: string;
  amount: string;
  paymentMethod: string;
  customName: string;
};

const categories = [
  "Food", "Petrol", "Travel", "Shopping", "Bills", "EMI",
  "Medical", "Education", "Entertainment", "Personal Care",
  "Household", "Other",
];

const paymentMethods = [
  "UPI", "Cash", "Debit Card", "Credit Card", "Net Banking",
];

const emptyDraft = (): ExpenseDraft => ({
  category: "Food",
  amount: "",
  paymentMethod: "UPI",
  customName: "",
});

const money = (amount: number) =>
  `₹${amount.toLocaleString("en-IN")}`;

export default function CalendarPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [month, setMonth] = useState("");
  const [drafts, setDrafts] = useState<ExpenseDraft[]>([emptyDraft()]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<ExpenseDraft>(emptyDraft());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        window.location.href = "/login";
        return;
      }

      const userId = authData.user.id;

      let { data, error: fetchError } = await supabase
        .from("expenses")
        .select("*")
        .eq("user_id", userId)
        .order("expense_date", { ascending: false });

      if (fetchError) throw fetchError;

      // One-time migration of existing localStorage expenses
      if (
        (!data || data.length === 0) &&
        !localStorage.getItem(`spendwiseMigrated_${userId}`)
      ) {
        const oldData = localStorage.getItem("spendwiseTransactions");

        if (oldData) {
          try {
            const oldExpenses: Expense[] = JSON.parse(oldData);

            if (Array.isArray(oldExpenses) && oldExpenses.length > 0) {
              const rows = oldExpenses
                .filter(
                  (item) =>
                    item.date &&
                    item.category &&
                    Number(item.amount) > 0 &&
                    item.paymentMethod
                )
                .map((item) => ({
                  user_id: userId,
                  expense_date: item.date,
                  category: item.category,
                  custom_name: item.customName || null,
                  amount: Number(item.amount),
                  payment_method: item.paymentMethod,
                }));

              if (rows.length > 0) {
                const { error: migrationError } = await supabase
                  .from("expenses")
                  .insert(rows);

                if (migrationError) throw migrationError;
              }
            }

            localStorage.setItem(
              `spendwiseMigrated_${userId}`,
              "true"
            );
          } catch (migrationError) {
            console.error("Expense migration error:", migrationError);
            throw migrationError;
          }
        } else {
          localStorage.setItem(
            `spendwiseMigrated_${userId}`,
            "true"
          );
        }
      }

      const { data: refreshedData, error: refreshedError } =
        await supabase
          .from("expenses")
          .select("*")
          .eq("user_id", userId)
          .order("expense_date", { ascending: false });

      if (refreshedError) throw refreshedError;

      setExpenses(
        (refreshedData || []).map((item) => ({
          id: item.id,
          date: item.expense_date,
          category: item.category,
          amount: Number(item.amount),
          paymentMethod: item.payment_method,
          customName: item.custom_name || "",
        }))
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to load expenses.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const today = new Date();
    const date = `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    setSelectedDate(date);
    setMonth(date.slice(0, 7));

    loadExpenses();
  }, [loadExpenses]);

  const year = Number(month.slice(0, 4));
  const monthNumber = Number(month.slice(5, 7));
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const firstDay = new Date(year, monthNumber - 1, 1).getDay();

  const monthExpenses = useMemo(
    () => expenses.filter((item) => item.date.startsWith(month)),
    [expenses, month]
  );

  const dailyExpenses = expenses.filter(
    (item) => item.date === selectedDate
  );

  const monthlyTotal = monthExpenses.reduce(
    (total, item) => total + Number(item.amount),
    0
  );

  const dailyTotal = dailyExpenses.reduce(
    (total, item) => total + Number(item.amount),
    0
  );

  const updateDraft = (
    index: number,
    field: keyof ExpenseDraft,
    value: string
  ) => {
    setDrafts((current) =>
      current.map((draft, i) =>
        i === index ? { ...draft, [field]: value } : draft
      )
    );
  };

  const addDraft = () => {
    setDrafts((current) => [...current, emptyDraft()]);
  };

  const saveDailyExpenses = async () => {
    const validDrafts = drafts.filter(
      (item) =>
        Number(item.amount) > 0 &&
        (item.category !== "Other" || item.customName.trim())
    );

    if (validDrafts.length === 0) {
      alert("Enter at least one valid expense. For Other, enter its name.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const supabase = createClient();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error("Please login again.");

      const rows = validDrafts.map((item) => ({
        user_id: authData.user.id,
        expense_date: selectedDate,
        category: item.category,
        amount: Number(item.amount),
        payment_method: item.paymentMethod,
        custom_name:
          item.category === "Other" ? item.customName.trim() : null,
      }));

      const { error: insertError } = await supabase
        .from("expenses")
        .insert(rows);

      if (insertError) throw insertError;

      await loadExpenses();
      setDrafts([emptyDraft()]);
      alert("Daily expenses saved successfully!");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to save expenses.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (expense: Expense) => {
    setEditingId(expense.id);
    setEditDraft({
      category: expense.category,
      amount: String(expense.amount),
      paymentMethod: expense.paymentMethod,
      customName: expense.customName || "",
    });
  };

  const saveEdit = async () => {
    if (
      !editingId ||
      Number(editDraft.amount) <= 0 ||
      (editDraft.category === "Other" && !editDraft.customName.trim())
    ) {
      alert("Please enter a valid amount and expense name.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const supabase = createClient();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error("Please login again.");

      const { error: updateError } = await supabase
        .from("expenses")
        .update({
          category: editDraft.category,
          amount: Number(editDraft.amount),
          payment_method: editDraft.paymentMethod,
          custom_name:
            editDraft.category === "Other"
              ? editDraft.customName.trim()
              : null,
        })
        .eq("id", editingId)
        .eq("user_id", authData.user.id);

      if (updateError) throw updateError;

      await loadExpenses();
      setEditingId(null);
      setEditDraft(emptyDraft());
      alert("Expense updated successfully!");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to update expense.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const deleteExpense = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this expense?")) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      const supabase = createClient();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error("Please login again.");

      const { error: deleteError } = await supabase
        .from("expenses")
        .delete()
        .eq("id", id)
        .eq("user_id", authData.user.id);

      if (deleteError) throw deleteError;

      await loadExpenses();

      if (editingId === id) {
        setEditingId(null);
      }

      alert("Expense deleted successfully!");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to delete expense.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const changeMonth = (value: string) => {
    setMonth(value);
    setSelectedDate(`${value}-01`);
    setEditingId(null);
  };

  return (
    <main className="min-h-screen bg-[#FAF9FF] text-[#292044]">
      <Navbar />

      <div className="px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div>
            <p className="text-sm font-medium text-[#777087]">SpendWise</p>
            <h1 className="mt-1 text-3xl font-bold">Expense Calendar</h1>
            <p className="mt-2 text-[#777087]">
              Select a date, record expenses and manage your spending.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading && (
            <p className="mt-5 text-sm text-[#777087]">
              Loading your expenses...
            </p>
          )}

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <p className="text-sm text-[#777087]">Monthly Spending</p>
              <h2 className="mt-2 text-2xl font-bold text-[#6D3CC8]">
                {money(monthlyTotal)}
              </h2>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <p className="text-sm text-[#777087]">Selected Day Spending</p>
              <h2 className="mt-2 text-2xl font-bold text-[#DC6480]">
                {money(dailyTotal)}
              </h2>
            </div>
          </div>

          <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-xl font-bold">Monthly Calendar</h2>
              <input
                type="month"
                value={month}
                onChange={(e) => changeMonth(e.target.value)}
                className="rounded-xl border border-[#E5DDF4] bg-white px-4 py-3 outline-none focus:border-[#6D3CC8]"
              />
            </div>

            <div className="mt-6 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-[#777087] sm:gap-3 sm:text-sm">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} className="py-2">{day}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-3">
              {Array.from({ length: firstDay }).map((_, index) => (
                <div key={`blank-${index}`} />
              ))}

              {Array.from({ length: daysInMonth }, (_, index) => {
                const day = index + 1;
                const date = `${month}-${String(day).padStart(2, "0")}`;
                const dayTotal = expenses
                  .filter((item) => item.date === date)
                  .reduce((total, item) => total + Number(item.amount), 0);

                const selected = selectedDate === date;

                return (
                  <button
                    key={date}
                    type="button"
                    onClick={() => {
                      setSelectedDate(date);
                      setEditingId(null);
                    }}
                    className={`min-h-16 rounded-xl border p-2 text-left transition sm:min-h-24 ${
                      selected
                        ? "border-[#6D3CC8] bg-[#F0E9FF]"
                        : "border-[#EEE8F8] bg-white hover:border-[#B99BEA]"
                    }`}
                  >
                    <span className="text-sm font-semibold">{day}</span>
                    {dayTotal > 0 && (
                      <span className="mt-2 block text-[10px] font-semibold text-[#6D3CC8] sm:text-xs">
                        {money(dayTotal)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-xl font-bold">
              Add Expenses for {selectedDate}
            </h2>

            <div className="mt-5 space-y-4">
              {drafts.map((draft, index) => (
                <div
                  key={index}
                  className="grid gap-3 rounded-xl border border-[#EEE8F8] p-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                  <div>
                    <label className="mb-2 block text-sm font-medium">Category</label>
                    <select
                      value={draft.category}
                      onChange={(e) =>
                        updateDraft(index, "category", e.target.value)
                      }
                      className="w-full rounded-lg border border-[#E5DDF4] bg-white p-3 text-sm"
                    >
                      {categories.map((category) => (
                        <option key={category}>{category}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">Amount (₹)</label>
                    <input
                      type="number"
                      min="1"
                      value={draft.amount}
                      onChange={(e) =>
                        updateDraft(index, "amount", e.target.value)
                      }
                      placeholder="Enter amount"
                      className="w-full rounded-lg border border-[#E5DDF4] bg-white p-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">Payment Method</label>
                    <select
                      value={draft.paymentMethod}
                      onChange={(e) =>
                        updateDraft(index, "paymentMethod", e.target.value)
                      }
                      className="w-full rounded-lg border border-[#E5DDF4] bg-white p-3 text-sm"
                    >
                      {paymentMethods.map((method) => (
                        <option key={method}>{method}</option>
                      ))}
                    </select>
                  </div>

                  {draft.category === "Other" && (
                    <div>
                      <label className="mb-2 block text-sm font-medium">Expense Name</label>
                      <input
                        value={draft.customName}
                        onChange={(e) =>
                          updateDraft(index, "customName", e.target.value)
                        }
                        placeholder="Enter expense name"
                        className="w-full rounded-lg border border-[#E5DDF4] bg-white p-3 text-sm"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={addDraft}
                disabled={saving}
                className="rounded-xl border border-[#6D3CC8] px-5 py-3 text-sm font-semibold text-[#6D3CC8] disabled:opacity-50"
              >
                + Add Another Expense
              </button>
              <button
                type="button"
                onClick={saveDailyExpenses}
                disabled={saving || loading}
                className="rounded-xl bg-[#6D3CC8] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Daily Expenses"}
              </button>
            </div>
          </section>

          <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-xl font-bold">Expenses on {selectedDate}</h2>
            <p className="mt-1 text-sm text-[#777087]">
              You can edit or delete any saved entry.
            </p>

            {dailyExpenses.length === 0 ? (
              <p className="mt-6 rounded-xl bg-[#FAF9FF] p-5 text-center text-sm text-[#777087]">
                No expenses recorded for this date.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {dailyExpenses.map((expense) => (
                  <div
                    key={expense.id}
                    className="rounded-xl border border-[#EEE8F8] p-4"
                  >
                    {editingId === expense.id ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <select
                          value={editDraft.category}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              category: e.target.value,
                            })
                          }
                          className="rounded-lg border border-[#E5DDF4] bg-white p-3 text-sm"
                        >
                          {categories.map((category) => (
                            <option key={category}>{category}</option>
                          ))}
                        </select>

                        <input
                          type="number"
                          min="1"
                          value={editDraft.amount}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              amount: e.target.value,
                            })
                          }
                          className="rounded-lg border border-[#E5DDF4] bg-white p-3 text-sm"
                          placeholder="Amount"
                        />

                        {editDraft.category === "Other" && (
                          <input
                            value={editDraft.customName}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                customName: e.target.value,
                              })
                            }
                            className="rounded-lg border border-[#E5DDF4] bg-white p-3 text-sm"
                            placeholder="Expense name"
                          />
                        )}

                        <select
                          value={editDraft.paymentMethod}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              paymentMethod: e.target.value,
                            })
                          }
                          className="rounded-lg border border-[#E5DDF4] bg-white p-3 text-sm"
                        >
                          {paymentMethods.map((method) => (
                            <option key={method}>{method}</option>
                          ))}
                        </select>

                        <div className="flex gap-2 sm:col-span-2">
                          <button
                            type="button"
                            onClick={saveEdit}
                            disabled={saving}
                            className="rounded-lg bg-[#6D3CC8] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            disabled={saving}
                            className="rounded-lg bg-[#F0E9FF] px-5 py-2 text-sm font-semibold text-[#6D3CC8]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-semibold">
                            {expense.category === "Other"
                              ? expense.customName || "Other"
                              : expense.category}
                          </h3>
                          <p className="mt-1 text-xs text-[#777087]">
                            {expense.paymentMethod}
                          </p>
                          <p className="mt-2 font-bold text-[#6D3CC8]">
                            {money(Number(expense.amount))}
                          </p>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEditing(expense)}
                            className="rounded-lg bg-[#F0E9FF] px-4 py-2 text-sm font-semibold text-[#6D3CC8]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteExpense(expense.id)}
                            disabled={saving}
                            className="rounded-lg bg-[#FFF0F2] px-4 py-2 text-sm font-semibold text-[#C64D69] disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
