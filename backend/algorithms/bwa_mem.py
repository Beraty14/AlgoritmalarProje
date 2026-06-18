"""
BWA-MEM Simülasyon Modülü
==========================
Burrows-Wheeler Transform (BWT) + Suffix Array tabanlı
NGS short read hizalama simülasyonu.
Gerçek BWA-MEM C kodu yerine, aynı prensiplerle çalışan
eğitim amaçlı Python implementasyonu.
"""
from typing import List, Dict, Any, Tuple
import random


def burrows_wheeler_transform(text: str) -> Tuple[str, List[int]]:
    """BWT: Metin dönüşümü + Suffix Array oluşturma."""
    text = text + '$'  # Sentinel karakter
    n = len(text)

    # Tüm rotasyonları oluştur ve sırala
    rotations = [(text[i:] + text[:i], i) for i in range(n)]
    rotations.sort(key=lambda x: x[0])

    # BWT: her sıralanmış rotasyonun son karakteri
    bwt = ''.join(r[0][-1] for r in rotations)
    # Suffix Array: sıralanmış rotasyonların orijinal pozisyonları
    suffix_array = [r[1] for r in rotations]

    return bwt, suffix_array


def inverse_bwt(bwt: str) -> str:
    """Ters BWT: orijinal metni geri çözer."""
    n = len(bwt)
    table = [''] * n

    for _ in range(n):
        table = sorted(bwt[i] + table[i] for i in range(n))

    for row in table:
        if row.endswith('$'):
            return row[:-1]
    return ''


def seed_and_extend(reference: str, read: str, seed_len: int = 8,
                    match: int = 2, mismatch: int = -1, gap: int = -2) -> List[Dict[str, Any]]:
    """BWA-MEM seed-and-extend stratejisi simülasyonu."""
    alignments = []

    # 1. Seed üretimi (read'den k-mer'ler)
    seeds = {}
    for i in range(len(read) - seed_len + 1):
        seed = read[i:i + seed_len]
        if seed not in seeds:
            seeds[seed] = []
        seeds[seed].append(i)

    # 2. Referansta seed arama (gerçek BWA FM-index kullanır, biz basit arama)
    hits = []
    for seed, positions in seeds.items():
        ref_pos = 0
        while True:
            idx = reference.find(seed, ref_pos)
            if idx == -1:
                break
            for read_pos in positions:
                hits.append({"seed": seed, "ref_pos": idx, "read_pos": read_pos})
            ref_pos = idx + 1

    # 3. Hit zincirleme (chaining) ve extension
    # Hit'leri referans pozisyonuna göre grupla
    chains = {}
    for hit in hits:
        estimated_start = hit["ref_pos"] - hit["read_pos"]
        bucket = estimated_start // 5 * 5  # 5bp pencere
        if bucket not in chains:
            chains[bucket] = []
        chains[bucket].append(hit)

    # 4. Her zincir için Smith-Waterman benzeri lokal hizalama
    for chain_start, chain_hits in chains.items():
        ref_start = max(0, chain_start)
        ref_end = min(len(reference), chain_start + len(read) + 10)
        ref_region = reference[ref_start:ref_end]

        # Basit hizalama skoru
        score = 0
        matches = 0
        mismatches_count = 0
        aligned_read = []
        aligned_ref = []

        r_len = min(len(read), len(ref_region))
        for k in range(r_len):
            if k < len(read) and k < len(ref_region):
                if read[k] == ref_region[k]:
                    score += match
                    matches += 1
                    aligned_read.append(read[k])
                    aligned_ref.append(ref_region[k])
                else:
                    score += mismatch
                    mismatches_count += 1
                    aligned_read.append(read[k])
                    aligned_ref.append(ref_region[k])

        if score > 0:
            mapq = min(60, int(score / max(len(read), 1) * 30))
            identity = round(matches / max(r_len, 1) * 100, 2)

            alignments.append({
                "ref_start": ref_start,
                "ref_end": ref_start + r_len,
                "read_aligned": ''.join(aligned_read),
                "ref_aligned": ''.join(aligned_ref),
                "score": score,
                "mapq": mapq,
                "identity_percent": identity,
                "matches": matches,
                "mismatches": mismatches_count,
                "chain_hits": len(chain_hits),
                "cigar": f"{r_len}M"  # Basitleştirilmiş CIGAR
            })

    # En iyi hizalamayı seç
    alignments.sort(key=lambda x: x["score"], reverse=True)
    return alignments[:5]  # İlk 5 sonuç


def generate_sam_record(read_name: str, alignment: Dict[str, Any], reference_name: str = "chr1") -> str:
    """SAM formatında kayıt üretir."""
    flag = 0  # Mapped, primary
    return f"{read_name}\t{flag}\t{reference_name}\t{alignment['ref_start'] + 1}\t{alignment['mapq']}\t{alignment['cigar']}\t*\t0\t0\t{alignment['read_aligned']}\t*"


def simulate_reads(reference: str, num_reads: int = 10, read_length: int = 25,
                   error_rate: float = 0.02) -> List[Dict[str, Any]]:
    """Referans genomdan simüle okumalar üretir (wgsim benzeri)."""
    reads = []
    bases = 'ACGT'

    for i in range(num_reads):
        # Rastgele başlangıç pozisyonu
        max_start = max(0, len(reference) - read_length)
        start = random.randint(0, max_start) if max_start > 0 else 0
        end = min(start + read_length, len(reference))
        read_seq = list(reference[start:end])

        # Rastgele hatalar ekle (sequencing error simülasyonu)
        errors = []
        for j in range(len(read_seq)):
            if random.random() < error_rate:
                original = read_seq[j]
                new_base = random.choice([b for b in bases if b != original])
                read_seq[j] = new_base
                errors.append({"pos": j, "original": original, "mutated": new_base})

        # Phred kalite skoru üret
        quality = ''.join(chr(random.randint(33 + 20, 33 + 40)) for _ in range(len(read_seq)))

        reads.append({
            "name": f"read_{i + 1:04d}",
            "sequence": ''.join(read_seq),
            "quality": quality,
            "original_start": start,
            "original_end": end,
            "errors": errors,
            "error_count": len(errors)
        })

    return reads


def run_pipeline(reference: str, query: str = None, num_reads: int = 5,
                 read_length: int = 20, seed_len: int = 6) -> Dict[str, Any]:
    """Tam BWA-MEM simülasyon pipeline'ı."""
    # BWT oluştur
    bwt, suffix_array = burrows_wheeler_transform(reference[:50])  # İlk 50 baz

    # Okumalar üret veya verilen sorguyu kullan
    if query:
        reads = [{"name": "query", "sequence": query, "quality": "I" * len(query),
                  "original_start": -1, "original_end": -1, "errors": [], "error_count": 0}]
    else:
        reads = simulate_reads(reference, num_reads, read_length)

    # Her okuma için hizalama yap
    alignment_results = []
    sam_records = []

    for read in reads:
        alignments = seed_and_extend(reference, read["sequence"], seed_len)
        best = alignments[0] if alignments else None

        if best:
            sam_record = generate_sam_record(read["name"], best)
            sam_records.append(sam_record)

        alignment_results.append({
            "read": read,
            "alignments": alignments,
            "best_alignment": best,
            "mapped": best is not None
        })

    mapped_count = sum(1 for r in alignment_results if r["mapped"])

    return {
        "algorithm": "BWA-MEM (Simülasyon)",
        "type": "Short Read Alignment (NGS)",
        "reference_length": len(reference),
        "reference_preview": reference[:60] + ("..." if len(reference) > 60 else ""),
        "bwt_preview": bwt[:50] + ("..." if len(bwt) > 50 else ""),
        "suffix_array_preview": suffix_array[:20],
        "total_reads": len(reads),
        "mapped_reads": mapped_count,
        "mapping_rate": round(mapped_count / max(len(reads), 1) * 100, 2),
        "alignment_results": alignment_results,
        "sam_header": f"@HD\tVN:1.6\tSO:coordinate\n@SQ\tSN:chr1\tLN:{len(reference)}",
        "sam_records": sam_records,
        "pipeline_steps": [
            {"step": 1, "name": "BWT İndeks", "description": f"Referans ({len(reference)} bp) için Burrows-Wheeler Transform oluşturuldu"},
            {"step": 2, "name": "Read Üretimi", "description": f"{len(reads)} okuma üretildi/alındı"},
            {"step": 3, "name": "Seed & Extend", "description": f"{seed_len}-mer seed'ler ile hizalama yapıldı"},
            {"step": 4, "name": "SAM Çıktı", "description": f"{len(sam_records)} SAM kaydı oluşturuldu"}
        ],
        "complexity": {
            "time": "O(n log n) indeksleme + O(m) sorgulama",
            "space": f"O(G) → G={len(reference)} referans boyutu"
        }
    }
