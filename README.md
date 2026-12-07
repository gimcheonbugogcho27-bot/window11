# Windows 11 (연습용 모의 화면)

컴퓨터 사용법을 익히기 위한 **흉내 낸 Windows 11 화면** 앱입니다. 실제 운영체제가 아니며 실제 파일과 연결되지 않습니다.

- 바탕 화면 · 작업 표시줄 · 시작 메뉴 · 창 끌기/최소화/최대화/닫기
- 메모장 · 계산기 · 그림판 · 파일 탐색기(휴지통 보내기/복원) · 설정(다크 모드·강조 색·배경) · 시계 · 휴지통

## 빌드 (자동)
`main` 브랜치에 올리면 GitHub Actions 가 `Windows11.apk` 를 만들어 Releases 에 올립니다.
다운로드 주소: `https://github.com/<계정>/window11/releases/latest/download/Windows11.apk`

## 서명 키 (선택)
Settings → Secrets → `ANDROID_KEYSTORE_BASE64` 에 키스토어(base64)를 넣으면 매번 같은 키로 서명해서 앱 업데이트가 됩니다. 없으면 빌드마다 임시 키를 씁니다.
