import requests
from config import settings

def search_clinvar_real(rsid: str):
    """
    NCBI E-utilities kullanarak gerçek ClinVar veritabanında arama yapar.
    Bu, "mock" (sahte) veri yerine gerçek dünya verisidir.
    """
    if not rsid or not rsid.startswith("rs"):
        return None
        
    params = {
        "db": "clinvar",
        "term": f"{rsid}[snp]",
        "retmode": "json"
    }
    
    if settings.NCBI_API_KEY:
        params["api_key"] = settings.NCBI_API_KEY
        
    try:
        response = requests.get(settings.CLINVAR_EUTILS_URL, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()
        
        # Eğer sonuç bulunduysa detaylarını çekebiliriz
        # Demo amaçlı sadece eşleşme olup olmadığını ve ID'sini dönüyoruz
        id_list = data.get("esearchresult", {}).get("idlist", [])
        if id_list:
            return {
                "rsid": rsid,
                "clinvar_id": id_list[0],
                "source": "NCBI ClinVar E-Utilities (Real API)",
                "note": "Gerçek veritabanından çekildi."
            }
        return None
    except Exception as e:
        print(f"NCBI API Error: {e}")
        return None

def fetch_ensembl_consequence(rsid: str):
    """
    Ensembl REST API kullanarak varyantın genomik sonucunu çeker.
    """
    if not rsid or not rsid.startswith("rs"):
        return None
        
    url = f"{settings.ENSEMBL_REST_URL}/variation/human/{rsid}?content-type=application/json"
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        data = response.json()
        return {
            "most_severe_consequence": data.get("most_severe_consequence"),
            "clinical_significance": data.get("clinical_significance"),
            "source": "Ensembl REST API"
        }
    except Exception as e:
        print(f"Ensembl API Error: {e}")
        return None

def search_pubmed(query: str, max_results: int = 5):
    """
    NCBI PubMed API'sini kullanarak verilen rsID veya Gen ile ilgili en güncel makaleleri çeker.
    esearch (ID bulma) -> esummary (Makale detayları) şeklinde çalışır.
    """
    if not query:
        return []
        
    try:
        # 1. Esearch: Arama terimine (örn: rs1042522) göre PubMed ID'lerini (PMID) bul
        search_url = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
        search_params = {
            "db": "pubmed",
            "term": query,
            "retmode": "json",
            "retmax": max_results,
            "sort": "date" # En güncel olanlar
        }
        if settings.NCBI_API_KEY:
            search_params["api_key"] = settings.NCBI_API_KEY
            
        search_res = requests.get(search_url, params=search_params, timeout=10)
        search_res.raise_for_status()
        id_list = search_res.json().get("esearchresult", {}).get("idlist", [])
        
        if not id_list:
            return []
            
        # 2. Esummary: Bulunan PMID'lerin özet (abstract/başlık) bilgilerini çek
        summary_url = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi"
        summary_params = {
            "db": "pubmed",
            "id": ",".join(id_list),
            "retmode": "json"
        }
        if settings.NCBI_API_KEY:
            summary_params["api_key"] = settings.NCBI_API_KEY
            
        summary_res = requests.get(summary_url, params=summary_params, timeout=10)
        summary_res.raise_for_status()
        summary_data = summary_res.json().get("result", {})
        
        articles = []
        for pmid in id_list:
            article_info = summary_data.get(pmid)
            if article_info:
                articles.append({
                    "pmid": pmid,
                    "title": article_info.get("title", "Başlık Bulunamadı"),
                    "authors": [a.get("name") for a in article_info.get("authors", [])][:3], # İlk 3 yazar
                    "journal": article_info.get("fulljournalname", "Bilinmeyen Dergi"),
                    "pub_date": article_info.get("pubdate", ""),
                    "url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"
                })
        return articles
    except Exception as e:
        print(f"PubMed API Error: {e}")
        return []


def fetch_gnomad_frequency(gene: str):
    """
    gnomAD API'den popülasyon frekans bilgisi çeker.
    GraphQL sorgusu ile gen bazlı varyant frekansı döner.
    """
    if not gene:
        return None
    
    try:
        query = """
        {
            gene(gene_symbol: "%s", reference_genome: GRCh38) {
                gene_id
                symbol
                variants(dataset: gnomad_r4) {
                    variant_id
                    pos
                    consequence
                    genome { ac, an, af }
                }
            }
        }
        """ % gene
        
        response = requests.post(
            "https://gnomad.broadinstitute.org/api",
            json={"query": query},
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            gene_data = data.get("data", {}).get("gene")
            if gene_data:
                return {
                    "gene_id": gene_data.get("gene_id"),
                    "symbol": gene_data.get("symbol"),
                    "variant_count": len(gene_data.get("variants", [])),
                    "source": "gnomAD v4 (Real API)"
                }
        return None
    except Exception as e:
        print(f"gnomAD API Error: {e}")
        return None


def fetch_ensembl_vep(chromosome: str, position: int, ref: str, alt: str):
    """
    Ensembl VEP (Variant Effect Predictor) REST API ile 
    varyantın fonksiyonel etkisini tahmin eder.
    """
    try:
        url = f"{settings.ENSEMBL_REST_URL}/vep/human/region/{chromosome}:{position}:{position}/{alt}?content-type=application/json"
        response = requests.get(url, timeout=8)
        if response.status_code == 200:
            data = response.json()
            if data and len(data) > 0:
                result = data[0]
                consequences = result.get("transcript_consequences", [])
                most_severe = result.get("most_severe_consequence", "unknown")
                gene_symbol = consequences[0].get("gene_symbol", "?") if consequences else "?"
                return {
                    "most_severe_consequence": most_severe,
                    "gene_symbol": gene_symbol,
                    "impact": consequences[0].get("impact", "UNKNOWN") if consequences else "UNKNOWN",
                    "biotype": consequences[0].get("biotype", "?") if consequences else "?",
                    "source": "Ensembl VEP REST API"
                }
        return None
    except Exception as e:
        print(f"Ensembl VEP Error: {e}")
        return None

