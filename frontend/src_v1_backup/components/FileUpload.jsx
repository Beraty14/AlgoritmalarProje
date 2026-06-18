import { useState, useRef } from 'react';

export default function FileUpload({ onFileSelect }) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const inputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (selectedFile) => {
    setFile(selectedFile);
    onFileSelect(selectedFile);
  };

  const removeFile = () => {
    setFile(null);
    onFileSelect(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div 
      className={`file-upload-zone ${dragActive ? 'active' : ''}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      style={{
        border: `2px dashed ${dragActive ? '#00e5a0' : 'var(--border)'}`,
        borderRadius: 'var(--radius)',
        padding: '30px 20px',
        textAlign: 'center',
        background: dragActive ? 'rgba(0,229,160,0.05)' : 'var(--bg1)',
        transition: 'all 0.3s ease',
        cursor: 'pointer',
        position: 'relative'
      }}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".fasta,.fa,.fastq,.fq,.vcf"
        onChange={handleChange}
        style={{ display: 'none' }}
      />
      
      {!file ? (
        <>
          <div style={{ fontSize: 32, marginBottom: 12 }}>📂</div>
          <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)', marginBottom: 8 }}>
            FASTQ, FASTA veya VCF Dosyasını Sürükleyin
          </div>
          <div style={{ fontSize: 12, color: 'var(--text3)' }}>
            veya seçmek için tıklayın (Max 2GB)
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }} onClick={(e) => e.stopPropagation()}>
          <div style={{ fontSize: 24 }}>📄</div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#00e5a0' }}>{file.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text2)' }}>{(file.size / (1024 * 1024)).toFixed(2)} MB</div>
          </div>
          <button 
            onClick={removeFile}
            style={{ 
              background: 'none', border: 'none', color: '#ff4d6a', cursor: 'pointer',
              marginLeft: 16, padding: 8, fontSize: 16
            }}
          >
            ✖
          </button>
        </div>
      )}
    </div>
  );
}
