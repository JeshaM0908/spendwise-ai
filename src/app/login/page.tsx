
"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError(
          loginError.message.includes("Email not confirmed")
            ? "Please verify your email before logging in."
            : loginError.message
        );
        return;
      }

      if (!data.user) {
        setError("Unable to find your account. Please try again.");
        return;
      }

      const { data: setup, error: setupError } = await supabase
        .from("financial_setup")
        .select("id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (setupError) {
        setError("Login successful, but setup could not be checked: " + setupError.message);
        return;
      }

      router.push(setup ? "/dashboard" : "/setup");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF9FF] px-6 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#EEE8F8] bg-white p-8 shadow-xl shadow-purple-100 sm:p-10">

        <Link href="/" className="text-2xl font-extrabold text-[#6D3CC8]">
          SpendWise.
        </Link>

        <div className="mt-9">
          <h1 className="text-3xl font-extrabold text-[#292044]">
            Welcome back!
          </h1>
          <p className="mt-2 text-sm text-[#89839A]">
            Login to manage your money smarter.
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#292044]">
              Email Address
            </label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-[#E5DDF5] bg-white px-4 py-3 text-[#292044] placeholder:text-[#89839A] outline-none transition focus:border-[#8054D9] focus:ring-2 focus:ring-[#F0E9FF]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#292044]">
              Password
            </label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-[#E5DDF5] bg-white px-4 py-3 text-[#292044] placeholder:text-[#89839A] outline-none transition focus:border-[#8054D9] focus:ring-2 focus:ring-[#F0E9FF]"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#6D3CC8] py-3.5 font-semibold text-white transition hover:bg-[#5529A8] disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login →"}
          </button>

        </form>

        <p className="mt-7 text-center text-sm text-[#777087]">
          Don't have an account?{" "}
          <Link href="/signup" className="font-bold text-[#6D3CC8] hover:underline">
            Sign Up
          </Link>
        </p>

        <Link href="/" className="mt-6 block text-center text-sm text-[#89839A] hover:text-[#6D3CC8]">
          ← Back to Home
        </Link>

      </div>
    </main>
  );
}
