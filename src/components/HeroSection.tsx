
import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2 md:py-24">

      {/* Left Content */}
      <div>
        <span className="inline-flex items-center rounded-full bg-[#F0E9FF] px-4 py-2 text-sm font-semibold text-[#6D3CC8]">
          ✨ Your money, your future
        </span>

        <h1 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight text-[#292044] sm:text-5xl lg:text-6xl">
          Take control of your money.
          <span className="mt-2 block text-[#8054D9]">
            Build your future.
          </span>
        </h1>

        <p className="mt-6 max-w-lg text-base leading-7 text-[#777087] sm:text-lg">
          Manage your expenses, track your savings, and make smarter
          financial decisions — all in one simple place.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            href="/signup"
            className="rounded-xl bg-[#6D3CC8] px-7 py-3.5 font-semibold text-white shadow-lg shadow-purple-200 transition hover:bg-[#5529A8]"
          >
            Get Started →
          </Link>

          <a
            href="#features"
            className="rounded-xl border border-[#E5DDF5] bg-white px-7 py-3.5 font-semibold text-[#6D3CC8] transition hover:bg-[#F0E9FF]"
          >
            Explore Features
          </a>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-6 text-sm text-[#777087]">
          <span>✓ Easy expense tracking</span>
          <span>✓ Smarter savings</span>
        </div>
      </div>

      {/* Right Dashboard Preview */}
      <div className="relative">
        <div className="absolute -left-6 -top-6 h-32 w-32 rounded-full bg-[#E9DDFF] blur-2xl" />
        <div className="absolute -bottom-8 -right-5 h-36 w-36 rounded-full bg-[#FCE2EB] blur-2xl" />

        <div className="relative rounded-3xl border border-[#EEE8F7] bg-white p-6 shadow-2xl shadow-purple-100">

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#89839A]">
                Total Balance
              </p>
              <h2 className="mt-2 text-3xl font-bold text-[#292044]">
                ₹48,500
              </h2>
            </div>

            <div className="rounded-xl bg-[#F0E9FF] p-3 text-2xl">
              ₹
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#F7F4FF] p-4">
              <div className="flex items-center gap-2 text-sm text-[#777087]">
                <span className="text-green-600">↗</span>
                Income
              </div>
              <p className="mt-2 text-xl font-bold text-[#292044]">
                ₹60,000
              </p>
            </div>

            <div className="rounded-2xl bg-[#FFF3F5] p-4">
              <div className="flex items-center gap-2 text-sm text-[#777087]">
                <span className="text-[#DC6480]">↘</span>
                Expenses
              </div>
              <p className="mt-2 text-xl font-bold text-[#292044]">
                ₹11,500
              </p>
            </div>
          </div>

          <div className="mt-7 rounded-2xl border border-[#EEE8F7] p-5">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-[#292044]">
                Savings Goal
              </p>
              <span className="text-sm font-semibold text-[#6D3CC8]">
                70%
              </span>
            </div>

            <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#EEE8F7]">
              <div className="h-full w-[70%] rounded-full bg-[#8054D9]" />
            </div>

            <div className="mt-3 flex justify-between text-sm text-[#89839A]">
              <span>₹7,000 saved</span>
              <span>Goal: ₹10,000</span>
            </div>
          </div>

          <div className="mt-6">
            <p className="font-semibold text-[#292044]">
              Recent Activity
            </p>

            <div className="mt-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#F0E9FF] p-3">
                  🛍️
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#292044]">
                    Shopping
                  </p>
                  <p className="text-xs text-[#89839A]">
                    Today
                  </p>
                </div>
              </div>
              <p className="font-semibold text-[#DC6480]">
                -₹1,200
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#F0E9FF] p-3">
                  🍔
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#292044]">
                    Food
                  </p>
                  <p className="text-xs text-[#89839A]">
                    Yesterday
                  </p>
                </div>
              </div>
              <p className="font-semibold text-[#DC6480]">
                -₹450
              </p>
            </div>
          </div>

        </div>
      </div>

    </section>
  );
}
