import { Changelog } from "@/components/sections/Changelog";
import { Contact } from "@/components/sections/Contact";
import { Hero } from "@/components/sections/Hero";
import { Projects } from "@/components/sections/Projects";
import { Readme } from "@/components/sections/Readme";
import { Stack } from "@/components/sections/Stack";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { Footer } from "@/components/shared/Footer";
import { Navbar } from "@/components/shared/Navbar";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main">
        <Hero />
        <Readme />
        <Changelog />
        <Projects />
        <Stack />
        <Contact />
      </main>
      <Footer />
      <CommandPalette />
    </>
  );
}
