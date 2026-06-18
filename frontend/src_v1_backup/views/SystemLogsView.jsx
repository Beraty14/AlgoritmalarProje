import { useState, useEffect } from 'react';
import { logger } from '../utils/logger';

export default function SystemLogsView() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    setLogs(logger.getLogs());
    const unsubscribe = logger.subscribe(newLogs => {
      setLogs(newLogs);
    });
    return unsubscribe;
  }, []);

  const clearLogs = () => {
    logger.clear();
  };

  const colors = {
    info: '#3b9eff',
    warn: '#ffb020',
    error: '#ff4d6a',
    success: '#00e5a0'
  };

  const icons = {
    info: 'ℹ',
    warn: '⚠',
    error: '✖',
    success: '✔'
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2>Sistem Logları & API Monitörü</h2>
        <button className="btn btn-sm" onClick={clearLogs} style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--text2)' }}>
          Temizle
        </button>
      </div>

      <div className="panel" style={{ height: '70vh', overflowY: 'auto', background: '#0a0a0c', border: '1px solid #333' }}>
        {logs.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Henüz kaydedilmiş sistem olayı yok.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {logs.map(log => (
              <div key={log.id} style={{ 
                padding: '8px 12px', 
                borderBottom: '1px solid rgba(255,255,255,0.05)',
                fontFamily: 'var(--mono)',
                fontSize: 12,
                display: 'flex',
                gap: 12
              }}>
                <span style={{ color: 'var(--text3)', minWidth: 80 }}>{new Date(log.timestamp).toLocaleTimeString()}</span>
                <span style={{ color: colors[log.type], minWidth: 20 }}>{icons[log.type]}</span>
                <span style={{ color: '#aaa', minWidth: 60 }}>[{log.source}]</span>
                <div style={{ flex: 1 }}>
                  <div style={{ color: 'var(--text)' }}>{log.message}</div>
                  {log.data && (
                    <pre style={{ 
                      marginTop: 4, 
                      padding: 8, 
                      background: 'rgba(0,0,0,0.5)', 
                      borderRadius: 4, 
                      color: '#00e5a0',
                      maxHeight: 150,
                      overflowY: 'auto'
                    }}>
                      {JSON.stringify(log.data, null, 2)}
                    </pre>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
