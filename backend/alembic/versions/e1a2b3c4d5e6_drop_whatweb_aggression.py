"""Drop whatweb_aggression from system_config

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
    op.drop_column('system_config', 'whatweb_aggression')


def downgrade() -> None:
    op.add_column('system_config', sa.Column('whatweb_aggression', sa.Integer(), nullable=False, server_default='3'))
