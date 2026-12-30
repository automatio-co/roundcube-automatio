#!/bin/bash
# setup.sh <folder of Roundcube> <database address>: config, tables and the plugin with the test key for one person.
set -e
here=$(cd "$(dirname "$0")/.." && pwd)
cd "$1"
cat > config/config.inc.php <<PHP
<?php
\$config['db_dsnw'] = '$2';
\$config['imap_host'] = '127.0.0.1:1143';
\$config['smtp_host'] = '127.0.0.1:1025';
\$config['des_key'] = 'rcmail-!24ByteDESkey*Str';
\$config['plugins'] = ['automatio_research'];
\$config['skin'] = 'elastic';
\$config['htmleditor'] = 1;
PHP
sed "s/api_key'\] = ''/api_key'] = 'test-key'/; s/_users'\] = \[\]/_users'] = ['ada']/" "$here/config.inc.php.dist" > plugins/automatio_research/config.inc.php
bin/initdb.sh --dir=SQL
