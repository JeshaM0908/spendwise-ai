
export default function FeaturesSection() {
  return (
    <section id="features" className="bg-white px-6 py-24">
      <div className="mx-auto max-w-7xl">

        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold uppercase tracking-widest text-[#8054D9]">
            What we offer
          </span>

          <h2 className="mt-4 text-4xl font-extrabold text-[#292044]">
            Everything your money needs.
          </h2>

          <p className="mt-4 leading-7 text-[#89839A]">
            One simple platform to understand, organize and
            improve your financial life.
          </p>
        </div>

        <div className="mt-14 grid gap-7 md:grid-cols-3">

          <div className="rounded-3xl border border-[#EEE8F8] bg-[#FAF9FF] p-8 transition hover:-translate-y-2 hover:shadow-xl hover:shadow-purple-100">
            <span className="text-4xl">💳</span>
            <h3 className="mt-6 text-xl font-bold text-[#292044]">
              Expense Tracking
            </h3>
            <p className="mt-3 leading-7 text-[#89839A]">
              Record your daily expenses and understand exactly
              where your money goes.
            </p>
          </div>

          <div className="rounded-3xl border border-[#EEE8F8] bg-[#FAF9FF] p-8 transition hover:-translate-y-2 hover:shadow-xl hover:shadow-purple-100">
            <span className="text-4xl">📊</span>
            <h3 className="mt-6 text-xl font-bold text-[#292044]">
              Smart Budgeting
            </h3>
            <p className="mt-3 leading-7 text-[#89839A]">
              Set monthly budgets, monitor spending and avoid
              unnecessary expenses.
            </p>
          </div>

          <div className="rounded-3xl border border-[#EEE8F8] bg-[#FAF9FF] p-8 transition hover:-translate-y-2 hover:shadow-xl hover:shadow-purple-100">
            <span className="text-4xl">🎯</span>
            <h3 className="mt-6 text-xl font-bold text-[#292044]">
              Savings Goals
            </h3>
            <p className="mt-3 leading-7 text-[#89839A]">
              Create savings targets and track your progress
              towards your financial goals.
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}
