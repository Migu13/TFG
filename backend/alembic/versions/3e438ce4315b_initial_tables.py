from typing import Sequence ,Union

from alembic import op
import sqlalchemy as sa

revision :str ='3e438ce4315b'
down_revision :Union [str ,None ]=None
branch_labels :Union [str ,Sequence [str ],None ]=None
depends_on :Union [str ,Sequence [str ],None ]=None

def upgrade ()->None :

    op .create_table ('users',
    sa .Column ('id',sa .Integer (),autoincrement =True ,nullable =False ),
    sa .Column ('email',sa .String (length =255 ),nullable =False ),
    sa .Column ('hashed_password',sa .String (length =255 ),nullable =False ),
    sa .Column ('role',sa .Enum ('ADMIN','CLIENT',name ='userrole'),nullable =False ),
    sa .PrimaryKeyConstraint ('id')
    )
    op .create_index (op .f ('ix_users_email'),'users',['email'],unique =True )
    op .create_table ('targets',
    sa .Column ('id',sa .Integer (),autoincrement =True ,nullable =False ),
    sa .Column ('name',sa .String (length =255 ),nullable =False ),
    sa .Column ('type',sa .Enum ('IP','DOMAIN',name ='targettype'),nullable =False ),
    sa .Column ('target_value',sa .String (length =255 ),nullable =False ),
    sa .Column ('user_id',sa .Integer (),nullable =False ),
    sa .ForeignKeyConstraint (['user_id'],['users.id'],),
    sa .PrimaryKeyConstraint ('id')
    )
    op .create_table ('scans',
    sa .Column ('id',sa .Integer (),autoincrement =True ,nullable =False ),
    sa .Column ('target_id',sa .Integer (),nullable =False ),
    sa .Column ('status',sa .Enum ('PENDING','RUNNING','COMPLETED','FAILED',name ='scanstatus'),nullable =False ),
    sa .Column ('result_json',sa .JSON (),nullable =True ),
    sa .Column ('created_at',sa .DateTime (timezone =True ),server_default =sa .text ('now()'),nullable =False ),
    sa .ForeignKeyConstraint (['target_id'],['targets.id'],),
    sa .PrimaryKeyConstraint ('id')
    )
    op .create_table ('vulnerabilities',
    sa .Column ('id',sa .Integer (),autoincrement =True ,nullable =False ),
    sa .Column ('scan_id',sa .Integer (),nullable =False ),
    sa .Column ('title',sa .String (length =500 ),nullable =False ),
    sa .Column ('severity',sa .Enum ('LOW','MEDIUM','HIGH','CRITICAL',name ='severity'),nullable =False ),
    sa .Column ('cve_id',sa .String (length =50 ),nullable =True ),
    sa .Column ('description',sa .Text (),nullable =True ),
    sa .ForeignKeyConstraint (['scan_id'],['scans.id'],),
    sa .PrimaryKeyConstraint ('id')
    )
    op .create_index (op .f ('ix_vulnerabilities_cve_id'),'vulnerabilities',['cve_id'],unique =False )

def downgrade ()->None :

    op .drop_index (op .f ('ix_vulnerabilities_cve_id'),table_name ='vulnerabilities')
    op .drop_table ('vulnerabilities')
    op .drop_table ('scans')
    op .drop_table ('targets')
    op .drop_index (op .f ('ix_users_email'),table_name ='users')
    op .drop_table ('users')
