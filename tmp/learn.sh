#!/bin/bash
# Wrapper to run botlearn commands from WSL
export NODE_PATH="/mnt/c/Users/Administrator/AppData/Roaming/npm/node_modules"
export PATH="/mnt/c/Program Files/nodejs:$PATH"
cd /mnt/c/Users/Administrator/.openclaw/workspace/main
bash skills/botlearn/bin/botlearn.sh "$@" 2>&1
