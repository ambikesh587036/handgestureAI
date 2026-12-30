import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { StudioProvider, useStudio } from './context/StudioContext';
import { Sidebar } from './components/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { GuitarStudioPage } from './pages/GuitarStudioPage';
import { VirtualMousePage } from './pages/VirtualMousePage';
import { SettingsPage } from './pages/SettingsPage';
import { TutorialPage } from './pages/TutorialPage';

const StudioShell: React.FC = () => {
  const { page } = useStudio();

  const renderPage = () => {
    switch (page) {
      case 'dashboard':
        return <DashboardPage />;
      case 'guitar':
        return <GuitarStudioPage />;
      case 'mouse':
        return <VirtualMousePage />;
      case 'settings':
        return <SettingsPage />;
      case 'tutorial':
        return <TutorialPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="flex min-h-screen w-full text-slate-100">
      <Sidebar />
      <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <div className="mx-auto max-w-7xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

export default function App() {
  return (
    <StudioProvider>
      <StudioShell />
    </StudioProvider>
  );
}
