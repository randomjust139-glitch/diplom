from fastapi import APIRouter, HTTPException, status

from app.api.deps import SessionDep
from app.auth import authenticate_user, create_access_token
from app.schemas import LoginIn, TokenOut, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenOut)
def login(payload: LoginIn, db: SessionDep) -> TokenOut:
    user = authenticate_user(db, payload.email, payload.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Неверный email или пароль")
    token = create_access_token(
        subject=user.email,
        extra_claims={"role": user.role.value},
    )
    return TokenOut(access_token=token, user=UserOut.model_validate(user))
