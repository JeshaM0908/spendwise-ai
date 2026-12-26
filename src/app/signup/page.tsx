
"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setMessage("");

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (error) {
        setError(error.message);
        return;
      }

      if (data.session) {
        router.push("/setup");
        router.refresh();
      } else {
        setMessage(
          "Account created! Please check your email and verify your account before logging in."
        );
      }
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

        <div className="mt-8">
          <h1 className="text-3xl font-extrabold text-[#292044]">
            Create Account
          </h1>
          <p className="mt-2 text-sm text-[#89839A]">
            Start your journey towards smarter money management.
          </p>
        </div>

        <form onSubmit={handleSignup} className="mt-7 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#292044]">
              Full Name
            </label>
            <input
              type="text"
              placeholder="Enter your name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full rounded-xl border border-[#E5DDF5] bg-white px-4 py-3 text-[#292044] placeholder:text-[#89839A] outline-none focus:border-[#8054D9] focus:ring-2 focus:ring-[#F0E9FF]"
            />
          </div>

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
              className="w-full rounded-xl border border-[#E5DDF5] bg-white px-4 py-3 text-[#292044] placeholder:text-[#89839A] outline-none focus:border-[#8054D9] focus:ring-2 focus:ring-[#F0E9FF]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#292044]">
              Password
            </label>
            <input
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
              className="w-full rounded-xl border border-[#E5DDF5] bg-white px-4 py-3 text-[#292044] placeholder:text-[#89839A] outline-none focus:border-[#8054D9] focus:ring-2 focus:ring-[#F0E9FF]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#292044]">
              Confirm Password
            </label>
            <input
              type="password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-[#E5DDF5] bg-white px-4 py-3 text-[#292044] placeholder:text-[#89839A] outline-none focus:border-[#8054D9] focus:ring-2 focus:ring-[#F0E9FF]"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {message && (
            <p className="rounded-xl bg-purple-50 p-3 text-sm text-[#6D3CC8]">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#6D3CC8] py-3.5 font-semibold text-white transition hover:bg-[#5529A8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Create Account →"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#777087]">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-[#6D3CC8] hover:underline">
            Login
          </Link>
        </p>

        <Link
          href="/"
          className="mt-5 block text-center text-sm text-[#89839A] hover:text-[#6D3CC8]"
        >
          ← Back to Home
        </Link>
      </div>
    </main>
  );
}
