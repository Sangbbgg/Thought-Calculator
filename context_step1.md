# 프로젝트 문맥: 자가 설정형 리비전 시스템 (v1.2)

## 1. 환경 변수 우선 원칙 (SSOT)
- 모든 설정값(`SCRIPT_ID`, `DATABASE_ID`, `APPSHEET_ID` 등)은 루트의 `.env` 파일에 존재함.
- **CLI 지시:** 코드를 생성하거나 터미널 명령어를 제안할 때, 반드시 `.env`의 변수명을 참조하는 스크립트를 작성할 것.

## 2. 자동화 설정 명령 (Bootstrap)
- **Clasp:** `.env`에서 `SCRIPT_ID`를 읽어 `clasp clone` 명령어를 자동 생성함.
- **Git:** `.env`에서 `GITHUB_REPO_URL`을 읽어 `git remote add` 명령어를 자동 생성함.

## 3. 핵심 로직 및 배포
- **src/main.gs**: `LockService` 기반 리비전 로직. (낙관적 잠금 포함)
- **src/utils.gs**: `Monitor` 시트 로그 및 Make.com 웹훅 통신.
- **deploy.ps1**: `clasp push`와 `git push`를 통합한 자동 배포 도구.

## 4. 라이브러리 강제 설치
- 프로젝트 시작 시 `@google/clasp` 설치 여부를 확인하고, 미설치 시 자동 설치 명령 실행.

## 5. 상호작용 지침 (Interaction Protocol)
- **선제적 실행:** CLI는 `.env`를 읽고 다음에 필요한 터미널 명령어를 직접 생성하여 제안할 것.
- **최소 컨펌:** 사용자에게는 "아래 명령어를 터미널에서 실행할까요?"라고 묻고, 사용자가 승인하면 즉시 실행 단계를 밟을 것.
- **예외 처리:** 물리적 브라우저 로그인이 필요한 `clasp login` 같은 경우만 사용자에게 브라우저 확인을 요청할 것.
- **흐름 주도:** 연결(Clone) -> 설정(Git/JSON) -> 배포(Push) 과정을 CLI가 주도적으로 제안하고 사용자는 '승인'만 함.