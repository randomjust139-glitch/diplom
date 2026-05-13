import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth import hash_password
from app.database import get_db
from app.main import app
from app.models import Base, Contract, Counterparty, ServiceItem, User, UserRole


@pytest.fixture(scope="function")
def client() -> Generator[TestClient, None, None]:
    os.environ.setdefault("JWT_SECRET", "test-secret")
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _fk(dbapi_connection, connection_record) -> None:  # noqa: ANN001
        cur = dbapi_connection.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    db.add(User(email="admin@test", hashed_password=hash_password("pw"), role=UserRole.admin))
    cp = Counterparty(name="CP", inn=None, notes=None)
    db.add(cp)
    db.flush()
    c = Contract(counterparty_id=cp.id, number="C-1", title="T")
    db.add(c)
    db.flush()
    s = ServiceItem(code="S1", name="Svc", description=None, default_unit_price=100)
    db.add(s)
    db.commit()
    contract_id = c.id
    db.close()

    def override_get_db():
        db2 = TestingSessionLocal()
        try:
            yield db2
        finally:
            db2.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        c._test_contract_id = contract_id  # type: ignore[attr-defined]
        yield c
    app.dependency_overrides.clear()


def auth_headers(client: TestClient) -> dict[str, str]:
    r = client.post("/api/auth/login", json={"email": "admin@test", "password": "pw"})
    assert r.status_code == 200, r.text
    token = r.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
