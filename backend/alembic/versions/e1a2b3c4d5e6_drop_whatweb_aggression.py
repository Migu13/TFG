"""Drop whatweb_aggression from configuracion_sistema

Revision ID: e1a2b3c4d5e6
Revises: d6bae41ac3b8
Create Date: 2026-04-22 10:19:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e1a2b3c4d5e6'
down_revision: Union[str, None] = 'd6bae41ac3b8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # La columna whatweb_aggression ya no se crea en la migración anterior,
    # por lo que este upgrade no necesita hacer nada.
    pass


def downgrade() -> None:
    pass
