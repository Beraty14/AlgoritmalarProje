"""
Genome Sequencing & Disease Prediction — FastAPI Backend
=========================================================
Tüm algoritmaları (NW, SW, BLAST, BWA-MEM) ve hastalık
tahmin pipeline'ını sunan REST API.
"""
from fastapi import FastAPI, HTTPException, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
import time
import asyncio

from algorithms import needleman_wunsch, smith_waterman, blast_search, bwa_mem, variant_calling
from task_manager import create_job, update_job, complete_job, fail_job, get_job_status, simulate_progress

# ──────────────────────────────────────────────
# FastAPI App
# ──────────────────────────────────────────────
app = FastAPI(
    title="Genom Dizileme & Hastalık Tahmin API",
    description="Biyoinformatik algoritmalar ve hastalık tahmini pipeline'ı",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ──────────────────────────────────────────────
# Health Check — Canlı API Bağlantı Testi
# ──────────────────────────────────────────────
@app.get("/api/health")
async def health_check():
    """Backend ve dış API'lerin sağlık durumunu kontrol eder."""
    import requests
    from config import settings
    
    results = {
        "backend": {"status": "online", "version": "1.0.0", "python": "3.11"},
        "ncbi_clinvar": {"status": "unknown", "url": settings.CLINVAR_EUTILS_URL},
        "ncbi_pubmed": {"status": "unknown", "url": "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"},
        "ensembl": {"status": "unknown", "url": settings.ENSEMBL_REST_URL},
    }
    
    # 1. NCBI ClinVar
    try:
        r = requests.get(settings.CLINVAR_EUTILS_URL, params={"db": "clinvar", "term": "rs334", "retmode": "json"}, timeout=5)
        if r.status_code == 200:
            data = r.json()
            count = data.get("esearchresult", {}).get("count", "0")
            results["ncbi_clinvar"] = {"status": "online", "response_ms": r.elapsed.microseconds // 1000, "records": count}
        else:
            results["ncbi_clinvar"] = {"status": "error", "code": r.status_code}
    except Exception as e:
        results["ncbi_clinvar"] = {"status": "offline", "error": str(e)[:80]}
    
    # 2. NCBI PubMed
    try:
        r = requests.get("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi", params={"db": "pubmed", "term": "sickle cell", "retmode": "json", "retmax": 1}, timeout=5)
        if r.status_code == 200:
            data = r.json()
            count = data.get("esearchresult", {}).get("count", "0")
            results["ncbi_pubmed"] = {"status": "online", "response_ms": r.elapsed.microseconds // 1000, "articles": count}
        else:
            results["ncbi_pubmed"] = {"status": "error", "code": r.status_code}
    except Exception as e:
        results["ncbi_pubmed"] = {"status": "offline", "error": str(e)[:80]}
    
    # 3. Ensembl REST
    try:
        r = requests.get(f"{settings.ENSEMBL_REST_URL}/info/ping?content-type=application/json", timeout=10)
        if r.status_code == 200:
            results["ensembl"] = {"status": "online", "response_ms": r.elapsed.microseconds // 1000}
        else:
            results["ensembl"] = {"status": "error", "code": r.status_code}
    except requests.exceptions.Timeout:
        results["ensembl"] = {"status": "error", "error": "Zaman aşımı (Sunucu yavaş)"}
    except Exception as e:
        results["ensembl"] = {"status": "offline", "error": "Bağlantı kurulamadı"}
    
    return results


# ──────────────────────────────────────────────
# Request/Response Models
# ──────────────────────────────────────────────
class AlignmentRequest(BaseModel):
    seq1: str = Field(..., min_length=1, max_length=10000, description="Sorgu dizisi (Hasta DNA)")
    seq2: str = Field(..., min_length=1, max_length=10000, description="Referans dizisi")
    match: int = Field(default=2, description="Match skoru")
    mismatch: int = Field(default=-1, description="Mismatch penaltisi")
    gap: int = Field(default=-2, description="Gap penaltisi")
    real_mode: bool = Field(default=False, description="Biopython C-bindings kullanılarak gerçek hizalama modunu aktif eder")

class BLASTRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500, description="Sorgu dizisi")
    database: List[str] = Field(..., description="Hedef dizi veritabanı")
    word_size: int = Field(default=3, ge=2, le=11, description="Seed boyutu")
    match: int = Field(default=2)
    mismatch: int = Field(default=-1)
    threshold: int = Field(default=5)

class BWARequest(BaseModel):
    reference: str = Field(..., min_length=10, max_length=1000, description="Referans genom")
    query: Optional[str] = Field(None, description="Belirli bir sorgu dizisi (opsiyonel)")
    num_reads: int = Field(default=5, ge=1, le=20, description="Simüle okuma sayısı")
    read_length: int = Field(default=20, ge=10, le=50, description="Okuma uzunluğu")
    seed_len: int = Field(default=6, ge=3, le=15, description="Seed uzunluğu")

class FullPipelineRequest(BaseModel):
    seq1: str = Field(..., min_length=1, max_length=10000, description="Hasta DNA dizisi")
    seq2: str = Field(..., min_length=1, max_length=10000, description="Referans dizisi")
    algorithm: str = Field(default="smith_waterman", description="Kullanılacak hizalama algoritması")
    match: int = Field(default=2)
    mismatch: int = Field(default=-1)
    gap: int = Field(default=-2)
    real_mode: bool = Field(default=False, description="Eğer true ise, gerçek NCBI E-Utilities API ve Biopython C-bindings kullanılır")


# ──────────────────────────────────────────────
# Helper Functions for File Uploads
# ──────────────────────────────────────────────
async def _process_uploaded_file(file: UploadFile) -> str:
    """Devasa FASTQ/FASTA dosyalarını okur."""
    content = await file.read()
    text = content.decode("utf-8")
    # Çok basit bir FASTA/FASTQ temizleme (sadece diziyi al)
    lines = [line.strip() for line in text.split('\n') if line.strip() and not line.startswith('>')]
    return "".join(lines).upper().replace('N', '')


# ──────────────────────────────────────────────
# Background Tasks Core
# ──────────────────────────────────────────────
async def _run_pipeline_background(job_id: str, seq1: str, seq2: str, algorithm: str, match: int, mismatch: int, gap: int, real_mode: bool, reference_name: str = "Bilinmeyen Referans"):
    start = time.time()
    try:
        # İlerleme animasyonunu asenkron olarak tetikle (büyük veri simülasyonu)
        # Gerçek dünyada bu aşamalar ilgili metodların içinden event'lerle (Celery progress) yönetilir.
        await simulate_progress(job_id, duration=2 if not real_mode else 4)

        # 1. Hizalama
        if real_mode:
            from algorithms import biopython_align
            mode = "global" if algorithm == "needleman_wunsch" else "local"
            alignment = biopython_align.align_real(seq1, seq2, match, mismatch, gap, mode=mode)
            
            # Eğer diziler kısaysa (sunum amaçlı), arka planda matrisi de hesaplayıp ekleyelim
            if len(seq1) <= 200 and len(seq2) <= 200:
                if algorithm == "needleman_wunsch":
                    naive_aln = needleman_wunsch.align(seq1, seq2, match, mismatch, gap)
                else:
                    naive_aln = smith_waterman.align(seq1, seq2, match, mismatch, gap)
                alignment["matrix"] = naive_aln.get("matrix", [])
        else:
            seq1 = seq1[:10000]
            seq2 = seq2[:10000]
            if algorithm == "needleman_wunsch":
                alignment = needleman_wunsch.align(seq1, seq2, match, mismatch, gap)
            else:
                alignment = smith_waterman.align(seq1, seq2, match, mismatch, gap)

        # 2. Varyant analizi pipeline'ı
        pipeline_result = variant_calling.run_full_pipeline(
            alignment["aligned_seq1"],
            alignment["aligned_seq2"],
            alignment["mutations"],
            real_mode
        )

        result = {
            "alignment": alignment,
            "variant_analysis": pipeline_result,
            "execution_time_ms": round((time.time() - start) * 1000, 2),
            "metadata": {
                "algorithm": "Needleman-Wunsch" if algorithm == "needleman_wunsch" else "Smith-Waterman",
                "reference_name": reference_name,
                "real_mode": real_mode
            }
        }
        complete_job(job_id, result)
    except Exception as e:
        fail_job(job_id, str(e))


# ──────────────────────────────────────────────
# API Endpoints
# ──────────────────────────────────────────────

@app.get("/")
def root():
    return {
        "name": "Genome Sequencing & Disease Prediction API",
        "version": "1.0.0",
        "endpoints": [
            "/api/align/needleman-wunsch",
            "/api/align/smith-waterman",
            "/api/search/blast",
            "/api/align/bwa-mem",
            "/api/pipeline/full",
            "/api/pipeline/upload",
            "/api/align/upload",
            "/api/clinvar/database",
            "/api/samples/sequences",
            "/api/jobs/{job_id}"
        ]
    }

@app.get("/api/jobs/{job_id}")
def get_job(job_id: str):
    """Asenkron işin durumunu döner (Polling)."""
    status = get_job_status(job_id)
    if status.get("status") == "not_found":
        raise HTTPException(status_code=404, detail="Job not found")
    return status

@app.get("/api/pubmed/search")
def pubmed_search(query: str):
    """Verilen rsID veya gen ismi için PubMed makalelerini getirir."""
    from external_api import search_pubmed
    articles = search_pubmed(query)
    return {"query": query, "articles": articles}


@app.post("/api/align/upload")
async def align_upload(
    background_tasks: BackgroundTasks,
    query_file: UploadFile = File(...),
    ref_file: UploadFile = File(...),
    algorithm: str = Form("smith_waterman"),
    match: int = Form(2),
    mismatch: int = Form(-1),
    gap: int = Form(-2),
    real_mode: bool = Form(False)
):
    """Büyük FASTQ/FASTA dosyaları ile sadece hizalama (Asenkron)."""
    seq1 = await _process_uploaded_file(query_file)
    seq2 = await _process_uploaded_file(ref_file)
    
    # Çok büyük veri geldiyse ve real_mode ise Biopython'a at
    start = time.time()
    if real_mode:
        from algorithms import biopython_align
        mode = "global" if algorithm == "needleman_wunsch" else "local"
        result = biopython_align.align_real(seq1, seq2, match, mismatch, gap, mode=mode)
    else:
        # Mock modda python listesi çökeceği için diziyi kırpıyoruz (maksimum 10,000)
        seq1 = seq1[:10000]
        seq2 = seq2[:10000]
        if algorithm == "needleman_wunsch":
            result = needleman_wunsch.align(seq1, seq2, match, mismatch, gap)
        else:
            result = smith_waterman.align(seq1, seq2, match, mismatch, gap)
            
    result["execution_time_ms"] = round((time.time() - start) * 1000, 2)
    return result


@app.post("/api/pipeline/upload")
async def run_pipeline_upload(
    background_tasks: BackgroundTasks,
    query_file: UploadFile = File(...),
    ref_file: UploadFile = File(...),
    algorithm: str = Form("smith_waterman"),
    match: int = Form(2),
    mismatch: int = Form(-1),
    gap: int = Form(-2),
    real_mode: bool = Form(False)
):
    """Büyük dosyalar ile tam pipeline (Asenkron Background Task)."""
    seq1 = await _process_uploaded_file(query_file)
    seq2 = await _process_uploaded_file(ref_file)
    
    job_id = create_job()
    background_tasks.add_task(
        _run_pipeline_background, 
        job_id, seq1, seq2, algorithm, match, mismatch, gap, real_mode, "Harici Yükleme (Custom)"
    )
    return {"job_id": job_id, "status": "pending", "message": "İşlem kuyruğa eklendi."}

@app.post("/api/pipeline/full")
def run_full_pipeline(req: FullPipelineRequest, background_tasks: BackgroundTasks):
    """Tam pipeline (Asenkron Background Task)."""
    job_id = create_job()
    background_tasks.add_task(
        _run_pipeline_background, 
        job_id, req.seq1, req.seq2, req.algorithm, req.match, req.mismatch, req.gap, req.real_mode, "Manuel Giriş"
    )
    return {"job_id": job_id, "status": "pending", "message": "İşlem kuyruğa eklendi."}


# ──────────────────────────────────────────────
# Yerleşik Referans Gen Kütüphanesi (Auto-Detect)
# ──────────────────────────────────────────────
import os
REFERENCE_GENES = {}

def _load_builtin_references():
    """test_data klasöründeki tüm *_reference_*.fasta dosyalarını yükler."""
    global REFERENCE_GENES
    ref_dir = os.path.join(os.path.dirname(__file__), '..', 'test_data')
    if not os.path.exists(ref_dir):
        return
    for fname in os.listdir(ref_dir):
        if 'reference' in fname.lower() and fname.endswith('.fasta'):
            fpath = os.path.join(ref_dir, fname)
            with open(fpath, 'r') as f:
                lines = f.readlines()
                header = lines[0].strip() if lines else fname
                seq = ''.join(l.strip() for l in lines[1:] if l.strip() and not l.startswith('>'))
                # Gen adını dosya adından çıkar (örn: HBB_reference_600bp.fasta → HBB)
                gene_name = fname.split('_')[0].upper()
                REFERENCE_GENES[gene_name] = {
                    "name": gene_name,
                    "header": header,
                    "sequence": seq.upper(),
                    "length": len(seq),
                    "file": fname
                }

_load_builtin_references()

@app.get("/api/references/builtin")
def get_builtin_references():
    """Sistemde yerleşik olarak bulunan referans genleri listeler."""
    return {
        "count": len(REFERENCE_GENES),
        "genes": {k: {"name": v["name"], "length": v["length"], "file": v["file"]} for k, v in REFERENCE_GENES.items()}
    }

@app.post("/api/pipeline/auto")
async def auto_detect_pipeline(
    background_tasks: BackgroundTasks,
    patient_file: UploadFile = File(...),
    algorithm: str = Form("smith_waterman"),
    match: int = Form(2),
    mismatch: int = Form(-1),
    gap: int = Form(-2),
):
    """Tek dosya ile otomatik analiz. Hasta DNA'sını yerleşik referans genleriyle 
    karşılaştırarak en iyi eşleşmeyi bulur ve tam pipeline çalıştırır."""
    patient_seq = await _process_uploaded_file(patient_file)
    
    if not REFERENCE_GENES:
        raise HTTPException(status_code=500, detail="Yerleşik referans gen bulunamadı. test_data klasörünü kontrol edin.")
    
    # Hangi referans genle en çok eşleştiğini bul (basit k-mer benzerlik skoru)
    best_gene = None
    best_score = -1
    KMER = 11  # 11-mer seed (BWA-MEM standardı)
    
    patient_kmers = set()
    for i in range(len(patient_seq) - KMER + 1):
        patient_kmers.add(patient_seq[i:i+KMER])
    
    for gene_name, ref_data in REFERENCE_GENES.items():
        ref_seq = ref_data["sequence"]
        ref_kmers = set()
        for i in range(len(ref_seq) - KMER + 1):
            ref_kmers.add(ref_seq[i:i+KMER])
        
        # Jaccard benzerlik indeksi
        intersection = len(patient_kmers & ref_kmers)
        union = len(patient_kmers | ref_kmers)
        score = intersection / union if union > 0 else 0
        
        if score > best_score:
            best_score = score
            best_gene = gene_name
    
    if best_score < 0.1:
        raise HTTPException(status_code=404, detail=f"Yüklenen dizi yerleşik referanslarla eşleşmiyor (en yüksek skor: {best_score:.2%}). Lütfen referans dosyasını da yükleyin.")
    
    ref_seq = REFERENCE_GENES[best_gene]["sequence"]
    
    job_id = create_job()
    background_tasks.add_task(
        _run_pipeline_background,
        job_id, patient_seq, ref_seq, algorithm, match, mismatch, gap, True, best_gene
    )
    
    return {
        "job_id": job_id,
        "status": "pending",
        "auto_detected_gene": best_gene,
        "similarity_score": round(best_score * 100, 1),
        "reference_length": len(ref_seq),
        "patient_length": len(patient_seq),
        "message": f"🧬 Otomatik tespit: {best_gene} geni ({best_score:.1%} benzerlik). Pipeline başlatıldı."
    }


@app.post("/api/align/needleman-wunsch")
def run_needleman_wunsch(req: AlignmentRequest):
    """Needleman-Wunsch Global Alignment çalıştırır."""
    start = time.time()
    try:
        result = needleman_wunsch.align(
            req.seq1.upper(), req.seq2.upper(),
            req.match, req.mismatch, req.gap
        )
        result["execution_time_ms"] = round((time.time() - start) * 1000, 2)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/align/smith-waterman")
def run_smith_waterman(req: AlignmentRequest):
    """Smith-Waterman Local Alignment çalıştırır."""
    start = time.time()
    try:
        result = smith_waterman.align(
            req.seq1.upper(), req.seq2.upper(),
            req.match, req.mismatch, req.gap
        )
        result["execution_time_ms"] = round((time.time() - start) * 1000, 2)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/search/blast")
def run_blast(req: BLASTRequest):
    """BLAST benzeri heuristik arama çalıştırır."""
    start = time.time()
    try:
        result = blast_search.search(
            req.query.upper(),
            [s.upper() for s in req.database],
            req.word_size, req.match, req.mismatch, req.threshold
        )
        result["execution_time_ms"] = round((time.time() - start) * 1000, 2)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/align/bwa-mem")
def run_bwa_mem(req: BWARequest):
    """BWA-MEM simülasyonu çalıştırır."""
    start = time.time()
    try:
        result = bwa_mem.run_pipeline(
            req.reference.upper(),
            req.query.upper() if req.query else None,
            req.num_reads, req.read_length, req.seed_len
        )
        result["execution_time_ms"] = round((time.time() - start) * 1000, 2)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/clinvar/database")
def get_clinvar():
    """ClinVar veritabanını döner."""
    return {
        "database": variant_calling.get_clinvar_database(),
        "total_records": len(variant_calling.CLINVAR_DB)
    }


@app.get("/api/samples/sequences")
def get_samples():
    """Örnek DNA dizileri ve senaryoları döner."""
    return variant_calling.get_sample_sequences()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
