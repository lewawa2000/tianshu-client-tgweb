#!/usr/bin/env bash
set -euo pipefail

# Sync official Telegram Web A upstream updates while keeping Tianshu adapter isolated.
if ! git remote | grep -q '^upstream$'; then
  git remote add upstream https://github.com/Ajaxy/telegram-tt.git
fi
git fetch --depth 50 upstream master
echo "Fetched upstream/master. Review changes with: git log HEAD..upstream/master --oneline"
echo "Merge cleanly with: git merge upstream/master"
