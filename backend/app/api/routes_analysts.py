from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.deps import CurrentUser, SessionDep
from app.models import Analyst, AnalystPlacement, Contract
from app.schemas import AnalystCreate, AnalystOut, AnalystPlacementEnum, AnalystUpdate

router = APIRouter(prefix="/analysts", tags=["analysts"])


@router.get("", response_model=list[AnalystOut])
def list_analysts(db: SessionDep, _user: CurrentUser) -> list[Analyst]:
    stmt = select(Analyst).order_by(Analyst.id)
    return list(db.execute(stmt).scalars().all())


@router.post("", response_model=AnalystOut, status_code=status.HTTP_201_CREATED)
def create_analyst(data: AnalystCreate, db: SessionDep, _user: CurrentUser) -> Analyst:
    if data.contract_id is not None and db.get(Contract, data.contract_id) is None:
        raise HTTPException(status_code=400, detail="Договор не найден")
    payload = data.model_dump()
    if data.placement == AnalystPlacementEnum.bench:
        payload["contract_id"] = None
    row = Analyst(**payload)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get("/{analyst_id}", response_model=AnalystOut)
def get_analyst(analyst_id: int, db: SessionDep, _user: CurrentUser) -> Analyst:
    row = db.get(Analyst, analyst_id)
    if not row:
        raise HTTPException(status_code=404, detail="Аналитик не найден")
    return row


@router.put("/{analyst_id}", response_model=AnalystOut)
def update_analyst(analyst_id: int, data: AnalystUpdate, db: SessionDep, _user: CurrentUser) -> Analyst:
    row = db.get(Analyst, analyst_id)
    if not row:
        raise HTTPException(status_code=404, detail="Аналитик не найден")
    payload = data.model_dump(exclude_unset=True)
    if "contract_id" in payload and payload["contract_id"] is not None:
        if db.get(Contract, payload["contract_id"]) is None:
            raise HTTPException(status_code=400, detail="Договор не найден")
    for k, v in payload.items():
        setattr(row, k, v)
    if row.placement == AnalystPlacement.bench:
        row.contract_id = None
    db.commit()
    db.refresh(row)
    return row


@router.delete("/{analyst_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_analyst(analyst_id: int, db: SessionDep, _user: CurrentUser) -> None:
    row = db.get(Analyst, analyst_id)
    if not row:
        raise HTTPException(status_code=404, detail="Аналитик не найден")
    db.delete(row)
    db.commit()
