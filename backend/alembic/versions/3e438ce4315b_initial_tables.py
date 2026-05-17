from typing import Sequence ,Union

from alembic import op
import sqlalchemy as sa

revision :str ='3e438ce4315b'
down_revision :Union [str ,None ]=None
branch_labels :Union [str ,Sequence [str ],None ]=None
depends_on :Union [str ,Sequence [str ],None ]=None

def upgrade ()->None :

    op .create_table ('usuarios',
    sa .Column ('id',sa .Integer (),autoincrement =True ,nullable =False ),
    sa .Column ('correo',sa .String (length =255 ),nullable =False ),
    sa .Column ('contrasena_hash',sa .String (length =255 ),nullable =False ),
    sa .Column ('rol',sa .Enum ('ADMIN','CLIENTE',name ='rolusuario'),nullable =False ),
    sa .PrimaryKeyConstraint ('id')
    )
    op .create_index (op .f ('ix_usuarios_correo'),'usuarios',['correo'],unique =True )
    op .create_table ('objetivos',
    sa .Column ('id',sa .Integer (),autoincrement =True ,nullable =False ),
    sa .Column ('nombre',sa .String (length =255 ),nullable =False ),
    sa .Column ('tipo',sa .Enum ('IP','DOMINIO',name ='tipoobjetivo'),nullable =False ),
    sa .Column ('valor_objetivo',sa .String (length =255 ),nullable =False ),
    sa .Column ('usuario_id',sa .Integer (),nullable =False ),
    sa .ForeignKeyConstraint (['usuario_id'],['usuarios.id'],),
    sa .PrimaryKeyConstraint ('id')
    )
    op .create_table ('escaneos',
    sa .Column ('id',sa .Integer (),autoincrement =True ,nullable =False ),
    sa .Column ('objetivo_id',sa .Integer (),nullable =False ),
    sa .Column ('estado',sa .Enum ('PENDIENTE','EJECUTANDO','COMPLETADO','FALLIDO',name ='estadoescaneo'),nullable =False ),
    sa .Column ('resultado_json',sa .JSON (),nullable =True ),
    sa .Column ('creado_en',sa .DateTime (timezone =True ),server_default =sa .text ('now()'),nullable =False ),
    sa .ForeignKeyConstraint (['objetivo_id'],['objetivos.id'],),
    sa .PrimaryKeyConstraint ('id')
    )
    op .create_table ('vulnerabilidades',
    sa .Column ('id',sa .Integer (),autoincrement =True ,nullable =False ),
    sa .Column ('escaneo_id',sa .Integer (),nullable =False ),
    sa .Column ('titulo',sa .String (length =500 ),nullable =False ),
    sa .Column ('severidad',sa .Enum ('BAJA','MEDIA','ALTA','CRITICA',name ='severidad'),nullable =False ),
    sa .Column ('id_cve',sa .String (length =50 ),nullable =True ),
    sa .Column ('descripcion',sa .Text (),nullable =True ),
    sa .ForeignKeyConstraint (['escaneo_id'],['escaneos.id'],),
    sa .PrimaryKeyConstraint ('id')
    )
    op .create_index (op .f ('ix_vulnerabilidades_id_cve'),'vulnerabilidades',['id_cve'],unique =False )

def downgrade ()->None :

    op .drop_index (op .f ('ix_vulnerabilidades_id_cve'),table_name ='vulnerabilidades')
    op .drop_table ('vulnerabilidades')
    op .drop_table ('escaneos')
    op .drop_table ('objetivos')
    op .drop_index (op .f ('ix_usuarios_correo'),table_name ='usuarios')
    op .drop_table ('usuarios')
