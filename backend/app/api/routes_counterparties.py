from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.deps import CurrentUser, SessionDep
from app.models import Counterparty
from app.schemas import CounterpartyCreate, CounterpartyOut, CounterpartyUpdate

router = APIRouter(prefix="/counterparties", tags=["counterparties"])


@router.get("", response_model=list[CounterpartyOut])
def list_counterparties(db: SessionDep, _user: CurrentUser) -> list[Counterparty]:
    stmt = select(Counterparty).order_by(Counterparty.id)
    return list(db.execute(stmt).scalars().all())


@router.post("", response_model=CounterpartyOut, status_code=status.HTTP_201_CREATED)
def create_counterparty(data: CounterpartyCreate, db: SessionDep, _user: CurrentUser) -> Counterparty:
    row = Counterparty(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get("/{counterparty_id}", response_model=CounterpartyOut)
def get_counterparty(counterparty_id: int, db: SessionDep, _user: CurrentUser) -> Counterparty:
    row = db.get(Counterparty, counterparty_id)
    if not row:
        raise HTTPException(status_code=404, detail="Контрагент не найден")
    return row


@router.put("/{counterparty_id}", response_model=CounterpartyOut)
def update_counterparty(
    counterparty_id: int, data: CounterpartyUpdate, db: SessionDep, _user: CurrentUser
) -> Counterparty:
    row = db.get(Counterparty, counterparty_id)
    if not row:
        raise HTTPException(status_code=404, detail="Контрагент не найден")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/{counterparty_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_counterparty(counterparty_id: int, db: SessionDep, _user: CurrentUser) -> None:
    row = db.get(Counterparty, counterparty_id)
    if not row:
        raise HTTPException(status_code=404, detail="Контрагент не найден")
    db.delete(row)
    db.commit()
