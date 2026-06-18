import { useState } from 'react';
import './index.css';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import SequenceInput from './views/SequenceInput';
import AlignmentView from './views/AlignmentView';
import PipelineView from './views/PipelineView';
import BLASTView from './views/BLASTView';
import BWAView from './views/BWAView';
import ClinVarBrowser from './views/ClinVarBrowser';
import SettingsView from './views/SettingsView';
import SystemLogsView from './views/SystemLogsView';

const VIEWS = {
  input:    { label: 'Dizi Analizi', icon: '🧬', desc: 'Hizalama & Pipeline', group: 'Analiz' },
  blast:    { label: 'BLAST Arama', icon: '🔍', desc: 'Heuristik Dizi Arama', group: 'Analiz' },
  bwa:      { label: 'BWA-MEM', icon: '📊', desc: 'NGS Short Read Hizalama', group: 'Analiz' },
  clinvar:  { label: 'ClinVar', icon: '🏥', desc: 'Varyant Veritabanı', group: 'Veritabanı' },
  logs:     { label: 'Sistem Logları', icon: '📝', desc: 'Sistem Olayları', group: 'Sistem' },
  settings: { label: 'Ayarlar & API', icon: '⚙️', desc: 'Sistem Yapılandırması', group: 'Sistem' }
};

export default function App() {
  const [view, setView] = useState(() => {
    return localStorage.getItem('genomlab_view') || 'input';
  });
  const [analysisResult, setAnalysisResult] = useState(() => {
    const saved = localStorage.getItem('genomlab_results');
    return saved ? JSON.parse(saved) : null;
  });

  const changeView = (newView) => {
    setView(newView);
    localStorage.setItem('genomlab_view', newView);
  };

  const onAnalysisComplete = (result) => {
    setAnalysisResult(result);
    localStorage.setItem('genomlab_results', JSON.stringify(result));
    changeView('results');
  };

  const renderView = () => {
    switch (view) {
      case 'input':   return <SequenceInput onComplete={onAnalysisComplete} />;
      case 'results': return <PipelineView data={analysisResult} onBack={() => changeView('input')} />;
      case 'blast':   return <BLASTView />;
      case 'bwa':     return <BWAView />;
      case 'clinvar': return <ClinVarBrowser />;
      case 'logs':    return <SystemLogsView />;
      case 'settings':return <SettingsView />;
      default:        return <SequenceInput onComplete={onAnalysisComplete} />;
    }
  };

  return (
    <div className="app">
      <Sidebar view={view} setView={changeView} views={VIEWS} hasResults={!!analysisResult} />
      <div className="main">
        <Topbar view={view} views={VIEWS} />
        <div className="workspace">
          <div key={view} className="fade-in">
            {renderView()}
          </div>
        </div>
      </div>
    </div>
  );
}
