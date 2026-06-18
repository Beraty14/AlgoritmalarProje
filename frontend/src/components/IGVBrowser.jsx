import { useEffect, useRef, useState } from 'react';
import igv from 'igv';

export default function IGVBrowser({ vcfContent, reference = "hg38" }) {
  const igvContainer = useRef(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!igvContainer.current) return;
    
    let isCancelled = false;
    let browserInstance = null;
    igvContainer.current.innerHTML = '';
    setError(null);
    setLoading(true);

    const options = {
      genome: reference,
      locus: 'chr1:10000-20000',
      tracks: []
    };

    let url = null;
    if (vcfContent) {
      const blob = new Blob([vcfContent], { type: 'text/vcf' });
      url = URL.createObjectURL(blob);
      options.tracks.push({
        type: 'variant',
        format: 'vcf',
        url: url,
        name: 'Tespit Edilen Varyantlar',
        displayMode: 'EXPANDED',
        color: '#ff4d6a'
      });
    }

    igv.createBrowser(igvContainer.current, options)
      .then((browser) => {
        if (isCancelled) {
          igv.removeBrowser(browser);
        } else {
          browserInstance = browser;
          setLoading(false);
        }
      })
      .catch(err => {
        console.error("IGV.js yüklenirken hata:", err);
        if (!isCancelled) {
          setError("IGV genomik görüntüleyici yüklenirken hata oluştu. Referans genom (hg38) indirme başarısız olabilir.");
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
      if (browserInstance) {
        try {
          igv.removeBrowser(browserInstance);
        } catch (e) {
          if (igvContainer.current) igvContainer.current.innerHTML = '';
        }
      }
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [vcfContent, reference]);

  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <div className="panel-header">
        <div className="panel-dot" style={{ background: '#3b9eff' }} />
        <div className="panel-title">IGV (Integrative Genomics Viewer)</div>
        <div className="panel-subtitle">Kromozom Haritası ({reference})</div>
      </div>
      <div className="panel-body" style={{ padding: 0, overflow: 'hidden' }}>
        {loading && !error && (
          <div style={{ padding: 30, textAlign: 'center', color: 'var(--text2)', fontSize: 13 }}>
            <div className="spinner" style={{ margin: '0 auto 12px', width: 24, height: 24 }} />
            IGV Genomik Görüntüleyici yükleniyor...
          </div>
        )}
        {error && (
          <div style={{ padding: 24, textAlign: 'center' }}>
            <div style={{ color: '#ffb020', fontSize: 13, marginBottom: 8 }}>⚠ {error}</div>
            <div style={{ color: 'var(--text3)', fontSize: 11 }}>
              İnternet bağlantınızı kontrol edin veya VCF sekmesinden varyant verilerinizi görüntüleyebilirsiniz.
            </div>
          </div>
        )}
        <div ref={igvContainer} style={{ width: '100%', minHeight: error ? 0 : 500, backgroundColor: error ? 'transparent' : '#ffffff', display: error ? 'none' : 'block' }} />
      </div>
    </div>
  );
}
