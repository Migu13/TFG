"""Add owner_id to system_config

Revision ID: d6bae41ac3b8
Revises: c3f2365d498e
Create Date: 2026-04-22 09:43:48.081451

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd6bae41ac3b8'
down_revision: Union[str, None] = 'c3f2365d498e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Borrar la fila global antigua (id=1) que no tiene owner_id
    op.execute("DELETE FROM system_config")

    # Ahora podemos añadir la columna NOT NULL sin conflicto
    op.add_column('system_config', sa.Column('owner_id', sa.Integer(), nullable=False))
    op.create_unique_constraint('uq_system_config_owner_id', 'system_config', ['owner_id'])
    op.create_foreign_key('fk_system_config_owner_id', 'system_config', 'users', ['owner_id'], ['id'])


def downgrade() -> None:
    op.drop_constraint('fk_system_config_owner_id', 'system_config', type_='foreignkey')
    op.drop_constraint('uq_system_config_owner_id', 'system_config', type_='unique')
    op.drop_column('system_config', 'owner_id')
