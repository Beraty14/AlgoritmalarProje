class SystemLogger {
  constructor() {
    this.logs = [];
    this.listeners = [];
  }

  addLog(type, source, message, data = null) {
    const logEntry = {
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      type, // 'info', 'warn', 'error', 'success'
      source, // 'UI', 'API', 'System'
      message,
      data
    };
    
    this.logs.unshift(logEntry);
    if (this.logs.length > 500) this.logs.pop(); // Sadece son 500 logu tut
    
    this.listeners.forEach(listener => listener([...this.logs]));
    
    // Geliştirici için konsola da yazdır
    const colors = { info: '#3b9eff', warn: '#ffb020', error: '#ff4d6a', success: '#00e5a0' };
    console.log(`%c[${source}] ${message}`, `color: ${colors[type] || 'white'}`);
    if(data) console.dir(data);
  }

  info(source, message, data) { this.addLog('info', source, message, data); }
  warn(source, message, data) { this.addLog('warn', source, message, data); }
  error(source, message, data) { this.addLog('error', source, message, data); }
  success(source, message, data) { this.addLog('success', source, message, data); }

  getLogs() {
    return [...this.logs];
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  clear() {
    this.logs = [];
    this.listeners.forEach(listener => listener([]));
  }
}

export const logger = new SystemLogger();
