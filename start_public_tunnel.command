#!/bin/zsh
SCRIPT_DIR="${0:A:h}"
echo "starting public tunnel for http://127.0.0.1:8780"
ssh -o StrictHostKeyChecking=no -R 80:127.0.0.1:8780 nokey@localhost.run
