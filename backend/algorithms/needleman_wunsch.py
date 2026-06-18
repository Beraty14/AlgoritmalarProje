"""
Needleman-Wunsch Global Alignment Algorithm
============================================
1970 - Needleman & Wunsch
İki dizinin uçtan uca global hizalamasını yapar.
Zaman: O(m×n) | Uzay: O(m×n)
"""
from typing import List, Tuple, Dict, Any


def build_matrix(seq1: str, seq2: str, match: int = 2, mismatch: int = -1, gap: int = -2) -> List[List[int]]:
    """DP skorlama matrisini oluşturur."""
    m, n = len(seq1), len(seq2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]

    # İlk satır ve sütun: gap penaltileri
    for i in range(m + 1):
        dp[i][0] = gap * i
    for j in range(n + 1):
        dp[0][j] = gap * j

    # Matris doldurma (Bellman optimality prensibi)
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            score = match if seq1[i - 1] == seq2[j - 1] else mismatch
            dp[i][j] = max(
                dp[i - 1][j - 1] + score,  # diagonal (match/mismatch)
                dp[i - 1][j] + gap,          # yukarı (gap in seq2)
                dp[i][j - 1] + gap           # sol (gap in seq1)
            )
    return dp


def traceback(dp: List[List[int]], seq1: str, seq2: str,
              match: int = 2, mismatch: int = -1, gap: int = -2) -> Tuple[str, str, str]:
    """Traceback ile optimal global hizalamayı bulur."""
    aligned1, aligned2, mid = [], [], []
    i, j = len(seq1), len(seq2)

    while i > 0 or j > 0:
        if i > 0 and j > 0:
            score = match if seq1[i - 1] == seq2[j - 1] else mismatch
            if dp[i][j] == dp[i - 1][j - 1] + score:
                aligned1.append(seq1[i - 1])
                aligned2.append(seq2[j - 1])
                mid.append('|' if seq1[i - 1] == seq2[j - 1] else '*')
                i -= 1
                j -= 1
                continue
        if i > 0 and dp[i][j] == dp[i - 1][j] + gap:
            aligned1.append(seq1[i - 1])
            aligned2.append('-')
            mid.append(' ')
            i -= 1
        elif j > 0:
            aligned1.append('-')
            aligned2.append(seq2[j - 1])
            mid.append(' ')
            j -= 1
        else:
            break

    return ''.join(reversed(aligned1)), ''.join(reversed(aligned2)), ''.join(reversed(mid))


def detect_mutations(aligned1: str, aligned2: str) -> List[Dict[str, Any]]:
    """Hizalanmış dizilerden varyantları tespit eder."""
    mutations = []
    ref_pos = 0  # Referans (seq2) üzerindeki gerçek pozisyon

    for k in range(len(aligned1)):
        if aligned2[k] != '-':
            ref_pos += 1

        if aligned1[k] == aligned2[k]:
            continue  # match → mutasyon yok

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
    """Tam Needleman-Wunsch hizalama pipeline'ı."""
    dp = build_matrix(seq1, seq2, match, mismatch, gap)
    aligned1, aligned2, mid = traceback(dp, seq1, seq2, match, mismatch, gap)
    mutations = detect_mutations(aligned1, aligned2)

    # İstatistikler
    matches = sum(1 for c in mid if c == '|')
    mismatches_count = sum(1 for c in mid if c == '*')
    gaps_count = sum(1 for c in mid if c == ' ')
    identity = round(matches / max(len(aligned1), 1) * 100, 2)

    # Matris boyutunu sınırla (frontend için)
    max_display = 25
    display_matrix = []
    for i in range(min(len(dp), max_display + 1)):
        display_matrix.append(dp[i][:max_display + 1])

    return {
        "algorithm": "Needleman-Wunsch",
        "type": "Global Alignment",
        "score": dp[len(seq1)][len(seq2)],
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
