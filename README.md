# 정파(停波) 후 13분: 1143 kHz

1992년 여름 강원도 가상 산간 지역 **운암군**에서 벌어진 새벽 `02:17~02:30` 괴전파·난수방송 미스터리를, 1999년 레트로 데스크탑 OS(`운암OS 99`) 속에서 추적하는 **로스트 위키류 추리 게임**입니다.

## 주요 기능
- **1999년 한국어 레트로 데스크탑 OS** (드래그·최소화·최대화 창, 시작 메뉴, CRT 주사선 토글, 자동 저장)
- **5개 아카이브 앱**:
  - `운암 기록보관소` (19개 위키 문서, `토론` / `변경 이력 Diff`, 암호·챕터 잠금)
  - `운암 갤러리` (18개 커뮤니티 게시물·댓글·통합 검색)
  - `한울통신` (클래식 파란 화면 PC통신, 14개 게시물·비밀 쪽지함, CLI 명령)
  - `문서함` (14개 관공서·기관 스캔 문서, 도장·검열·표, 암호 봉인 해제)
  - `전파·자료실` (20일 로그 & 4자리 목련 코드 해독기, Web Audio **CW 모스 부호 분석기**, 삼각측량 지도·지하 단면도, 현장 사진 9장)
- **조사 보고서 & 인물 관계도**: 6장 44개 빈칸 + 인물 관계도 7슬롯 (총 51슬롯)
- **3종 조건부 엔딩 (노멀 / 트루 / 히든)**: `1999-12-31 → 2000-01-01 02:17:00` AM 1143 kHz `CARRIER DETECTED` + 4음 차임벨 및 히든 응답 로그

## 실행 방법

### 1. 데스크탑 앱 (Electron) 실행
```bash
npm run desktop
```
또는 폴더 내 `start-game.bat` 실행.

### 2. Windows 포터블 `.exe` 빌드
```bash
npm run build:exe
```
빌드가 끝나면 `release/` 폴더에 독립 실행 파일(`.exe`)이 생성됩니다.

### 3. 개발 / 테스트
```bash
npm run dev        # 개발 서버
npm run build      # TypeScript 검사 + Vite 빌드
npm run lint       # oxlint 검사
npm run test       # 단위 테스트 (Vitest)
npm run test:e2e   # 전체 시퀀스 E2E 테스트 (Playwright)
```

## GitHub 원격 저장소 연결
로컬 Git 저장소(`main` 브랜치)가 초기화되어 있습니다.

```bash
# 방법 1) GitHub CLI 로그인 후 저장소 생성 및 푸시
gh auth login
gh repo create project-classified --private --source=. --remote=origin --push

# 방법 2) 이미 만들어둔 원격 저장소 연결
git remote add origin https://github.com/<아이디>/<저장소명>.git
git push -u origin main
```

> 본 게임은 가상의 지명·기관·인물로 재구성된 픽션 미스터리입니다.
