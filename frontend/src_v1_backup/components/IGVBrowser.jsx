import { useEffect, useRef } from 'react';
import igv from 'igv';

export default function IGVBrowser({ vcfContent, reference = "hg38" }) {
  const igvContainer = useRef(null);

  useEffect(() => {
    if (!igvContainer.current) return;
    
    let isCancelled = false;
    let browserInstance = null;
    igvContainer.current.innerHTML = '';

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
          // Eğer bu etki çoktan iptal edildiyse (React Strict Mode Unmount), hemen sil
          igv.removeBrowser(browser);
        } else {
          browserInstance = browser;
        }
      })
      .catch(error => {
        console.error("IGV.js yüklenirken hata:", error);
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
        <div ref={igvContainer} style={{ width: '100%', height: '500px', backgroundColor: '#ffffff' }} />
      </div>
    </div>
  );
}
