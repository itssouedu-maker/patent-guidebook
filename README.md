# 특허로, 바로 출원 가이드북

- `public/index.html` : 학생용 가이드북 (제출 버튼 포함)
- `public/admin.html` : 관리자 대시보드 (아이디/비밀번호 로그인)
- `netlify/functions/` : 제출 저장(`/api/submit`), 관리자 로그인(`/api/admin-login`), 목록·삭제(`/api/admin-list`)
- 저장소: Netlify Blobs (`submissions`)

## Netlify 설정
1. Netlify → Add new site → Import an existing project → GitHub → 이 저장소
2. 빌드 설정은 `netlify.toml`을 따릅니다(Build command 비움, Publish directory `public`).
3. Site configuration → Environment variables 에 3개 추가 후 다시 배포
   - `ADMIN_ID` : 관리자 아이디
   - `ADMIN_PASSWORD` : 관리자 비밀번호
   - `TOKEN_SECRET` : 아무 긴 문자열(16자 이상)
4. 학생용 `https://<사이트>.netlify.app/`, 관리자용 `https://<사이트>.netlify.app/admin.html`

비밀번호는 코드에 넣지 않습니다. 환경변수에만 넣으세요.

Copyright © 2026 이츠소유 김은영. All rights reserved.

배포 기록: 2026-11-27 환경변수 설정 후 재배포.
