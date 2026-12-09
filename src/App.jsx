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
import MACValidator from './components/MACValidator/MACValidator.jsx';
import MACAnalyzer from './components/MACAnalyzer/MACAnalyzer.jsx';
import OUILookup from './components/OUILookup/OUILookup.jsx';
import MACConverter from './components/MACConverter/MACConverter.jsx';
import MACComparison from './components/MACComparison/MACComparison.jsx';
import BatchAnalyzer from './components/BatchAnalyzer/BatchAnalyzer.jsx';
import MACStructure from './components/MACStructure/MACStructure.jsx';
import MACvsIP from './components/MACvsIP/MACvsIP.jsx';
import EthernetAnalyzer from './components/EthernetAnalyzer/EthernetAnalyzer.jsx';
import ARPAnalyzer from './components/ARPAnalyzer/ARPAnalyzer.jsx';
import MACAddressTable from './components/MACAddressTable/MACAddressTable.jsx';
import InterfaceInspector from './components/InterfaceInspector/InterfaceInspector.jsx';
import PacketVisualizer from './components/PacketVisualizer/PacketVisualizer.jsx';
import NetworkSimulator from './components/NetworkSimulator/NetworkSimulator.jsx';
import TopologyBuilder from './components/TopologyBuilder/TopologyBuilder.jsx';
import SpoofingSimulator from './components/SpoofingSimulator/SpoofingSimulator.jsx';
import EventTimeline from './components/EventTimeline/EventTimeline.jsx';
import SecurityScanner from './components/SecurityScanner/SecurityScanner.jsx';
import AIAssistant from './components/AIAssistant/AIAssistant.jsx';
import KnowledgeTest from './components/KnowledgeTest/KnowledgeTest.jsx';
import LearningMode from './components/LearningMode/LearningMode.jsx';
import './App.css';

const SCREENS = {
  dashboard: Dashboard,
  intelligence: MACIntelligence,
  generator: MACGenerator,
  validator: MACValidator,
  analyzer: MACAnalyzer,
  oui: OUILookup,
  converter: MACConverter,
  comparison: MACComparison,
  batch: BatchAnalyzer,
  structure: MACStructure,
  macvsip: MACvsIP,
  ethernet: EthernetAnalyzer,
  arp: ARPAnalyzer,
  mactable: MACAddressTable,
  interfaces: InterfaceInspector,
  packet: PacketVisualizer,
  simulator: NetworkSimulator,
  topology: TopologyBuilder,
  spoofing: SpoofingSimulator,
  timeline: EventTimeline,
  scanner: SecurityScanner,
  assistant: AIAssistant,
  test: KnowledgeTest,
  learning: LearningMode,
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
