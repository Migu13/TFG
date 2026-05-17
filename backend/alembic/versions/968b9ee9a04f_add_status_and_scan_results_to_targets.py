from typing import Sequence ,Union

from alembic import op
import sqlalchemy as sa

revision :str ='968b9ee9a04f'
down_revision :Union [str ,None ]='b84bfd4f6c27'
branch_labels :Union [str ,Sequence [str ],None ]=None
depends_on :Union [str ,Sequence [str ],None ]=None

def upgrade ()->None :

    op .add_column ('objetivos',sa .Column ('estado',sa .String (length =50 ),nullable =False ,server_default ='Pendiente'))
    op .add_column ('objetivos',sa .Column ('resultados_escaneo',sa .JSON (),nullable =True ))

def downgrade ()->None :

    op .drop_column ('objetivos','resultados_escaneo')
    op .drop_column ('objetivos','estado')
