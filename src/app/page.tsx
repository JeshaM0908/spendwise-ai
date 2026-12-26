
import Navbar from "@/components/navbar";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import AboutSection from "@/components/AboutSection";
export default function Home() {
  return (
    <main className="min-h-screen bg-[#FAF9FF] text-[#292044]">

      <Navbar />

      <HeroSection />

      <FeaturesSection />
      
      <AboutSection />

      {/* Footer */}
      <footer
        id="contact"
        className="border-t border-[#EEE8F8] bg-white px-6 py-9"
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">

          <h2 className="text-xl font-extrabold text-[#6D3CC8]">
            SpendWise.
          </h2>

          <p className="text-sm text-[#89839A]">
            © 2026 SpendWise AI. Manage smarter. Live better.
          </p>

        </div>
      </footer>

    </main>
  );
}
