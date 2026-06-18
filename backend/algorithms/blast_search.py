"""
BLAST-like Heuristic Alignment
================================
1990 - Altschul et al.
Seed-and-Extend stratejisi ile hızlı hizalama.
Optimal değil ama pratik olarak çok hızlı (milyonlarca dizi araması).
Zaman: ~O(n) pratik | Uzay: O(n+k)
"""
from typing import List, Dict, Any


def generate_seeds(seq: str, word_size: int = 3) -> Dict[str, List[int]]:
    """Sorgu dizisinden sabit uzunluklu seed'ler (k-mer) üretir."""
    seeds = {}
    for i in range(len(seq) - word_size + 1):
        word = seq[i:i + word_size]
        if word not in seeds:
            seeds[word] = []
        seeds[word].append(i)
    return seeds


def find_hits(seeds: Dict[str, List[int]], target: str, word_size: int = 3) -> List[Dict[str, int]]:
    """Hedef dizide seed eşleşmelerini bulur (hash table lookup)."""
    hits = []
    for j in range(len(target) - word_size + 1):
        word = target[j:j + word_size]
        if word in seeds:
            for qi in seeds[word]:
                hits.append({"query_pos": qi, "target_pos": j, "word": word})
    return hits


def extend_hit(seq1: str, seq2: str, q_pos: int, t_pos: int,
               match: int = 2, mismatch: int = -1, drop_threshold: int = 5) -> Dict[str, Any]:
    """Hit noktasından her iki yöne genişletme (X-drop benzeri)."""
    best_score = 0
    current_score = 0
    left_ext = 0
    right_ext = 0

    # Sağa doğru genişlet
    i, j = q_pos, t_pos
    score = 0
    max_right_score = 0
    ext = 0
    while i < len(seq1) and j < len(seq2):
        score += match if seq1[i] == seq2[j] else mismatch
        if score > max_right_score:
            max_right_score = score
            right_ext = ext
        if max_right_score - score > drop_threshold:
            break
        i += 1
        j += 1
        ext += 1

    # Sola doğru genişlet
    i, j = q_pos - 1, t_pos - 1
    score = 0
    max_left_score = 0
    ext = 0
    while i >= 0 and j >= 0:
        score += match if seq1[i] == seq2[j] else mismatch
        if score > max_left_score:
            max_left_score = score
            left_ext = ext
        if max_left_score - score > drop_threshold:
            break
        i -= 1
        j -= 1
        ext += 1

    total_score = max_left_score + max_right_score
    start_q = q_pos - left_ext
    start_t = t_pos - left_ext
    length = left_ext + right_ext + 1

    return {
        "score": total_score,
        "query_start": max(0, start_q),
        "target_start": max(0, start_t),
        "length": length,
        "left_extension": left_ext,
        "right_extension": right_ext
    }


def search(query: str, database: List[str], word_size: int = 3,
           match: int = 2, mismatch: int = -1, threshold: int = 5) -> Dict[str, Any]:
    """BLAST benzeri tam arama pipeline'ı."""
    seeds = generate_seeds(query, word_size)

    all_results = []
    total_hits = 0
    total_extensions = 0

    for db_idx, db_seq in enumerate(database):
        hits = find_hits(seeds, db_seq, word_size)
        total_hits += len(hits)

        # Aynı pozisyon çiftlerini birleştir (en iyi hit'i al)
        best_per_region = {}
        for hit in hits:
            key = hit["target_pos"] // 10  # 10bp pencere
            if key not in best_per_region:
                best_per_region[key] = hit

        # Her benzersiz hit için extension yap
        for hit in best_per_region.values():
            total_extensions += 1
            ext_result = extend_hit(query, db_seq, hit["query_pos"], hit["target_pos"],
                                    match, mismatch)
            if ext_result["score"] >= threshold:
                # Hizalanmış bölgeleri çıkar
                qs = ext_result["query_start"]
                ts = ext_result["target_start"]
                length = ext_result["length"]

                aligned_query = query[qs:qs + length]
                aligned_target = db_seq[ts:ts + length]

                matches = sum(1 for a, b in zip(aligned_query, aligned_target) if a == b)
                identity = round(matches / max(length, 1) * 100, 2)

                all_results.append({
                    "db_index": db_idx,
                    "db_name": f"DB_SEQ_{db_idx + 1}",
                    "score": ext_result["score"],
                    "identity_percent": identity,
                    "query_start": qs,
                    "query_end": qs + length,
                    "target_start": ts,
                    "target_end": ts + length,
                    "aligned_query": aligned_query,
                    "aligned_target": aligned_target,
                    "length": length
                })

    # Sonuçları skora göre sırala
    all_results.sort(key=lambda x: x["score"], reverse=True)

    return {
        "algorithm": "BLAST (Simülasyon)",
        "type": "Heuristic Local Search",
        "query": query,
        "query_length": len(query),
        "database_size": len(database),
        "word_size": word_size,
        "total_seeds": len(seeds),
        "total_hits": total_hits,
        "total_extensions": total_extensions,
        "results": all_results[:20],  # İlk 20 sonuç
        "results_count": len(all_results),
        "seeds": {k: v for k, v in list(seeds.items())[:15]},  # Örnek seed'ler
        "pipeline_steps": [
            {"step": 1, "name": "Seeding", "description": f"{len(seeds)} benzersiz {word_size}-mer üretildi"},
            {"step": 2, "name": "Hit Finding", "description": f"{total_hits} hit bulundu (hash table)"},
            {"step": 3, "name": "Extension", "description": f"{total_extensions} hit genişletildi (X-drop)"},
            {"step": 4, "name": "Filtering", "description": f"{len(all_results)} sonuç eşiği geçti (threshold={threshold})"}
        ],
        "complexity": {
            "time": "O(n) pratik (heuristik)",
            "space": f"O(n+k) → k={total_hits} hits"
        }
    }
