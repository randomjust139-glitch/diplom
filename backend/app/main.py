from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_auth import router as auth_router
from app.api.routes_contracts import router as contracts_router
from app.api.routes_counterparties import router as counterparties_router
from app.api.routes_health import router as health_router
from app.api.routes_invoices import router as invoices_router
from app.api.routes_payments import router as payments_router
from app.api.routes_reports import router as reports_router
from app.api.routes_service_items import router as service_items_router


def create_app() -> FastAPI:
    app = FastAPI(title="Soft Collection Finance API", version="0.1.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router)
    app.include_router(auth_router, prefix="/api")
    app.include_router(counterparties_router, prefix="/api")
    app.include_router(service_items_router, prefix="/api")
    app.include_router(contracts_router, prefix="/api")
    app.include_router(invoices_router, prefix="/api")
    app.include_router(payments_router, prefix="/api")
    app.include_router(reports_router, prefix="/api")
    return app


app = create_app()
