
export default function AboutSection() {
  return (
    <section id="about" className="px-6 py-24">
      <div className="mx-auto max-w-4xl rounded-3xl bg-[#F0E9FF] px-8 py-14 text-center md:px-16">

        <span className="text-4xl">💜</span>

        <h2 className="mt-5 text-3xl font-extrabold text-[#292044]">
          Your financial journey, made simpler.
        </h2>

        <p className="mx-auto mt-5 max-w-2xl leading-8 text-[#777087]">
          SpendWise helps you build better financial habits
          through simple expense tracking, meaningful insights
          and smarter saving plans.
        </p>

        <a
          href="#get-started"
          className="mt-8 inline-block rounded-full bg-[#6D3CC8] px-8 py-4 font-semibold text-white transition hover:bg-[#5529A8]"
        >
          Start Your Journey →
        </a>

      </div>
    </section>
  );
}
