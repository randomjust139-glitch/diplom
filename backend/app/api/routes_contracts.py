from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.deps import CurrentUser, SessionDep
from app.models import Contract, Counterparty
from app.schemas import ContractCreate, ContractOut, ContractUpdate

router = APIRouter(prefix="/contracts", tags=["contracts"])


@router.get("", response_model=list[ContractOut])
def list_contracts(db: SessionDep, _user: CurrentUser) -> list[Contract]:
    stmt = select(Contract).order_by(Contract.id)
    return list(db.execute(stmt).scalars().all())


@router.post("", response_model=ContractOut, status_code=status.HTTP_201_CREATED)
def create_contract(data: ContractCreate, db: SessionDep, _user: CurrentUser) -> Contract:
    if not db.get(Counterparty, data.counterparty_id):
        raise HTTPException(status_code=400, detail="Контрагент не существует")
    row = Contract(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get("/{contract_id}", response_model=ContractOut)
def get_contract(contract_id: int, db: SessionDep, _user: CurrentUser) -> Contract:
    row = db.get(Contract, contract_id)
    if not row:
        raise HTTPException(status_code=404, detail="Договор не найден")
    return row


@router.put("/{contract_id}", response_model=ContractOut)
def update_contract(contract_id: int, data: ContractUpdate, db: SessionDep, _user: CurrentUser) -> Contract:
    row = db.get(Contract, contract_id)
    if not row:
        raise HTTPException(status_code=404, detail="Договор не найден")
    payload = data.model_dump(exclude_unset=True)
    if "counterparty_id" in payload and payload["counterparty_id"] is not None:
        if not db.get(Counterparty, payload["counterparty_id"]):
            raise HTTPException(status_code=400, detail="Контрагент не существует")
    for k, v in payload.items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/{contract_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contract(contract_id: int, db: SessionDep, _user: CurrentUser) -> None:
    row = db.get(Contract, contract_id)
    if not row:
        raise HTTPException(status_code=404, detail="Договор не найден")
    db.delete(row)
    db.commit()
