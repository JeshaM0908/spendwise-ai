
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();

    async function checkUser() {
      const { data } = await supabase.auth.getUser();
      setUserEmail(data.user?.email ?? null);
      setLoading(false);
    }

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    const supabase = createClient();

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Logout failed: " + error.message);
      return;
    }

    setUserEmail(null);
    setMenuOpen(false);
    router.push("/login");
    router.refresh();
  }

  const navLinks = [
    { name: "Home", href: "/#home" },
    { name: "Features", href: "/#features" },
    { name: "About", href: "/#about" },
    { name: "Contact", href: "/#contact" },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-[#EEE8F8] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

        <Link
          href="/"
          className="text-2xl font-extrabold tracking-tight text-[#6D3CC8]"
        >
          SpendWise<span className="text-[#292044]">.</span>
        </Link>

        <div className="hidden items-center gap-9 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className="text-sm font-semibold text-[#777087] transition hover:text-[#6D3CC8]"
            >
              {link.name}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-4 md:flex">
          {!loading && userEmail ? (
            <>
              <Link
                href="/dashboard"
                className="rounded-full bg-[#F0E9FF] px-5 py-3 text-sm font-semibold text-[#6D3CC8] hover:bg-[#E6D9FF]"
              >
                Dashboard →
              </Link>

              <button
                onClick={handleLogout}
                className="rounded-full bg-[#6D3CC8] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-[#5529A8]"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-semibold text-[#6D3CC8] hover:text-[#5529A8]"
              >
                Login
              </Link>

              <Link
                href="/signup"
                className="rounded-full bg-[#6D3CC8] px-7 py-3 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-[#5529A8]"
              >
                Get Started →
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="rounded-lg border border-[#EEE8F8] p-2 text-[#6D3CC8] md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? (
            <span className="text-xl">✕</span>
          ) : (
            <span className="text-xl">☰</span>
          )}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-[#EEE8F8] bg-white px-6 py-5 md:hidden">
          <div className="flex flex-col gap-5">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="font-medium text-[#292044] hover:text-[#6D3CC8]"
              >
                {link.name}
              </Link>
            ))}

            {!loading && userEmail ? (
              <>
                <p className="break-all text-sm text-[#89839A]">
                  {userEmail}
                </p>

                <Link
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-full bg-[#F0E9FF] px-6 py-3 text-center font-semibold text-[#6D3CC8]"
                >
                  Dashboard →
                </Link>

                <button
                  onClick={handleLogout}
                  className="rounded-full bg-[#6D3CC8] px-6 py-3 text-center font-semibold text-white hover:bg-[#5529A8]"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="font-semibold text-[#6D3CC8]"
                >
                  Login
                </Link>

                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-full bg-[#6D3CC8] px-6 py-3 text-center font-semibold text-white hover:bg-[#5529A8]"
                >
                  Get Started →
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
