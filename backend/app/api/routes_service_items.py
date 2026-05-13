from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.deps import CurrentUser, SessionDep
from app.models import ServiceItem
from app.schemas import ServiceItemCreate, ServiceItemOut, ServiceItemUpdate

router = APIRouter(prefix="/service-items", tags=["service-items"])


@router.get("", response_model=list[ServiceItemOut])
def list_service_items(db: SessionDep, _user: CurrentUser) -> list[ServiceItem]:
    stmt = select(ServiceItem).order_by(ServiceItem.id)
    return list(db.execute(stmt).scalars().all())


@router.post("", response_model=ServiceItemOut, status_code=status.HTTP_201_CREATED)
def create_service_item(data: ServiceItemCreate, db: SessionDep, _user: CurrentUser) -> ServiceItem:
    row = ServiceItem(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get("/{item_id}", response_model=ServiceItemOut)
def get_service_item(item_id: int, db: SessionDep, _user: CurrentUser) -> ServiceItem:
    row = db.get(ServiceItem, item_id)
    if not row:
        raise HTTPException(status_code=404, detail="Услуга не найдена")
    return row


@router.put("/{item_id}", response_model=ServiceItemOut)
def update_service_item(item_id: int, data: ServiceItemUpdate, db: SessionDep, _user: CurrentUser) -> ServiceItem:
    row = db.get(ServiceItem, item_id)
    if not row:
        raise HTTPException(status_code=404, detail="Услуга не найдена")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_service_item(item_id: int, db: SessionDep, _user: CurrentUser) -> None:
    row = db.get(ServiceItem, item_id)
    if not row:
        raise HTTPException(status_code=404, detail="Услуга не найдена")
    db.delete(row)
    db.commit()
