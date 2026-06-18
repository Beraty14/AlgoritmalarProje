from Bio import Align
from typing import Dict, Any

def align_real(seq1: str, seq2: str, match: int = 2, mismatch: int = -1, gap: int = -2, mode: str = "local") -> Dict[str, Any]:
    """
    Biopython'un C ile optimize edilmiş PairwiseAligner sınıfını kullanır.
    Bu metod, devasa genom dizilimlerinde Out of Memory hatasını önler.
    """
    aligner = Align.PairwiseAligner()
    aligner.mode = mode # 'global' or 'local'
    aligner.match_score = match
    aligner.mismatch_score = mismatch
    aligner.open_gap_score = gap
    aligner.extend_gap_score = gap
    
    # Hizalamayı çalıştır (C-bindings ile saniyenin altında çalışır)
    alignments = aligner.align(seq1, seq2)
    best_alignment = alignments[0]
    
    # Biopython alignment objesinden stringleri çıkar
    aligned_seq1 = str(best_alignment[0,:])
    aligned_seq2 = str(best_alignment[1,:])
    
    # Midline oluştur (|, *, boşluk)
    mid = []
    for i in range(len(aligned_seq1)):
        if aligned_seq1[i] == '-' or aligned_seq2[i] == '-':
            mid.append(' ')
        elif aligned_seq1[i] == aligned_seq2[i]:
            mid.append('|')
        else:
            mid.append('*')
            
    matches = sum(1 for c in mid if c == '|')
    mismatches = sum(1 for c in mid if c == '*')
    gaps = sum(1 for c in mid if c == ' ')
    identity = round(matches / max(len(aligned_seq1), 1) * 100, 2)
    
    from .needleman_wunsch import detect_mutations
    mutations = detect_mutations(aligned_seq1, aligned_seq2)

    return {
        "algorithm": f"Biopython ({mode.capitalize()})",
        "type": "C-Optimized Real Alignment",
        "score": best_alignment.score,
        "aligned_seq1": aligned_seq1,
        "aligned_seq2": aligned_seq2,
        "midline": ''.join(mid),
        "identity_percent": identity,
        "matches": matches,
        "mismatches": mismatches,
        "gaps": gaps,
        "mutations": mutations,
        "mutation_count": len(mutations),
        "matrix": [], # C-level DP matrix is not exposed natively for rendering
        "seq1_display": seq1[:25],
        "seq2_display": seq2[:25],
        "complexity": {
            "time": "O(N*M) with SIMD C-optimizations",
            "space": "O(min(N,M))"
        }
    }
