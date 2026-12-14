# --- Sumber: Notebook In[1] ---
# ==============================================================================
# CELL 1: INSTALASI DEPENDENSI & KONFIGURASI CORE RAG V4.0
# ==============================================================================

import os
import re
import math
import time
import uuid
import json
import logging
from collections import Counter
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.linear_model import LogisticRegression

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")
logger = logging.getLogger("CatalogIQ-CoreRAG-v4.0")

WITA_TZ = timezone(timedelta(hours=8))

CONFIG = {
    "rag_version": "v4.0-core",
    "intent_version": "v7",
    "catalog_excel_path": "product_master_v8.xlsx",
    "catalog_sheet_name": "Product Master v8",
    "catalog_csv_path": "product_master_v8.csv",
    "intent_model_artifact": "intent_model_v7.joblib",
    "embedding_model_name": "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
    "gemini_model_name": "gemini-2.5-flash",
    "gemini_api_key": os.environ.get("GEMINI_API_KEY", ""),
    "pic_contact_info": "Admin / PIC CV. Wahana Karya (kontak PIC resmi yang tertera pada aplikasi / e-Purchasing INAPROC CV. Wahana Karya)",
    "top_k_default": 5,
    "min_relevance_score": 0.28,
}
print("Konfigurasi Core RAG v4.0 siap.")

# --- Sumber: Notebook In[2] ---
# ==============================================================================
# CELL 2: DATA LOADER & NORMALISASI PRODUCT MASTER V8
# ==============================================================================
def load_and_prepare_catalog_v8(config: Dict[str, Any]) -> pd.DataFrame:
    """Memuat & menormalisasi Product Master v8 sesuai aturan bisnis Pak Dwi (11 Des 2026)."""
    if os.path.exists(config["catalog_excel_path"]):
        df = pd.read_excel(config["catalog_excel_path"], sheet_name=config["catalog_sheet_name"])
        source_used = f"{config['catalog_excel_path']} [{config['catalog_sheet_name']}]"
    elif os.path.exists(config["catalog_csv_path"]):
        df = pd.read_csv(config["catalog_csv_path"])
        source_used = config["catalog_csv_path"]
    else:
        raise FileNotFoundError(
            f"Dataset '{config['catalog_excel_path']}' tidak ditemukan. Unggah file product_master_v8.xlsx terlebih dahulu."
        )

    df = df.copy()
    text_cols = [
        "product_id", "nama_produk", "merek", "tipe", "model", "kategori",
        "pajak", "status_di_file_katalog", "status_etalase_23nov2026",
        "prosesor", "ram", "penyimpanan", "layar", "os",
        "spesifikasi_lengkap", "spesifikasi_dugaan_belum_pasti", "spesifikasi_kosong",
        "sumber_spesifikasi", "tingkat_verifikasi", "catatan", "sumber_data", "teks_dokumen"
    ]
    for col in text_cols:
        if col not in df.columns:
            df[col] = ""
        df[col] = df[col].fillna("").astype(str).str.strip()

    df["harga_rp"] = pd.to_numeric(df.get("harga_rp", 0), errors="coerce").fillna(0).astype(int)
    df["stok"] = pd.to_numeric(df.get("stok", 0), errors="coerce").fillna(0).astype(int)

    # Klasifikasi kebijakan status etalase v8 (Pak Dwi, 11 Des 2026)
    def classify_v8_status(row: pd.Series) -> Tuple[str, bool, bool]:
        status_et = row["status_etalase_23nov2026"].lower()
        catatan_l = row["catatan"].lower()
        spek_l = row["spesifikasi_lengkap"].lower()

        if "kurasi ditolak" in status_et or "tidak dijual lagi" in catatan_l:
            return ("discontinued_or_rejected", True, False)
        if "sudah tidak diproduksi" in catatan_l or "sudah tidak diproduksi" in spek_l:
            return ("discontinued", True, False)
        if status_et == "tayang":
            return ("active_tayang", False, True)
        if "tidak tayang" in status_et:
            return ("unlisted_on_demand", True, True)
        return ("needs_pic_check", True, True)

    status_parsed = df.apply(classify_v8_status, axis=1)
    df["availability_policy"] = [x[0] for x in status_parsed]
    df["perlu_cek_status"] = [x[1] for x in status_parsed]
    df["is_orderable_or_procurable"] = [x[2] for x in status_parsed]

    def extract_gb(val: str) -> int:
        if not val or val == "-":
            return 0
        m_tb = re.search(r"(\d+(?:[.,]\d+)?)\s*tb", val.lower())
        if m_tb:
            return int(float(m_tb.group(1).replace(",", ".")) * 1024)
        m_gb = re.search(r"(\d+)\s*gb", val.lower())
        if m_gb:
            return int(m_gb.group(1))
        return 0

    df["ram_gb"] = df["ram"].apply(extract_gb)
    df["storage_gb"] = df["penyimpanan"].apply(extract_gb)

    # Gunakan teks_dokumen terkurasi v8 tanpa mencampur spesifikasi_dugaan_belum_pasti
    def build_search_index_text(r: pd.Series) -> str:
        base_doc = r["teks_dokumen"] if r["teks_dokumen"] else (
            f"{r['nama_produk']}. Merek {r['merek']}, tipe {r['tipe']}, model {r['model']}. "
            f"Spesifikasi: {r['spesifikasi_lengkap']}. Harga: Rp{r['harga_rp']:,} ({r['pajak']}). "
            f"Status etalase: {r['status_etalase_23nov2026']}. Stok: {r['stok']} unit."
        )
        return f"[{r['product_id']}] Tipe: {r['tipe']} | {base_doc}"

    df["search_index_text"] = df.apply(build_search_index_text, axis=1)
    logger.info(f"Dataset dimuat dari '{source_used}' ({len(df)} produk).")
    return df

catalog_df = load_and_prepare_catalog_v8(CONFIG)

# --- Sumber: Notebook In[3] ---
# ==============================================================================
# CELL 1: INSTALASI DEPENDENSI & KONFIGURASI CORE RAG V4.0
# ==============================================================================

import os
import re
import math
import time
import uuid
import json
import logging
from collections import Counter
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.linear_model import LogisticRegression

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")
logger = logging.getLogger("CatalogIQ-CoreRAG-v4.0")

WITA_TZ = timezone(timedelta(hours=8))

CONFIG = {
    "rag_version": "v4.0-core",
    "intent_version": "v7",
    "catalog_excel_path": "product_master_v8.xlsx",
    "catalog_sheet_name": "Product Master v8",
    "catalog_csv_path": "product_master_v8.csv",
    "intent_model_artifact": "intent_model_v7.joblib",
    "embedding_model_name": "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
    "gemini_model_name": "gemini-2.5-flash",
    "gemini_api_key": os.environ.get("GEMINI_API_KEY", ""),
    "pic_contact_info": "Admin / PIC CV. Wahana Karya (kontak PIC resmi yang tertera pada aplikasi / e-Purchasing INAPROC CV. Wahana Karya)",
    "top_k_default": 5,
    "min_relevance_score": 0.28,
}
print("Konfigurasi Core RAG v4.0 siap.")

# --- Sumber: Notebook In[4] ---
# ==============================================================================
# CELL 2: DATA LOADER & NORMALISASI PRODUCT MASTER V8
# ==============================================================================
def load_and_prepare_catalog_v8(config: Dict[str, Any]) -> pd.DataFrame:
    """Memuat & menormalisasi Product Master v8 sesuai aturan bisnis Pak Dwi (11 Des 2026)."""
    if os.path.exists(config["catalog_excel_path"]):
        df = pd.read_excel(config["catalog_excel_path"], sheet_name=config["catalog_sheet_name"])
        source_used = f"{config['catalog_excel_path']} [{config['catalog_sheet_name']}]"
    elif os.path.exists(config["catalog_csv_path"]):
        df = pd.read_csv(config["catalog_csv_path"])
        source_used = config["catalog_csv_path"]
    else:
        raise FileNotFoundError(
            f"Dataset '{config['catalog_excel_path']}' tidak ditemukan. Unggah file product_master_v8.xlsx terlebih dahulu."
        )

    df = df.copy()
    text_cols = [
        "product_id", "nama_produk", "merek", "tipe", "model", "kategori",
        "pajak", "status_di_file_katalog", "status_etalase_23nov2026",
        "prosesor", "ram", "penyimpanan", "layar", "os",
        "spesifikasi_lengkap", "spesifikasi_dugaan_belum_pasti", "spesifikasi_kosong",
        "sumber_spesifikasi", "tingkat_verifikasi", "catatan", "sumber_data", "teks_dokumen"
    ]
    for col in text_cols:
        if col not in df.columns:
            df[col] = ""
        df[col] = df[col].fillna("").astype(str).str.strip()

    df["harga_rp"] = pd.to_numeric(df.get("harga_rp", 0), errors="coerce").fillna(0).astype(int)
    df["stok"] = pd.to_numeric(df.get("stok", 0), errors="coerce").fillna(0).astype(int)

    # Klasifikasi kebijakan status etalase v8 (Pak Dwi, 11 Des 2026)
    def classify_v8_status(row: pd.Series) -> Tuple[str, bool, bool]:
        status_et = row["status_etalase_23nov2026"].lower()
        catatan_l = row["catatan"].lower()
        spek_l = row["spesifikasi_lengkap"].lower()

        if "kurasi ditolak" in status_et or "tidak dijual lagi" in catatan_l:
            return ("discontinued_or_rejected", True, False)
        if "sudah tidak diproduksi" in catatan_l or "sudah tidak diproduksi" in spek_l:
            return ("discontinued", True, False)
        if status_et == "tayang":
            return ("active_tayang", False, True)
        if "tidak tayang" in status_et:
            return ("unlisted_on_demand", True, True)
        return ("needs_pic_check", True, True)

    status_parsed = df.apply(classify_v8_status, axis=1)
    df["availability_policy"] = [x[0] for x in status_parsed]
    df["perlu_cek_status"] = [x[1] for x in status_parsed]
    df["is_orderable_or_procurable"] = [x[2] for x in status_parsed]

    def extract_gb(val: str) -> int:
        if not val or val == "-":
            return 0
        m_tb = re.search(r"(\d+(?:[.,]\d+)?)\s*tb", val.lower())
        if m_tb:
            return int(float(m_tb.group(1).replace(",", ".")) * 1024)
        m_gb = re.search(r"(\d+)\s*gb", val.lower())
        if m_gb:
            return int(m_gb.group(1))
        return 0

    df["ram_gb"] = df["ram"].apply(extract_gb)
    df["storage_gb"] = df["penyimpanan"].apply(extract_gb)

    # Gunakan teks_dokumen terkurasi v8 tanpa mencampur spesifikasi_dugaan_belum_pasti
    def build_search_index_text(r: pd.Series) -> str:
        base_doc = r["teks_dokumen"] if r["teks_dokumen"] else (
            f"{r['nama_produk']}. Merek {r['merek']}, tipe {r['tipe']}, model {r['model']}. "
            f"Spesifikasi: {r['spesifikasi_lengkap']}. Harga: Rp{r['harga_rp']:,} ({r['pajak']}). "
            f"Status etalase: {r['status_etalase_23nov2026']}. Stok: {r['stok']} unit."
        )
        return f"[{r['product_id']}] Tipe: {r['tipe']} | {base_doc}"

    df["search_index_text"] = df.apply(build_search_index_text, axis=1)
    logger.info(f"Dataset dimuat dari '{source_used}' ({len(df)} produk).")
    return df

catalog_df = load_and_prepare_catalog_v8(CONFIG)

# --- Sumber: Notebook In[5] ---
# ==============================================================================
# CELL 3: INTENT CLASSIFIER V7 + REGEX GUARDRAIL OVERRIDES
# ==============================================================================
class CatalogIntentClassifierV7:
    def __init__(self, model_artifact_path: Optional[str] = None):
        self.model_artifact_path = model_artifact_path
        self.loaded_artifact = None
        self.vectorizer = TfidfVectorizer(ngram_range=(1, 2), max_features=3000)
        self.clf = LogisticRegression(max_iter=1000, random_state=42)

        if model_artifact_path and os.path.exists(model_artifact_path):
            try:
                self.loaded_artifact = joblib.load(model_artifact_path)
                logger.info(f"Artifact intent V7 berhasil dimuat dari '{model_artifact_path}'.")
            except Exception as e:
                logger.warning(f"Gagal memuat artifact '{model_artifact_path}', memakai baseline terkalibrasi: {e}")

        if self.loaded_artifact is None:
            self._train_calibrated_baseline()

    def _train_calibrated_baseline(self):
        seed_samples = [
            ("halo", "greeting"), ("hai", "greeting"), ("selamat pagi", "greeting"),
            ("selamat siang admin", "greeting"), ("assalamualaikum", "greeting"),
            ("tampilkan daftar laptop yang tersedia", "product_catalog_search"),
            ("ada produk printer apa saja", "product_catalog_search"),
            ("saya mau melihat katalog komputer pc aio", "product_catalog_search"),
            ("carikan produk logitech", "product_catalog_search"),
            ("lihat semua produk lenovo di katalog", "product_catalog_search"),
            ("berapa kapasitas ram laptop ideapad slim 5", "product_specification"),
            ("apa spesifikasi epson ecotank l6290", "product_specification"),
            ("detail spek asus vivobook 14 a1404va", "product_specification"),
            ("apa perbedaan epson l6290 dan l5290", "product_comparison"),
            ("bandingkan spesifikasi kedua printer tersebut", "product_comparison"),
            ("rekomendasikan laptop untuk kebutuhan kantor", "product_recommendation"),
            ("saran komputer pc aio dibawah 15 juta", "product_recommendation"),
            ("berapa harga laptop lenovo ideapad slim 5", "product_price"),
            ("harga printer epson l6290 berapa", "product_price"),
            ("apakah laptop lenovo ideapad slim 5 masih tersedia", "product_availability"),
            ("stok printer epson l6290 masih ada", "product_availability"),
            ("saya ingin berbicara dengan admin", "human_consultation"),
            ("minta kontak whatsapp sales atau admin", "human_consultation"),
            ("apakah bisa request barang yang tidak ada di katalog", "non_catalog_product_request"),
            ("saya mencari server rack tetapi tidak ada di etalase", "non_catalog_product_request"),
            ("siapa presiden indonesia sekarang", "out_of_scope"),
            ("tolong buatkan kode python", "out_of_scope"),
        ]
        self.clf.fit(self.vectorizer.fit_transform([x[0] for x in seed_samples]), [x[1] for x in seed_samples])

    def _apply_regex_overrides(self, query: str) -> Optional[Tuple[str, float, str]]:
        q = query.lower().strip()
        if any(re.search(p, q) for p in [
            r"\b(presiden|politik|pemilu|resep|masak|puisi|cerpen|pantun|cuaca|ramalan|zodiak|horoskop|piala dunia)\b",
            r"\b(cara membuat aplikasi|kode python|script php|algoritma|pr matematika|sinopsis film|scraping website)\b",
        ]):
            return ("out_of_scope", 0.98, "regex_override_oos")

        if any(re.search(p, q) for p in [
            r"\b(bicara|berbicara|hubungkan|kontak|chat|telepon|whatsapp|\bwa\b)\b.*\b(admin|petugas|pic|sales|cs|customer service|manusia|staf)\b",
            r"\b(admin|petugas|pic)\b.*\b(cv\.?\s*wahana karya|langsung|bisa dihubungi)\b",
            r"^(minta|berapa)\s+(kontak|nomor|no)\s+(admin|pic|wa|whatsapp)\b",
        ]):
            return ("human_consultation", 0.97, "regex_override_human")

        if any(re.search(p, q) for p in [
            r"\b(tidak ada|belum ada|belum tercantum|di luar|luar)\b.*\b(katalog|etalase|daftar produk)\b",
            r"\b(request|pengadaan khusus|carikan barang lain|menyediakan produk lain|tayangkan produk baru)\b",
        ]):
            return ("non_catalog_product_request", 0.96, "regex_override_non_catalog")

        if re.search(r"\b(bandingkan|perbandingan|perbedaan|beda|\bvs\b|versus|dibanding|mana yang lebih)\b", q):
            return ("product_comparison", 0.95, "regex_override_comparison")

        if re.search(r"\b(harga|harganya|biaya|tarif|kisaran harga|berapa duit|nominal)\b", q) and not re.search(r"\b(rekomendasi|rekomendasikan|saran|cocok untuk)\b", q):
            return ("product_price", 0.95, "regex_override_price")

        if re.search(r"\b(stok|stoknya|stock|ready|ketersediaan|tersedia|masih ada|habis|kosong|bisa dipesan|bisa dibeli|tayang|turun tayang|diproduksi|kurasi)\b", q) and not re.search(r"\b(tampilkan|daftar|apa saja|katalog|lihat semua)\b", q):
            return ("product_availability", 0.94, "regex_override_availability")

        if re.search(r"\b(rekomendasi|rekomendasikan|saran|sarankan|cocok untuk|terbaik untuk|mending mana)\b", q):
            return ("product_recommendation", 0.94, "regex_override_recommendation")

        if re.search(r"\b(spesifikasi|spek|speknya|spec|prosesor|processor|kapasitas ram|\bram\b|\bssd\b|penyimpanan|layar|touchscreen|resolusi|duplex|fitur|ukuran|garansi|grafis|vga|gpu)\b", q) and not re.search(r"\b(tampilkan|daftar|apa saja|katalog)\b", q):
            return ("product_specification", 0.93, "regex_override_spec")

        if re.search(r"\b(tampilkan|daftar|katalog|carikan|cari produk|lihat produk|produk apa saja|ada produk|apa saja)\b", q):
            return ("product_catalog_search", 0.92, "regex_override_search")

        if any(re.search(p, q) for p in [
            r"^(halo|hai|hi|hello|selamat pagi|selamat siang|selamat sore|selamat malam|assalamualaikum|permisi)[!.,\s]*$",
            r"^(halo|hai|selamat pagi|selamat siang|selamat sore|selamat malam)[,\s]+(admin|kak|min|bot|catalog-?iq)[!.,?\s]*$",
        ]):
            return ("greeting", 0.98, "regex_override_greeting")

        return None

    def predict(self, query: str) -> Dict[str, Any]:
        override = self._apply_regex_overrides(query)
        if override is not None:
            return {"label": override[0], "confidence": round(float(override[1]), 4), "source": override[2]}
        if self.loaded_artifact is not None and hasattr(self.loaded_artifact, "predict_proba"):
            probs = self.loaded_artifact.predict_proba([query.lower()])[0]
            best_idx = int(np.argmax(probs))
            return {"label": str(self.loaded_artifact.classes_[best_idx]), "confidence": round(float(probs[best_idx]), 4), "source": "model_v7_artifact"}
        probs = self.clf.predict_proba(self.vectorizer.transform([query.lower()]))[0]
        best_idx = int(np.argmax(probs))
        return {"label": str(self.clf.classes_[best_idx]), "confidence": round(float(probs[best_idx]), 4), "source": "model_v7_baseline"}

# --- Sumber: Notebook In[6] ---
# ==============================================================================
# CELL 4: QUERY ATTRIBUTE EXTRACTOR & HYBRID RETRIEVER (PRODUCT MASTER V8)
# ==============================================================================
class PortableBM25:
    def __init__(self, corpus: List[List[str]], k1: float = 1.5, b: float = 0.75):
        self.k1 = k1
        self.b = b
        self.corpus_size = len(corpus)
        self.doc_freqs: List[Counter] = []
        self.idf: Dict[str, float] = {}
        self.doc_len = [len(doc) for doc in corpus]
        self.avgdl = (sum(self.doc_len) / self.corpus_size) if self.corpus_size > 0 else 0.0

        df_counts: Counter = Counter()
        for doc in corpus:
            freqs = Counter(doc)
            self.doc_freqs.append(freqs)
            for token in freqs.keys():
                df_counts[token] += 1

        for token, freq in df_counts.items():
            self.idf[token] = math.log(1.0 + (self.corpus_size - freq + 0.5) / (freq + 0.5))

    def get_scores(self, query_tokens: List[str]) -> np.ndarray:
        scores = np.zeros(self.corpus_size, dtype=float)
        if self.corpus_size == 0 or self.avgdl == 0:
            return scores
        for idx, freqs in enumerate(self.doc_freqs):
            dl = self.doc_len[idx]
            score = 0.0
            for tok in query_tokens:
                if tok not in freqs:
                    continue
                tf = freqs[tok]
                idf = self.idf.get(tok, 0.0)
                denom = tf + self.k1 * (1.0 - self.b + self.b * (dl / self.avgdl))
                score += idf * (tf * (self.k1 + 1.0)) / denom
            scores[idx] = score
        return scores


class QueryAttributeExtractorV8:
    TIPE_SYNONYMS = {
        "Laptop": ["laptop", "notebook", "ultrabook", "ideapad", "vivobook", "gaming k16", "k3605", "a1404va"],
        "PC AIO": ["pc aio", "all-in-one", "all in one", "aio", "komputer", "desktop", "ideacentre", "24iap7", "a100"],
        "Printer": ["printer", "cetak", "ecotank", "ink tank", "l6290", "l5290"],
        "Video Conference": ["video conference", "kamera konferensi", "conference camera", "meeting camera", "logitech group"],
        "Lensa Kamera": ["lensa", "lens", "kamera", "sony fe", "16-35mm"],
    }

    KNOWN_OUT_OF_CATALOG_TERMS = [
        "canon", "pixma", "hp ", "probook", "dell", "acer", "macbook", "iphone",
        "mikrotik", "cisco", "server rack", "scanner", "proyektor", "projector", "ups", "cctv", "monitor"
    ]

    def __init__(self, catalog_df: pd.DataFrame):
        self.catalog_df = catalog_df
        self.available_brands = sorted({b.strip().lower() for b in catalog_df["merek"].dropna().tolist() if b.strip()})

    @staticmethod
    def _parse_indo_currency(num_str: str, unit: str) -> int:
        num = float(num_str.replace(",", "."))
        unit = (unit or "").lower().strip()
        if unit in ["juta", "jt"] or num < 1000:
            return int(num * 1_000_000)
        if unit in ["ribu", "rb"]:
            return int(num * 1_000)
        return int(num)

    def extract(self, query: str) -> Dict[str, Any]:
        q = f" {query.lower().strip()} "
        attrs: Dict[str, Any] = {
            "tipe": None,
            "merek": None,
            "max_price": None,
            "min_price": None,
            "min_ram_gb": None,
            "min_storage_gb": None,
            "matched_product_ids": [],
            "has_unrecognized_hardware_request": False,
        }

        for tipe_name, kws in self.TIPE_SYNONYMS.items():
            if any(re.search(rf"\b{re.escape(kw)}\b", q) for kw in kws):
                attrs["tipe"] = tipe_name
                break

        for brand in self.available_brands:
            if re.search(rf"\b{re.escape(brand)}\b", q):
                orig = self.catalog_df.loc[self.catalog_df["merek"].str.lower() == brand, "merek"].iloc[0]
                attrs["merek"] = orig
                break

        m_range = re.search(
            r"(?:antara|kisaran|budget)?\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb)?\s*(?:sampai|hingga|s/d|-)\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb)",
            q
        )
        if m_range:
            u2 = m_range.group(4)
            u1 = m_range.group(2) or u2
            attrs["min_price"] = self._parse_indo_currency(m_range.group(1), u1)
            attrs["max_price"] = self._parse_indo_currency(m_range.group(3), u2)
        else:
            m_max = re.search(
                r"(?:dibawah|di bawah|kurang dari|maksimal|maks|under|<|<=|budget)\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb)?",
                q
            )
            if m_max:
                attrs["max_price"] = self._parse_indo_currency(m_max.group(1), m_max.group(2) or "")

            m_min = re.search(
                r"(?:diatas|di atas|lebih dari|minimal|min|>|>=)\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb)?",
                q
            )
            if m_min:
                attrs["min_price"] = self._parse_indo_currency(m_min.group(1), m_min.group(2) or "")

        m_ram = re.search(r"ram\s*(?:minimal|min|>=)?\s*(\d+)\s*gb", q)
        if m_ram:
            attrs["min_ram_gb"] = int(m_ram.group(1))

        m_ssd = re.search(r"(?:ssd|penyimpanan|storage)\s*(?:minimal|min|>=)?\s*(\d+)\s*(gb|tb)", q)
        if m_ssd:
            val = int(m_ssd.group(1))
            attrs["min_storage_gb"] = val * 1024 if m_ssd.group(2) == "tb" else val

        matched_ids: List[str] = []
        has_slim_5i = bool(re.search(r"\bslim\s*5i\b", q))
        has_slim_5_only = bool(re.search(r"\bslim\s*5\b", q)) and not has_slim_5i

        for _, row in self.catalog_df.iterrows():
            pid = str(row["product_id"]).strip()
            pid_l = pid.lower()
            model_l = str(row["model"]).lower().strip()

            if re.search(rf"\b{re.escape(pid_l)}\b", q):
                matched_ids.append(pid)
                continue

            if pid == "WK-001":
                if has_slim_5_only or "touchscreen" in q:
                    matched_ids.append(pid)
                continue
            if pid == "WK-002":
                if has_slim_5i:
                    matched_ids.append(pid)
                continue

            if model_l and model_l != "pc aio (model belum dikonfirmasi)":
                if re.search(rf"\b{re.escape(model_l)}\b", q):
                    matched_ids.append(pid)
                    continue
                model_parts = [p for p in re.split(r"[\s/()]+", model_l) if len(p) >= 4]
                if any(
                    re.search(rf"\b{re.escape(part)}\b", q)
                    for part in model_parts
                    if any(c.isdigit() for c in part) or part in {"group", "vivobook", "ecotank"}
                ):
                    matched_ids.append(pid)

            if pid == "WK-004" and ("12450h" in q or ("aio" in q and "i5" in q) or ("aio" in q and "dvd" in q)):
                matched_ids.append(pid)

        attrs["matched_product_ids"] = list(dict.fromkeys(matched_ids))

        if not attrs["matched_product_ids"] and any(term in q for term in self.KNOWN_OUT_OF_CATALOG_TERMS):
            attrs["has_unrecognized_hardware_request"] = True

        return attrs


class CatalogHybridRetrieverV8:
    def __init__(self, catalog_df: pd.DataFrame, embedding_model_name: str, min_relevance_score: float = 0.28):
        self.catalog_df = catalog_df.reset_index(drop=True)
        self.extractor = QueryAttributeExtractorV8(self.catalog_df)
        self.min_relevance_score = min_relevance_score
        self.docs = self.catalog_df["search_index_text"].tolist()

        tokenized_corpus = [self._tokenize(doc) for doc in self.docs]
        try:
            from rank_bm25 import BM25Okapi
            self.bm25 = BM25Okapi(tokenized_corpus)
            self.bm25_backend = "rank_bm25.BM25Okapi"
        except Exception:
            self.bm25 = PortableBM25(tokenized_corpus)
            self.bm25_backend = "PortableBM25"

        self.st_model = None
        self.tfidf = TfidfVectorizer(ngram_range=(1, 2))
        self.tfidf_matrix = self.tfidf.fit_transform(self.docs)
        try:
            from sentence_transformers import SentenceTransformer
            self.st_model = SentenceTransformer(embedding_model_name)
            self.doc_embeddings = self.st_model.encode(self.docs, normalize_embeddings=True)
            self.dense_backend = f"SentenceTransformer ({embedding_model_name})"
        except Exception:
            n_comp = min(10, max(2, len(self.docs) - 1))
            self.svd = TruncatedSVD(n_components=n_comp, random_state=42)
            self.doc_embeddings = self.svd.fit_transform(self.tfidf_matrix)
            norms = np.linalg.norm(self.doc_embeddings, axis=1, keepdims=True) + 1e-9
            self.doc_embeddings = self.doc_embeddings / norms
            self.dense_backend = "TF-IDF + TruncatedSVD"

    @staticmethod
    def _tokenize(text: str) -> List[str]:
        return re.findall(r"[a-z0-9]+", text.lower())

    def _compute_dense_scores(self, query: str) -> np.ndarray:
        if self.st_model is not None:
            q_emb = self.st_model.encode([query], normalize_embeddings=True)
            scores = np.dot(self.doc_embeddings, q_emb[0])
        else:
            q_vec = self.tfidf.transform([query])
            q_emb = self.svd.transform(q_vec)
            q_emb = q_emb / (np.linalg.norm(q_emb, axis=1, keepdims=True) + 1e-9)
            scores = np.dot(self.doc_embeddings, q_emb[0])
        return np.clip((scores + 1.0) / 2.0, 0.0, 1.0)

    def retrieve(
        self,
        query: str,
        intent: str = "product_catalog_search",
        top_k: int = 5,
        only_tayang: bool = False,
        session_product_ids: Optional[List[str]] = None,
    ) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        attrs = self.extractor.extract(query)

        used_session_context = False
        if not attrs["matched_product_ids"] and session_product_ids:
            referential_cue = re.search(
                r"\b(ini|tersebut|tadi|nya|stoknya|harganya|speknya|spesifikasinya|kedua produk|keduanya|yang pertama|yang kedua)\b",
                query.lower()
            )
            if referential_cue and not attrs["tipe"] and not attrs["merek"]:
                attrs["matched_product_ids"] = list(session_product_ids)
                used_session_context = True
        attrs["used_session_context"] = used_session_context

        if attrs["has_unrecognized_hardware_request"]:
            return [], attrs

        bm25_raw = np.array(self.bm25.get_scores(self._tokenize(query)), dtype=float)
        bm25_norm = bm25_raw / (bm25_raw.max() + 1e-9) if bm25_raw.max() > 0 else np.zeros_like(bm25_raw)
        dense_norm = self._compute_dense_scores(query)

        has_explicit_ids = len(attrs["matched_product_ids"]) > 0
        strict_explicit_only = has_explicit_ids and intent in {
            "product_specification",
            "product_price",
            "product_availability",
            "product_comparison",
        }

        has_any_structured_filter = any([
            attrs["tipe"] is not None,
            attrs["merek"] is not None,
            attrs["max_price"] is not None,
            attrs["min_price"] is not None,
            attrs["min_ram_gb"] is not None,
            attrs["min_storage_gb"] is not None,
            has_explicit_ids,
        ])

        results = []
        for idx, row in self.catalog_df.iterrows():
            pid = row["product_id"]
            is_explicit_match = pid in attrs["matched_product_ids"]

            if strict_explicit_only and not is_explicit_match:
                continue

            if only_tayang and row["availability_policy"] != "active_tayang":
                continue

            if intent == "product_recommendation" and not is_explicit_match:
                if not row["is_orderable_or_procurable"]:
                    continue

            if not is_explicit_match:
                if attrs["tipe"] and row["tipe"].lower() != attrs["tipe"].lower():
                    continue
                if attrs["merek"] and row["merek"].lower() != attrs["merek"].lower():
                    continue
                if attrs["max_price"] is not None and row["harga_rp"] > attrs["max_price"]:
                    continue
                if attrs["min_price"] is not None and row["harga_rp"] < attrs["min_price"]:
                    continue
                if attrs["min_ram_gb"] is not None and row["ram_gb"] < attrs["min_ram_gb"]:
                    continue
                if attrs["min_storage_gb"] is not None and row["storage_gb"] < attrs["min_storage_gb"]:
                    continue

            attr_boost = 0.0
            if is_explicit_match:
                attr_boost += 0.55
            if attrs["tipe"] and row["tipe"].lower() == attrs["tipe"].lower():
                attr_boost += 0.15
            if attrs["merek"] and row["merek"].lower() == attrs["merek"].lower():
                attr_boost += 0.15

            final_score = (0.35 * bm25_norm[idx]) + (0.35 * dense_norm[idx]) + attr_boost

            if row["availability_policy"] == "active_tayang":
                final_score += 0.05
            elif not row["is_orderable_or_procurable"] and not is_explicit_match:
                final_score -= 0.15

            if not has_any_structured_filter and final_score < self.min_relevance_score:
                continue

            item = row.to_dict()
            item["relevance_score"] = round(float(max(0.0, min(1.0, final_score))), 4)
            results.append(item)

        results.sort(key=lambda x: x["relevance_score"], reverse=True)
        return results[:top_k], attrs

# --- Sumber: Notebook In[7] ---
# ==============================================================================
# CELL 5: GROUNDED RESPONSE GENERATOR (PATUH ATURAN V8) & CORE RAG PIPELINE
# ==============================================================================
class CatalogGroundedGeneratorV8:
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.gemini_client = None
        if config.get("gemini_api_key"):
            try:
                from google import genai
                self.gemini_client = genai.Client(api_key=config["gemini_api_key"])
            except Exception as e:
                logger.warning(f"Gagal inisialisasi Gemini Client, memakai Deterministic Grounded Generator: {e}")

    @staticmethod
    def _format_rupiah(amount: int) -> str:
        return f"Rp{amount:,.0f}".replace(",", ".")

    @staticmethod
    def _describe_v8_availability(p: Dict[str, Any]) -> str:
        policy = p.get("availability_policy", "")
        status_et = p.get("status_etalase_23nov2026", "")
        stok = p.get("stok", 0)
        pid = p.get("product_id", "")

        if policy == "active_tayang":
            return f"Status etalase: **{status_et}** (tersedia aktif) | Stok tercatat: **{stok} unit**."
        if policy == "unlisted_on_demand":
            return (
                f"Status etalase: **{status_et}** (Stok tercatat: {stok} unit). "
                "Sesuai ketentuan etalase CV. Wahana Karya, status *Tidak Tayang* bukan berarti produk tidak diproduksi atau tidak bisa dijual—"
                "unit **masih dapat disediakan sesuai permintaan pembeli** (ketersediaan dan harga final dikonfirmasi melalui PIC)."
            )
        if policy == "discontinued":
            if pid == "WK-006":
                return (
                    f"Status etalase: **{status_et}** (Stok tercatat: {stok} unit). "
                    "**Produk ini sudah tidak diproduksi lagi** sehingga tidak dapat ditayangkan kembali atas permintaan pelanggan; "
                    "namun pemilik usaha / PIC dapat membantu mencarikan produk pengganti dengan spesifikasi yang setara."
                )
            return (
                f"Status etalase: **{status_et}** (Stok tercatat: {stok} unit). "
                "**Produk ini sudah tidak diproduksi lagi oleh produsen**, sehingga spesifikasi resmi tidak lagi diterbitkan. "
                "Silakan hubungi PIC untuk rekomendasi alternatif produk yang tersedia."
            )
        if policy == "discontinued_or_rejected":
            return (
                f"Status etalase: **{status_et}** (Stok tercatat: {stok} unit). "
                "Produk ini berstatus kurasi ditolak dan **sudah tidak dijual lagi**; silakan konfirmasi ke PIC jika membutuhkan alternatif."
            )
        return f"Status etalase: **{status_et}** | Stok: {stok} unit (perlu konfirmasi PIC)."

    def _build_deterministic_grounded_answer(
        self,
        query: str,
        intent: str,
        products: List[Dict[str, Any]],
    ) -> str:
        pic_info = self.config["pic_contact_info"]

        if intent == "greeting":
            return (
                "Halo! Selamat datang di asisten katalog **Catalog-IQ CV. Wahana Karya**. "
                "Saya siap membantu Anda mengecek informasi produk, spesifikasi terverifikasi, harga, "
                "status ketersediaan di etalase, perbandingan produk, maupun rekomendasi perangkat sesuai kebutuhan Anda. Ada yang bisa saya bantu?"
            )

        if intent == "out_of_scope":
            return (
                "Maaf, pertanyaan tersebut berada di luar cakupan layanan asisten katalog **CV. Wahana Karya**. "
                "Saya hanya dapat membantu informasi seputar katalog produk, spesifikasi teknis, harga, serta ketersediaan pengadaan kami."
            )

        if intent == "human_consultation":
            return (
                "Tentu, Anda dapat berkonsultasi langsung dengan petugas / PIC **CV. Wahana Karya** melalui:\n"
                f"- **Kontak Resmi:** {pic_info}\n"
                "Silakan sampaikan kode/nama produk atau kebutuhan pengadaan Anda."
            )

        if intent == "non_catalog_product_request" or not products:
            return (
                "Mohon maaf, produk yang Anda cari saat ini **tidak tercantum dalam daftar etalase katalog** yang tersedia. "
                "Namun sesuai kebijakan **CV. Wahana Karya**, barang di luar etalase tetap dapat diajukan (*request*) selama sesuai dengan izin usaha/NIB perusahaan.\n\n"
                f"Silakan hubungi langsung **{pic_info}** agar unit yang Anda butuhkan dapat dikonfirmasi dan ditayangkan."
            )

        if intent == "product_price":
            lines = ["Berikut informasi harga produk berdasarkan data katalog **CV. Wahana Karya**:"]
            for p in products[:3]:
                lines.append(
                    f"- **{p['nama_produk']}** (`{p['product_id']}`): **{self._format_rupiah(p['harga_rp'])}** ({p['pajak']})\n"
                    f"  - {self._describe_v8_availability(p)}"
                )
            return "\n".join(lines)

        if intent == "product_availability":
            lines = ["Berikut informasi status etalase dan ketersediaan produk di **CV. Wahana Karya**:"]
            for p in products[:5]:
                lines.append(
                    f"- **{p['nama_produk']}** (`{p['product_id']}`) — Harga katalog: {self._format_rupiah(p['harga_rp'])} ({p['pajak']})\n"
                    f"  - {self._describe_v8_availability(p)}"
                )
            return "\n".join(lines)

        if intent == "product_specification":
            p = products[0]
            lines = [
                f"Berikut spesifikasi terverifikasi **{p['nama_produk']}** (`{p['product_id']}`):",
                f"- **Merek / Tipe / Model:** {p['merek']} | {p['tipe']} | {p['model']}",
                f"- **Spesifikasi Terverifikasi:** {p['spesifikasi_lengkap']}",
                f"- **Harga Katalog:** {self._format_rupiah(p['harga_rp'])} ({p['pajak']})",
                f"- **Ketersediaan:** {self._describe_v8_availability(p)}",
                f"- **Tingkat Verifikasi Data:** {p['tingkat_verifikasi']}",
            ]
            if p.get("spesifikasi_kosong"):
                lines.append(f"- **Atribut Belum Tercantum di Katalog:** `{p['spesifikasi_kosong']}` (belum dikonfirmasi, tidak diasumsikan).")
            if p.get("spesifikasi_dugaan_belum_pasti"):
                lines.append(
                    f"- **Catatan Spesifikasi Dugaan (Belum Pasti):** {p['spesifikasi_dugaan_belum_pasti']}"
                )
            if p["product_id"] == "WK-006":
                lines.append(
                    "- **Klarifikasi Penting Prosesor:** Nama katalog masih menulis `i5-13420H`, namun berdasarkan konfirmasi pemilik usaha (11 Des 2026), prosesor unit sebenarnya adalah **Intel Core i3 (seri belum diketahui)**."
                )
            return "\n".join(lines)

        if intent == "product_comparison":
            if len(products) >= 2:
                p1, p2 = products[0], products[1]
                return (
                    f"Berikut perbandingan antara **{p1['nama_produk']}** dan **{p2['nama_produk']}**:\n\n"
                    f"1. **{p1['nama_produk']}** (`{p1['product_id']}`)\n"
                    f"   - Harga: **{self._format_rupiah(p1['harga_rp'])}** ({p1['pajak']})\n"
                    f"   - Spesifikasi Terverifikasi: {p1['spesifikasi_lengkap']}\n"
                    f"   - {self._describe_v8_availability(p1)}\n\n"
                    f"2. **{p2['nama_produk']}** (`{p2['product_id']}`)\n"
                    f"   - Harga: **{self._format_rupiah(p2['harga_rp'])}** ({p2['pajak']})\n"
                    f"   - Spesifikasi Terverifikasi: {p2['spesifikasi_lengkap']}\n"
                    f"   - {self._describe_v8_availability(p2)}"
                )
            else:
                p1 = products[0]
                return (
                    f"Hanya satu produk pembanding yang ditemukan dalam katalog saat ini, yaitu **{p1['nama_produk']}** (`{p1['product_id']}`):\n"
                    f"- Harga: **{self._format_rupiah(p1['harga_rp'])}** ({p1['pajak']})\n"
                    f"- Spesifikasi Terverifikasi: {p1['spesifikasi_lengkap']}\n"
                    f"- {self._describe_v8_availability(p1)}\n\n"
                    f"Produk pembanding lainnya belum ditemukan di katalog. Silakan hubungi **{pic_info}** untuk konfirmasi unit pembanding."
                )

        header = (
            "Berikut rekomendasi produk dari katalog **CV. Wahana Karya** yang sesuai dengan kebutuhan Anda:"
            if intent == "product_recommendation"
            else "Berikut produk yang ditemukan dalam katalog **CV. Wahana Karya**:"
        )
        lines = [header]
        for idx, p in enumerate(products, start=1):
            lines.append(
                f"{idx}. **{p['nama_produk']}** (`{p['product_id']}`) — **{self._format_rupiah(p['harga_rp'])}** ({p['pajak']})\n"
                f"   - Spesifikasi: {p['spesifikasi_lengkap']}\n"
                f"   - {self._describe_v8_availability(p)}"
            )
        return "\n".join(lines)

    def generate(self, query: str, intent: str, products: List[Dict[str, Any]]) -> str:
        if (
            self.gemini_client is None
            or intent in ["greeting", "out_of_scope", "human_consultation", "non_catalog_product_request"]
            or not products
        ):
            return self._build_deterministic_grounded_answer(query, intent, products)

        context_blocks = []
        for p in products:
            context_blocks.append(
                f"- ID: {p['product_id']} | Nama: {p['nama_produk']} | Merek: {p['merek']} | Tipe: {p['tipe']} | Model: {p['model']} | "
                f"Harga: {self._format_rupiah(p['harga_rp'])} ({p['pajak']}) | Stok: {p['stok']} | "
                f"Status Etalase: {p['status_etalase_23nov2026']} | Kebijakan Status v8: {p['availability_policy']} | "
                f"Spesifikasi Terverifikasi: {p['spesifikasi_lengkap']} | "
                f"Spesifikasi Kosong: {p['spesifikasi_kosong'] or '-'} | "
                f"Spesifikasi Dugaan (Belum Pasti): {p['spesifikasi_dugaan_belum_pasti'] or '-'} | "
                f"Verifikasi: {p['tingkat_verifikasi']} | Catatan: {p['catatan']}"
            )

        system_instruction = (
            "Anda adalah Catalog-IQ, asisten katalog resmi CV. Wahana Karya. "
            "Jawablah dalam Bahasa Indonesia yang ringkas, akurat, dan sopan HANYA berdasarkan konteks produk yang diberikan. "
            "ATURAN WAJIB (v8):\n"
            "1. DILARANG mengarang spesifikasi di luar 'Spesifikasi Terverifikasi'. Jika suatu atribut ada di 'Spesifikasi Kosong', nyatakan belum tercantum.\n"
            "2. Jika 'Spesifikasi Dugaan (Belum Pasti)' terisi, pisahkan secara eksplisit sebagai catatan belum pasti / perlu konfirmasi.\n"
            "3. Aturan Status Etalase: 'Tayang' = tampil aktif & tersedia; 'Tidak Tayang (Turun Tayang)' = masih tercantum di etalase sehingga TETAP DAPAT disediakan sesuai permintaan pembeli (konfirmasi ketersediaan & harga final via PIC); "
            "'discontinued' (WK-005/WK-006) = sudah tidak diproduksi lagi (untuk WK-006 prosesor sebenarnya Core i3 meski nama katalog menulis i5-13420H, dan pemilik usaha dapat mencarikan pengganti berspesifikasi sama); 'Kurasi Ditolak' (WK-008) = sudah tidak dijual lagi.\n"
            "4. Jangan pernah menyebut angka total produk katalog secara tetap."
        )
        prompt = (
            f"Intent Terdeteksi: {intent}\n"
            f"Pertanyaan Pengguna: {query}\n\n"
            f"Konteks Produk Katalog:\n" + "\n".join(context_blocks)
        )
        try:
            resp = self.gemini_client.models.generate_content(
                model=self.config["gemini_model_name"],
                contents=prompt,
                config={"system_instruction": system_instruction, "temperature": 0.1},
            )
            if resp and resp.text:
                return resp.text.strip()
        except Exception as e:
            logger.warning(f"Gemini API error, fallback ke template grounded: {e}")

        return self._build_deterministic_grounded_answer(query, intent, products)


class CatalogCoreRAGPipeline:
    def __init__(
        self,
        catalog_df: pd.DataFrame,
        intent_classifier: CatalogIntentClassifierV7,
        retriever: CatalogHybridRetrieverV8,
        generator: CatalogGroundedGeneratorV8,
        config: Dict[str, Any],
    ):
        self.catalog_df = catalog_df
        self.intent_classifier = intent_classifier
        self.retriever = retriever
        self.generator = generator
        self.config = config
        self.session_memory: Dict[str, List[str]] = {}

    def clear_session(self, session_id: str) -> None:
        self.session_memory.pop(session_id, None)

    def run(
        self,
        query: str,
        session_id: Optional[str] = None,
        top_k: int = 5,
        only_tayang: bool = False,
        include_debug: bool = False,
    ) -> Dict[str, Any]:
        start_time = time.perf_counter()
        req_id = f"req-{uuid.uuid4().hex[:12]}"
        sess_id = session_id or f"sess-{uuid.uuid4().hex[:10]}"

        intent_res = self.intent_classifier.predict(query)
        intent_label = intent_res["label"]

        non_retrieval_intents = {"greeting", "out_of_scope", "human_consultation"}
        retrieved_products: List[Dict[str, Any]] = []
        extracted_attrs: Dict[str, Any] = {}

        if intent_label not in non_retrieval_intents:
            prev_pids = self.session_memory.get(sess_id, [])
            retrieved_products, extracted_attrs = self.retriever.retrieve(
                query=query,
                intent=intent_label,
                top_k=top_k,
                only_tayang=only_tayang,
                session_product_ids=prev_pids,
            )
            if not retrieved_products and intent_label in {
                "product_catalog_search",
                "product_specification",
                "product_price",
                "product_availability",
                "product_recommendation",
            }:
                intent_label = "non_catalog_product_request"
                intent_res["label"] = intent_label
                intent_res["source"] += "+zero_match_escalation"

        if retrieved_products:
            self.session_memory[sess_id] = [p["product_id"] for p in retrieved_products[:5]]

        answer_text = self.generator.generate(query, intent_label, retrieved_products)

        action_map = {
            "greeting": "greeting_reply",
            "out_of_scope": "out_of_scope_guardrail",
            "human_consultation": "handoff_to_pic",
            "non_catalog_product_request": "request_non_catalog_pic",
        }
        action = action_map.get(intent_label, "answer_with_catalog")
        guardrail_triggered = intent_label in {"out_of_scope", "human_consultation", "non_catalog_product_request"}
        handoff_pic = intent_label in {"human_consultation", "non_catalog_product_request"}

        formatted_products = [
            {
                "product_id": p["product_id"],
                "nama_produk": p["nama_produk"],
                "merek": p["merek"],
                "tipe": p["tipe"],
                "model": p["model"],
                "harga_rp": int(p["harga_rp"]),
                "pajak": p["pajak"],
                "stok": int(p["stok"]),
                "status_etalase": p["status_etalase_23nov2026"],
                "availability_policy": p["availability_policy"],
                "perlu_cek_status": bool(p["perlu_cek_status"]),
                "tingkat_verifikasi": p["tingkat_verifikasi"],
                "spesifikasi_lengkap": p["spesifikasi_lengkap"],
                "relevance_score": float(p["relevance_score"]),
            }
            for p in retrieved_products
        ]

        latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
        matched_ids = [p["product_id"] for p in formatted_products]

        response = {
            "status": "success",
            "request_id": req_id,
            "session_id": sess_id,
            "timestamp": datetime.now(WITA_TZ).isoformat(),
            "intent": intent_res,
            "action": action,
            "answer": answer_text,
            "products": formatted_products,
            "guardrail": {
                "triggered": guardrail_triggered,
                "reason": intent_label if guardrail_triggered else None,
                "handoff_pic": handoff_pic,
                "pic_contact": self.config["pic_contact_info"] if handoff_pic else None,
            },
            "meta": {
                "latency_ms": latency_ms,
                "model_version": f"Catalog-IQ-RAG-{self.config['rag_version']}-Intent-{self.config['intent_version']}",
                "search_log_payload": {
                    "query_text": query,
                    "detected_intent": intent_label,
                    "intent_confidence": intent_res["confidence"],
                    "matched_product_ids": matched_ids,
                    "result_count": len(formatted_products),
                    "is_zero_result": len(formatted_products) == 0 and intent_label not in non_retrieval_intents,
                },
            },
        }
        if include_debug:
            response["debug"] = {
                "extracted_attributes": extracted_attrs,
                "bm25_backend": self.retriever.bm25_backend,
                "dense_backend": self.retriever.dense_backend,
            }
        return response

intent_clf = CatalogIntentClassifierV7(CONFIG["intent_model_artifact"])
retriever = CatalogHybridRetrieverV8(catalog_df, CONFIG["embedding_model_name"], CONFIG["min_relevance_score"])
generator = CatalogGroundedGeneratorV8(CONFIG)
rag = CatalogCoreRAGPipeline(catalog_df, intent_clf, retriever, generator, CONFIG)
print(f"Core RAG Pipeline v4.0 siap | BM25: {retriever.bm25_backend} | Dense: {retriever.dense_backend}")


# ==============================================================================
# ADAPTER PRODUKSI & API CONTRACT V1.3
# ==============================================================================
import functools
import math
import pandas as pd

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

VALID_INTENTS_V13 = {
    "greeting",
    "product_catalog_search",
    "product_specification",
    "product_comparison",
    "product_recommendation",
    "product_price",
    "product_availability",
    "human_consultation",
    "non_catalog_product_request",
    "out_of_scope",
}

POLICY_ONLY_INTENTS = {
    "greeting",
    "human_consultation",
    "non_catalog_product_request",
    "out_of_scope",
}

ALT_PATTERN = re.compile(
    r"\b(alternatif|pengganti|gantinya|selain|opsi lain|produk lain|aio lain|laptop lain)\b",
    re.I,
)

STRICT_STATUS_RULE = """
[ATURAN WAJIB STATUS ETALASE & PRODUKSI - PATUHI 100%]
1. Jika produk berstatus 'Tidak Tayang (Turun Tayang)' DAN MASIH DIPRODUKSI (bukan discontinued, bukan kurasi ditolak):
   -> Jelaskan bahwa unit MASIH DAPAT disediakan/dipesan sesuai permintaan pembeli (ketersediaan dan harga final dikonfirmasi melalui PIC).
2. Jika produk berstatus 'Discontinued' (sudah tidak diproduksi lagi, seperti WK-005 dan WK-006) atau 'Kurasi Ditolak' (WK-008):
   -> DILARANG KERAS mengatakan produk masih dapat disediakan atau dipesan kembali.
   -> Tegaskan bahwa produk SUDAH TIDAK DIPRODUKSI / TIDAK DIJUAL LAGI sehingga tidak dapat ditayangkan kembali; PIC hanya dapat membantu mencarikan produk pengganti/alternatif yang setara.
3. Jangan pernah menggabungkan kedua aturan di atas dalam satu produk.
""".strip()


def _is_unavailable_forever(prod: dict) -> bool:
    status_text = " ".join(str(v) for v in prod.values()).lower()
    return (
        "tidak diproduksi lagi" in status_text
        or "discontinued" in status_text
        or "kurasi ditolak" in status_text
    )


def _clean_json_val(val, default=None):
    if val is None:
        return default
    if isinstance(val, float) and (math.isnan(val) or math.isinf(val)):
        return default
    try:
        if pd.isna(val):
            return default
    except (TypeError, ValueError):
        pass
    return val


class CatalogIQService:
    """Wrapper layanan siap-produksi untuk Core RAG v4.0 + API Contract v1.3."""

    def __init__(self, pipeline_obj):
        self.rag = pipeline_obj
        self.rag.generator.config["gemini_model_name"] = os.getenv(
            "GEMINI_MODEL_NAME", "gemini-3.5-flash-lite"
        )
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if api_key:
            from google import genai
            self.rag.generator.config["gemini_api_key"] = api_key
            self.rag.generator.gemini_client = genai.Client(api_key=api_key)

        self._patch_gemini_client()
        self._patch_retriever_alternatives()

    def _patch_gemini_client(self):
        client = getattr(self.rag.generator, "gemini_client", None)
        if client is None or getattr(client.models, "_patched_v13", False):
            return
        orig_generate = client.models.generate_content

        @functools.wraps(orig_generate)
        def patched_generate(*args, **kwargs):
            if "contents" in kwargs and isinstance(kwargs["contents"], str):
                kwargs["contents"] = f"{STRICT_STATUS_RULE}\n\n{kwargs['contents']}"
            elif len(args) >= 2 and isinstance(args[1], str):
                args = (args[0], f"{STRICT_STATUS_RULE}\n\n{args[1]}") + args[2:]

            last_err = None
            for attempt in range(2):
                try:
                    resp = orig_generate(*args, **kwargs)
                    self.rag.generator._last_llm_mode = "live"
                    return resp
                except Exception as exc:
                    last_err = exc
                    err_str = str(exc)
                    if ("503" in err_str or "UNAVAILABLE" in err_str or "429" in err_str) and attempt == 0:
                        time.sleep(2.5)
                        continue
                    self.rag.generator._last_llm_mode = "fallback"
                    raise last_err
            self.rag.generator._last_llm_mode = "fallback"
            raise last_err

        client.models.generate_content = patched_generate
        client.models._patched_v13 = True

    def _patch_retriever_alternatives(self):
        if getattr(self.rag.retriever, "_alt_patched", False):
            return
        base_retrieve = getattr(self.rag.retriever.retrieve, "__wrapped__", self.rag.retriever.retrieve)
        catalog_items = self.rag.retriever.catalog_df.to_dict(orient="records")

        @functools.wraps(base_retrieve)
        def patched_retrieve(*args, **kwargs):
            res = base_retrieve(*args, **kwargs)
            if res is None:
                return []
            query_text = kwargs.get("query") or (args[0] if args and isinstance(args[0], str) else "")

            if isinstance(res, tuple):
                prods = list(res[0])
            elif isinstance(res, dict) and "products" in res:
                prods = list(res["products"])
            else:
                prods = list(res)

            if ALT_PATTERN.search(query_text) and any(_is_unavailable_forever(p) for p in prods):
                target_types = {str(p.get("tipe", "")).strip() for p in prods if p.get("tipe")}
                existing_ids = {p.get("product_id") for p in prods}
                for item in catalog_items:
                    if (
                        str(item.get("tipe", "")).strip() in target_types
                        and item.get("product_id") not in existing_ids
                        and not _is_unavailable_forever(item)
                    ):
                        alt_copy = dict(item)
                        alt_copy["relevance_score"] = 0.50
                        prods.append(alt_copy)
                        existing_ids.add(item.get("product_id"))

            if isinstance(res, tuple):
                return (prods, *res[1:])
            if isinstance(res, dict) and "products" in res:
                updated = dict(res)
                updated["products"] = prods
                return updated
            return prods

        self.rag.retriever.retrieve = patched_retrieve
        self.rag.retriever._alt_patched = True

    def _format_product_summary(self, row: dict) -> dict:
        pid = str(_clean_json_val(row.get("product_id"), ""))
        status_str = str(_clean_json_val(row.get("status_etalase_23nov2026"), ""))
        is_tayang = bool(_clean_json_val(row.get("is_tayang"), status_str.strip().lower() == "tayang"))
        raw_flags = _clean_json_val(row.get("guardrail_flags"), [])
        if isinstance(raw_flags, str):
            flags = [raw_flags] if raw_flags.strip() else []
        elif isinstance(raw_flags, list):
            flags = [str(x) for x in raw_flags if x is not None]
        else:
            flags = []
        return {
            "doc_id": str(_clean_json_val(row.get("doc_id"), f"doc_{pid.lower()}")),
            "product_id": pid,
            "nama_produk": str(_clean_json_val(row.get("nama_produk"), "")),
            "merek": str(_clean_json_val(row.get("merek"), "")),
            "tipe": str(_clean_json_val(row.get("tipe"), "")),
            "harga_rp": int(_clean_json_val(row.get("harga_rp"), 0)),
            "stok": int(_clean_json_val(row.get("stok"), 0)),
            "status_etalase_23nov2026": status_str,
            "is_tayang": is_tayang,
            "perlu_cek_status": bool(_clean_json_val(row.get("perlu_cek_status"), not is_tayang)),
            "guardrail_flags": flags,
        }

    def list_products(self, only_tayang: bool = False) -> dict:
        records = self.rag.retriever.catalog_df.to_dict(orient="records")
        items = [self._format_product_summary(r) for r in records]
        if only_tayang:
            items = [p for p in items if p["is_tayang"]]
        return {"total": len(items), "products": items}

    def get_product_detail(self, product_id: str) -> dict | None:
        df = self.rag.retriever.catalog_df
        matched = df[df["product_id"].str.upper() == product_id.strip().upper()]
        if matched.empty:
            return None
        row = matched.iloc[0].to_dict()
        detail = self._format_product_summary(row)
        detail.update({
            "spesifikasi_terverifikasi": _clean_json_val(
                row.get("spesifikasi_terverifikasi", row.get("spesifikasi_lengkap")), {}
            ),
            "spesifikasi_kosong": _clean_json_val(row.get("spesifikasi_kosong"), []),
            "sumber_spesifikasi": str(_clean_json_val(row.get("sumber_spesifikasi"), "")),
            "tingkat_verifikasi": str(_clean_json_val(row.get("tingkat_verifikasi"), "")),
            "catatan": str(_clean_json_val(row.get("catatan", row.get("catatan_dugaan")), "")),
        })
        return detail

    def health_status(self) -> dict:
        df = self.rag.retriever.catalog_df
        xlsx_count = int(len(df))
        jsonl_path = "product_master_v8.jsonl"
        has_jsonl = os.path.exists(jsonl_path)
        jsonl_count = sum(1 for _ in open(jsonl_path, encoding="utf-8")) if has_jsonl else xlsx_count
        has_gemini = getattr(self.rag.generator, "gemini_client", None) is not None
        has_classifier = (
            getattr(self.rag, "intent_classifier", None) is not None
            or getattr(self.rag, "classifier", None) is not None
        )
        return {
            "status": "ok",
            "products": xlsx_count,
            "vectors": int(len(self.rag.retriever.docs)),
            "intent_model_loaded": has_classifier,
            "llm_mode": "live" if has_gemini else "fallback",
            "source_mode": "JSONL + XLSX" if has_jsonl else "XLSX",
            "product_master_sync": {
                "jsonl_count": jsonl_count,
                "xlsx_count": xlsx_count,
                "is_synced": jsonl_count == xlsx_count,
                "mismatch_count": abs(jsonl_count - xlsx_count),
            },
        }

    def chat(self, query: str, intent: str | None = None, top_k: int = 3) -> dict:
        clean_query = query.strip()
        self.rag.generator._last_llm_mode = "fallback"
        warnings = []

        raw = self.rag.run(
            query=clean_query,
            session_id=f"stateless-{time.time_ns()}",
            include_debug=True,
        )

        final_intent = intent if intent is not None else raw["intent"]["label"]
        intent_source = "explicit" if intent is not None else "classifier"

        products = raw.get("products", [])[:top_k]
        retrieved_products = []
        for p in products:
            raw_flags = _clean_json_val(p.get("guardrail_flags"), [])
            if isinstance(raw_flags, str):
                clean_flags = [raw_flags] if raw_flags.strip() else []
            elif isinstance(raw_flags, list):
                clean_flags = [str(x) for x in raw_flags if x is not None]
            else:
                clean_flags = []
            retrieved_products.append({
                "product_id": str(p["product_id"]),
                "score": round(float(_clean_json_val(p.get("relevance_score", p.get("score", 0.0)), 0.0)), 6),
                "flags": clean_flags,
            })

        if final_intent in POLICY_ONLY_INTENTS:
            llm_mode = "deterministic_policy"
        else:
            llm_mode = getattr(self.rag.generator, "_last_llm_mode", "fallback")
            if llm_mode == "fallback" and getattr(self.rag.generator, "gemini_client", None) is not None:
                warnings.append("Gemini API sedang sibuk/tidak tersedia; menggunakan template grounded.")

        escalate = final_intent in {"human_consultation", "non_catalog_product_request"}
        guardrail_blocked = final_intent == "out_of_scope"
        guardrail_reason = (
            "Pertanyaan di luar cakupan katalog produk CV. Wahana Karya."
            if guardrail_blocked
            else None
        )

        return {
            "query": clean_query,
            "intent": final_intent,
            "intent_source": intent_source,
            "llm_mode": llm_mode,
            "guardrail_blocked": guardrail_blocked,
            "guardrail_reason": guardrail_reason,
            "escalate_to_pic": escalate,
            "retrieved_products": retrieved_products,
            "warnings": warnings,
            "answer": raw["answer"],
        }


def build_service() -> CatalogIQService:
    return CatalogIQService(rag)
