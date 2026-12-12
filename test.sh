#!/usr/bin/env bash
# Chạy lại toàn bộ checklist bằng Playwright (headless), quay 3 video admin / moderator / đại lý.
#   ./test.sh            headless
#   HEADED=1 ./test.sh   mở trình duyệt thật để xem
# Báo cáo: e2e-report/checklist.html (Đạt/Lỗi theo checklist), e2e-report/html (chi tiết + trace), e2e-report/videos/*.webm
set -euo pipefail
cd "$(dirname "$0")"

[ -d node_modules/@playwright/test ] || npm install
npx playwright install chromium >/dev/null

# DB test trống, tách hẳn khỏi D1 production (không đọc .env.local)
rm -rf .data/e2e.sqlite* e2e-report
mkdir -p .data
SQLITE_FILE=.data/e2e.sqlite CLOUDFLARE_ACCOUNT_ID= D1_DATABASE_ID= CLOUDFLARE_API_TOKEN= \
  node scripts/create-admin.ts admin@gmail.com 'E2e@chi-de-test-1'

status=0
npx playwright test "$@" || status=$?
echo
echo "Báo cáo checklist: $(pwd)/e2e-report/checklist.html"
echo "Video:             $(pwd)/e2e-report/videos/"
[ -t 1 ] && command -v open >/dev/null && open e2e-report/checklist.html || true
exit $status
