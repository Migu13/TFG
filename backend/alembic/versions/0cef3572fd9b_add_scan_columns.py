from typing import Sequence ,Union

from alembic import op
import sqlalchemy as sa

revision :str ='0cef3572fd9b'
down_revision :Union [str ,None ]='968b9ee9a04f'
branch_labels :Union [str ,Sequence [str ],None ]=None
depends_on :Union [str ,Sequence [str ],None ]=None

def upgrade ()->None :

    pass

def downgrade ()->None :

    pass
