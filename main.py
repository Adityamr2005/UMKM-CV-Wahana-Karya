import os
from contextlib import asynccontextmanager
from typing import Any, List, Literal, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field, field_validator

from rag_engine import CatalogIQService, build_service

SERVICE_NAME = "Catalog-IQ AI Service"
SERVICE_VERSION = "1.3.0"

IntentLabel = Literal[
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
]


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    query: str = Field(..., min_length=1, max_length=2000)
    intent: Optional[IntentLabel] = None
    top_k: int = Field(default=3, ge=1, le=11)

    @field_validator("query")
    @classmethod
    def validate_non_blank_query(cls, v: str) -> str:
        trimmed = v.strip()
        if not trimmed:
            raise ValueError("Query tidak boleh kosong atau hanya spasi.")
        if len(trimmed) > 2000:
            raise ValueError("Query maksimal 2.000 karakter setelah trim.")
        return trimmed


class RetrievedProductOut(BaseModel):
    product_id: str
    score: float
    flags: List[str] = []


class ChatResponse(BaseModel):
    query: str
    intent: str
    intent_source: str
    llm_mode: str
    guardrail_blocked: bool
    guardrail_reason: Optional[str] = None
    escalate_to_pic: bool
    retrieved_products: List[RetrievedProductOut]
    warnings: List[str]
    answer: str


class ProductSummaryOut(BaseModel):
    doc_id: str
    product_id: str
    nama_produk: str
    merek: str
    tipe: str
    harga_rp: int
    stok: int
    status_etalase_23nov2026: str
    is_tayang: bool
    perlu_cek_status: bool
    guardrail_flags: List[str]


class ProductListResponse(BaseModel):
    total: int
    products: List[ProductSummaryOut]


class ProductDetailResponse(ProductSummaryOut):
    spesifikasi_terverifikasi: Any
    spesifikasi_kosong: Any
    sumber_spesifikasi: str
    tingkat_verifikasi: str
    catatan: str


ai_service: Optional[CatalogIQService] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global ai_service
    ai_service = build_service()
    yield


app = FastAPI(
    title=SERVICE_NAME,
    version=SERVICE_VERSION,
    lifespan=lifespan,
)


def get_service() -> CatalogIQService:
    if ai_service is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Pipeline AI belum siap.",
        )
    return ai_service


def verify_api_key(x_api_key: Optional[str] = Header(default=None, alias="X-API-Key")) -> None:
    require_key = os.getenv("REQUIRE_API_KEY", "true").strip().lower() in {"1", "true", "yes", "on"}
    if not require_key:
        return

    configured_key = os.getenv("AI_SERVICE_API_KEY", "").strip()
    if not configured_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="API key diwajibkan tetapi belum dikonfigurasi pada server.",
        )

    if not x_api_key or x_api_key.strip() != configured_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="API key tidak valid atau tidak disertakan.",
        )


@app.get("/")
def root():
    return {
        "service": SERVICE_NAME,
        "version": SERVICE_VERSION,
        "contract": "v1.3",
    }


@app.get("/health")
def health(svc: CatalogIQService = Depends(get_service)):
    return svc.health_status()


@app.get("/ready")
def ready():
    if ai_service is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Pipeline AI belum siap.",
        )
    return {"ready": True}


@app.get("/products", response_model=ProductListResponse, dependencies=[Depends(verify_api_key)])
def get_products(
    only_tayang: bool = Query(default=False),
    svc: CatalogIQService = Depends(get_service),
):
    return svc.list_products(only_tayang=only_tayang)


@app.get(
    "/products/{product_id}",
    response_model=ProductDetailResponse,
    dependencies=[Depends(verify_api_key)],
)
def get_product_by_id(
    product_id: str,
    svc: CatalogIQService = Depends(get_service),
):
    item = svc.get_product_detail(product_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Produk tidak ditemukan.",
        )
    return item


@app.post("/chat", response_model=ChatResponse, dependencies=[Depends(verify_api_key)])
def post_chat(
    payload: ChatRequest,
    svc: CatalogIQService = Depends(get_service),
):
    try:
        return svc.chat(
            query=payload.query,
            intent=payload.intent,
            top_k=payload.top_k,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI Service gagal memproses permintaan. Silakan coba kembali.",
        ) from exc
