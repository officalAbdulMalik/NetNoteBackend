import { Header } from "@/components/header";
import { Hero } from "@/components/sections/hero";
import { StatBar } from "@/components/sections/stat-bar";
import { Features } from "@/components/sections/features";
import { Insights } from "@/components/sections/insights";
import { Steps } from "@/components/sections/steps";
import { Faq } from "@/components/sections/faq";
import { Cta } from "@/components/sections/cta";
import { Footer } from "@/components/sections/footer";

export default function Home() {
  return (
    <div id="top">
      <Header />
      <main>
        <Hero />
        <StatBar />
        <Features />
        <Insights />
        <Steps />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
