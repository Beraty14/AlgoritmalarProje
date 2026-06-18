"""
Smith-Waterman Local Alignment Algorithm
==========================================
1981 - Smith & Waterman
İki dizi içindeki en iyi lokal hizalamayı bulur.
Negatif skorlar 0'a çekilir → bağımsız bölgeler tespit edilir.
Zaman: O(m×n) | Uzay: O(m×n)
"""
from typing import List, Tuple, Dict, Any


def build_matrix(seq1: str, seq2: str, match: int = 2, mismatch: int = -1, gap: int = -2) -> Tuple[List[List[int]], int, Tuple[int, int]]:
    """DP skorlama matrisini oluşturur. NW'den fark: negatif → 0."""
    m, n = len(seq1), len(seq2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    # İlk satır/sütun 0 kalır (NW'den farklı olarak gap penalty yok)

    max_score = 0
    max_pos = (0, 0)

    for i in range(1, m + 1):
        for j in range(1, n + 1):
            score = match if seq1[i - 1] == seq2[j - 1] else mismatch
            dp[i][j] = max(
                0,                            # ← NW'den temel fark (sıfırlama)
                dp[i - 1][j - 1] + score,     # diagonal
                dp[i - 1][j] + gap,            # yukarı (gap)
                dp[i][j - 1] + gap             # sol (gap)
            )
            if dp[i][j] > max_score:
                max_score = dp[i][j]
                max_pos = (i, j)

    return dp, max_score, max_pos


def traceback(dp: List[List[int]], seq1: str, seq2: str,
              max_pos: Tuple[int, int],
              match: int = 2, mismatch: int = -1, gap: int = -2) -> Tuple[str, str, str]:
    """Traceback: max_pos'tan 0'a ulaşana dek geri git."""
    aligned1, aligned2, mid = [], [], []
    i, j = max_pos

    while i > 0 and j > 0 and dp[i][j] > 0:
        score = match if seq1[i - 1] == seq2[j - 1] else mismatch
        if dp[i][j] == dp[i - 1][j - 1] + score:
            aligned1.append(seq1[i - 1])
            aligned2.append(seq2[j - 1])
            mid.append('|' if seq1[i - 1] == seq2[j - 1] else '*')
            i -= 1
            j -= 1
        elif dp[i][j] == dp[i - 1][j] + gap:
            aligned1.append(seq1[i - 1])
            aligned2.append('-')
            mid.append(' ')
            i -= 1
        else:
            aligned1.append('-')
            aligned2.append(seq2[j - 1])
            mid.append(' ')
            j -= 1

    return ''.join(reversed(aligned1)), ''.join(reversed(aligned2)), ''.join(reversed(mid))


def detect_mutations(aligned1: str, aligned2: str) -> List[Dict[str, Any]]:
    """Hizalanmış dizilerden varyantları tespit eder."""
    mutations = []
    ref_pos = 0

    for k in range(len(aligned1)):
        if aligned2[k] != '-':
            ref_pos += 1

        if aligned1[k] == aligned2[k]:
            continue

        if aligned1[k] == '-':
            mutations.append({
                "position": ref_pos,
                "ref": aligned2[k],
                "alt": "-",
                "type": "DEL",
                "description": f"Pozisyon {ref_pos}: {aligned2[k]} delesyon"
            })
        elif aligned2[k] == '-':
            mutations.append({
                "position": ref_pos,
                "ref": "-",
                "alt": aligned1[k],
                "type": "INS",
                "description": f"Pozisyon {ref_pos}: {aligned1[k]} insersiyon"
            })
        else:
            mutations.append({
                "position": ref_pos,
                "ref": aligned2[k],
                "alt": aligned1[k],
                "type": "SNP",
                "description": f"Pozisyon {ref_pos}: {aligned2[k]} → {aligned1[k]}"
            })

    return mutations


def align(seq1: str, seq2: str, match: int = 2, mismatch: int = -1, gap: int = -2) -> Dict[str, Any]:
    """Tam Smith-Waterman hizalama pipeline'ı."""
    dp, max_score, max_pos = build_matrix(seq1, seq2, match, mismatch, gap)
    aligned1, aligned2, mid = traceback(dp, seq1, seq2, max_pos, match, mismatch, gap)
    mutations = detect_mutations(aligned1, aligned2)

    matches = sum(1 for c in mid if c == '|')
    mismatches_count = sum(1 for c in mid if c == '*')
    gaps_count = sum(1 for c in mid if c == ' ')
    identity = round(matches / max(len(aligned1), 1) * 100, 2)

    max_display = 25
    display_matrix = []
    for i in range(min(len(dp), max_display + 1)):
        display_matrix.append(dp[i][:max_display + 1])

    return {
        "algorithm": "Smith-Waterman",
        "type": "Local Alignment",
        "score": max_score,
        "max_position": {"row": max_pos[0], "col": max_pos[1]},
        "aligned_seq1": aligned1,
        "aligned_seq2": aligned2,
        "midline": mid,
        "identity_percent": identity,
        "matches": matches,
        "mismatches": mismatches_count,
        "gaps": gaps_count,
        "mutations": mutations,
        "mutation_count": len(mutations),
        "matrix": display_matrix,
        "seq1_display": seq1[:max_display],
        "seq2_display": seq2[:max_display],
        "complexity": {
            "time": f"O({len(seq1)}×{len(seq2)}) = O({len(seq1) * len(seq2)})",
            "space": f"O({len(seq1)}×{len(seq2)}) = O({len(seq1) * len(seq2)})"
        }
    }
