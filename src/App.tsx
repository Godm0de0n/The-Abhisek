import { useCallback, useEffect, useState } from 'react';
import { ContactFooterSection } from './components/ContactFooterSection';
import { ExperienceSection } from './components/ExperienceSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { HobbiesSection } from './components/HobbiesSection';
import { MarqueeDivider } from './components/MarqueeDivider';
import { PortfolioAssistantDrawer } from './components/PortfolioAssistantDrawer';
import { ScrollStageCanvas } from './components/ScrollStageCanvas';
import { SelectedWorkSection } from './components/SelectedWorkSection';
import { SkillsCredentialsSection } from './components/SkillsCredentialsSection';
import type { ThemeMode } from './utils/portfolioLogic';
import type { ChapterId } from './utils/scrollChoreography';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    try {
      const stored = window.localStorage.getItem('portfolio-theme');
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      // Ignore storage failures
    }
    return 'dark';
  });

  const [scrollProgress, setScrollProgress] = useState(0);
  const [explodedMap, setExplodedMap] = useState<Partial<Record<ChapterId, boolean>>>({});
  const [assistantOpen, setAssistantOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('portfolio-theme', theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleModelExplode = useCallback((id: ChapterId) => {
    setExplodedMap((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  return (
    <div className="relative min-h-screen bg-[#e6e3dc] text-zinc-950 transition-colors duration-200 dark:bg-[#090a0d] dark:text-zinc-100">
      {/* Persistent Full-Viewport Interactive 3D Stage (click any model to explode) */}
      <ScrollStageCanvas
        theme={theme}
        explodedMap={explodedMap}
        onToggleModelExplode={handleToggleModelExplode}
        onProgressChange={setScrollProgress}
      />

      <Header
        scrollProgress={scrollProgress}
        onOpenAssistant={() => setAssistantOpen(true)}
      />

      <main className="relative z-10">
        <HeroSection
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isCoreExploded={Boolean(explodedMap.core)}
          onToggleCoreExplode={() => handleToggleModelExplode('core')}
        />
        <MarqueeDivider />
        <SelectedWorkSection
          explodedMap={explodedMap}
          onToggleModelExplode={handleToggleModelExplode}
        />
        <ExperienceSection
          isModelExploded={Boolean(explodedMap.experience)}
          onToggleModelExplode={() => handleToggleModelExplode('experience')}
        />
        <SkillsCredentialsSection
          isModelExploded={Boolean(explodedMap.skills)}
          onToggleModelExplode={() => handleToggleModelExplode('skills')}
        />
        <HobbiesSection />
      </main>

      <ContactFooterSection
        isModelExploded={Boolean(explodedMap.contact)}
        onToggleModelExplode={() => handleToggleModelExplode('contact')}
      />

      <PortfolioAssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />
    </div>
  );
}
