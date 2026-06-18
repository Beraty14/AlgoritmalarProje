import os
from dotenv import load_dotenv

# .env dosyasını yükle (eğer varsa)
load_dotenv()

class Settings:
    # Uygulama Modu
    APP_ENV = os.getenv("APP_ENV", "development") # 'production' veya 'development'
    
    # Gerçek Veritabanı API Anahtarları (Sızdırılmaması için .env'den okunur)
    NCBI_API_KEY = os.getenv("NCBI_API_KEY", "")
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
    OMIM_API_KEY = os.getenv("OMIM_API_KEY", "")
    
    # Endpointler
    CLINVAR_EUTILS_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
    ENSEMBL_REST_URL = "https://rest.ensembl.org"
    GNOMAD_API_URL = "https://gnomad.broadinstitute.org/api"

settings = Settings()
