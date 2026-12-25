import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Education } from "@/components/sections/Education";
import { Experience } from "@/components/sections/Experience";
import { Hero } from "@/components/sections/Hero";
import { Pipeline } from "@/components/sections/Pipeline";
import { Projects } from "@/components/sections/Projects";
import { Skills } from "@/components/sections/Skills";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { CursorSpotlight } from "@/components/shared/CursorSpotlight";
import { Footer } from "@/components/shared/Footer";
import { InfrastructureBackdrop } from "@/components/shared/InfrastructureBackdrop";
import { Navbar } from "@/components/shared/Navbar";
import { PaperTextureBackdrop } from "@/components/shared/PaperTextureBackdrop";
import { ScrollReveal } from "@/components/shared/ScrollReveal";
import { ScrollProgress } from "@/components/shared/ScrollProgress";

export default function Home() {
  return (
    <main className="relative isolate">
      <PaperTextureBackdrop />
      <InfrastructureBackdrop />
      <ScrollProgress />
      <CursorSpotlight />
      <Navbar />
      <div className="relative z-10">
        <Hero />
        <ScrollReveal><Projects /></ScrollReveal>
        <ScrollReveal><About /></ScrollReveal>
        <ScrollReveal><Experience /></ScrollReveal>
        <Pipeline />
        <ScrollReveal><Skills /></ScrollReveal>
        <ScrollReveal><Education /></ScrollReveal>
        <ScrollReveal><Contact /></ScrollReveal>
      </div>
      <Footer />
      <CommandPalette />
    </main>
  );
}
