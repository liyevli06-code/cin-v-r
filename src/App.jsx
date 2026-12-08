import { useEffect, useState } from 'react';
import { ToolkitProvider, useToolkit } from './context/ToolkitContext.jsx';
import useSmoothScroll, { scrollToTop } from './hooks/useSmoothScroll.js';
import { ScrollTrigger } from './lib/gsap.js';
import NetworkLines from './components/reactbits/NetworkLines.jsx';
import Navbar from './components/Navbar/Navbar.jsx';
import Sidebar from './components/Sidebar/Sidebar.jsx';
import Dashboard from './components/Dashboard/Dashboard.jsx';
import MACIntelligence from './components/MACIntelligence/MACIntelligence.jsx';
import MACGenerator from './components/MACGenerator/MACGenerator.jsx';
import './App.css';

const SCREENS = {
  dashboard: Dashboard,
  intelligence: MACIntelligence,
  generator: MACGenerator,
};

function Shell() {
  const { module } = useToolkit();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const Screen = SCREENS[module] || Dashboard;

  // Lenis yalnız burada, bir dəfə qurulur
  useSmoothScroll();

  useEffect(() => {
    scrollToTop(true);
    setSidebarOpen(false);
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [module]);

  return (
    <div className="app">
      <NetworkLines />
      <Navbar sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen((v) => !v)} />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="app-main" id="main">
        <Screen key={module} />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ToolkitProvider>
      <Shell />
    </ToolkitProvider>
  );
}
