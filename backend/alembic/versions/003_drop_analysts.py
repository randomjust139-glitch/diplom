"""Remove analysts table (team feature removed)."""

import sqlalchemy as sa
from alembic import op


revision = "003_drop_analysts"
down_revision = "002_analysts_expenses"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_table("analysts")


def downgrade() -> None:
    op.create_table(
        "analysts",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("full_name", sa.String(length=255), nullable=False),
        sa.Column("grade", sa.String(length=32), nullable=False),
        sa.Column("daily_rate", sa.Numeric(14, 2), nullable=False),
        sa.Column("utilization_pct", sa.Numeric(5, 2), nullable=False),
        sa.Column("placement", sa.String(length=32), nullable=False),
        sa.Column("contract_id", sa.Integer(), sa.ForeignKey("contracts.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP")),
    )
