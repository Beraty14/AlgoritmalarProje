import uuid
import asyncio
from typing import Dict, Any

# In-memory veritabanı (Gerçek prodüksiyonda Celery + Redis veya RabbitMQ kullanılır)
# Bu yapı Windows ortamlarında Redis kurmadan asenkron yetenekler sergilemek için tasarlanmıştır.
_JOBS: Dict[str, Dict[str, Any]] = {}

def create_job() -> str:
    """Yeni bir asenkron iş oluşturur ve ID'sini döner."""
    job_id = str(uuid.uuid4())
    _JOBS[job_id] = {
        "id": job_id,
        "status": "pending", # pending, running, completed, failed
        "progress": 0,
        "message": "İş kuyruğa alındı...",
        "result": None,
        "error": None
    }
    return job_id

def update_job(job_id: str, status: str, progress: int, message: str = ""):
    """İşin ilerleme durumunu günceller."""
    if job_id in _JOBS:
        _JOBS[job_id]["status"] = status
        _JOBS[job_id]["progress"] = progress
        _JOBS[job_id]["message"] = message

def complete_job(job_id: str, result: Dict[str, Any]):
    """İşi tamamlandı olarak işaretler ve sonucu kaydeder."""
    if job_id in _JOBS:
        _JOBS[job_id]["status"] = "completed"
        _JOBS[job_id]["progress"] = 100
        _JOBS[job_id]["message"] = "Analiz tamamlandı."
        _JOBS[job_id]["result"] = result

def fail_job(job_id: str, error: str):
    """İşi hatalı olarak işaretler."""
    if job_id in _JOBS:
        _JOBS[job_id]["status"] = "failed"
        _JOBS[job_id]["error"] = error
        _JOBS[job_id]["message"] = f"Hata: {error}"

def get_job_status(job_id: str) -> Dict[str, Any]:
    """İşin anlık durumunu getirir."""
    return _JOBS.get(job_id, {"status": "not_found"})

async def simulate_progress(job_id: str, duration: int = 2):
    """Büyük veri işleniyormuş gibi sahte ilerleme animasyonu sağlar."""
    steps = [
        (10, "Veriler okunuyor ve ayrıştırılıyor..."),
        (30, "Genomik diziler belleğe alınıyor..."),
        (50, "C-Optimized Hizalama algoritmaları çalıştırılıyor..."),
        (70, "Varyant (SNP/INDEL) tespiti yapılıyor..."),
        (85, "ClinVar ve Ensembl veritabanları sorgulanıyor..."),
        (95, "ML Hastalık Risk tahmin raporu oluşturuluyor...")
    ]
    
    step_time = duration / len(steps)
    for progress, msg in steps:
        update_job(job_id, "running", progress, msg)
        await asyncio.sleep(step_time)
