"""Add propietario_id to configuracion_sistema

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
    # Borrar la fila global antigua que no tiene propietario_id
    op.execute("DELETE FROM configuracion_sistema")

    # Ahora podemos añadir la columna NOT NULL sin conflicto
    op.add_column('configuracion_sistema', sa.Column('propietario_id', sa.Integer(), nullable=False))
    op.create_unique_constraint('uq_configuracion_sistema_propietario_id', 'configuracion_sistema', ['propietario_id'])
    op.create_foreign_key('fk_configuracion_sistema_propietario_id', 'configuracion_sistema', 'usuarios', ['propietario_id'], ['id'])


def downgrade() -> None:
    op.drop_constraint('fk_configuracion_sistema_propietario_id', 'configuracion_sistema', type_='foreignkey')
    op.drop_constraint('uq_configuracion_sistema_propietario_id', 'configuracion_sistema', type_='unique')
    op.drop_column('configuracion_sistema', 'propietario_id')
