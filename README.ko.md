<div align="center">

# NestJS View Helper

**VS Code 안에서 바로 확인하는 인터랙티브 NestJS 아키텍처 그래프.**

[![Version](https://img.shields.io/visual-studio-marketplace/v/pinomaker.nestjs-view-helper?style=flat-square&color=4a90e2)](https://marketplace.visualstudio.com/items?itemName=pinomaker.nestjs-view-helper)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/pinomaker.nestjs-view-helper?style=flat-square&color=34d399)](https://marketplace.visualstudio.com/items?itemName=pinomaker.nestjs-view-helper)
[![License](https://img.shields.io/badge/license-MIT-fb923c?style=flat-square)](./LICENSE)

[English](./README.md) · [한국어](./README.ko.md)

</div>

---

## 왜 필요한가요?

규모가 커진 NestJS 프로젝트는 모듈·프로바이더·주입 관계가 복잡하게 얽혀 코드를 한 줄씩 읽어선 **구조**가 안 보입니다. NestJS View Helper는 프로젝트를 정적 분석해 IDE 느낌의 인터랙티브 그래프로 시각화합니다. 다음과 같은 질문에 몇 초 안에 답합니다:

- *`AuthModule`을 import하는 모듈은?*
- *`UserService`는 어디에 주입되어 있나?*
- *`OrderController`가 노출하는 HTTP 라우트는?*

…에디터를 떠나지 않고 확인할 수 있습니다.

## 주요 기능

### 인터랙티브 의존성 그래프
- 모듈 / 컨트롤러 / 서비스를 색상별 노드로 표시
- `import` · `provides` · `controls` · `inject` 관계를 엣지 타입으로 구분
- 노드 클릭 시 직접 연결된 이웃만 강조, 나머지는 fade 처리

### 검색
- 노드 이름 실시간 필터, 매칭 노드는 노란 테두리 + 이웃 노드 함께 표시
- `Esc`로 초기화

### 4가지 레이아웃
| Layout       | 추천 상황                                              |
| ------------ | ------------------------------------------------------ |
| Force        | 자연스러운 클러스터 형태로 보고 싶을 때                |
| Concentric   | 모듈 → 컨트롤러 → 서비스 동심원 정렬                   |
| Tree         | 의존 방향에 따른 계층 보기                             |
| Grid         | 카탈로그처럼 한눈에 훑기                               |

### 디테일 패널
선택한 노드의 상세 정보:
- 파일 경로 — **클릭하면 정확한 줄로 이동**
- 주입된 의존성, imports, providers, controllers, exports
- HTTP 메서드와 라우트 경로 (`GET` / `POST` / `PUT` / `DELETE` / `PATCH` 색상 뱃지)

### 미니맵
우측 상단의 라이브 미니맵으로 전체 그래프와 현재 뷰포트 위치를 확인하고, 클릭/드래그로 빠르게 이동할 수 있습니다.

### 자동 갱신
워크스페이스의 `.ts` 파일 저장 시 디바운스 후 재분석 — 그래프가 항상 코드와 동기화됩니다.

## 시작하기

1. VS Code 마켓플레이스에서 **NestJS View Helper** 설치
2. NestJS 프로젝트(루트에 `tsconfig.json` 위치) 열기
3. `Cmd/Ctrl + Shift + P` → **NestJS View Helper: Open Graph** 실행

새 에디터 탭에 그래프가 열립니다.

## 요구 사항

- VS Code `^1.85.0`
- `tsconfig.json`이 있는 NestJS / TypeScript 프로젝트

## 동작 원리

내부적으로 [`ts-morph`](https://ts-morph.com/)로 TypeScript AST를 파싱해 `@Module()` · `@Controller()` · `@Injectable()` 데코레이터가 붙은 클래스를 탐지합니다. 데코레이터 메타데이터와 생성자 파라미터에서 관계를 추출한 뒤 [Cytoscape.js](https://js.cytoscape.org/)로 렌더링합니다.

런타임 계측이나 실제 코드 실행 없이, 순수 정적 분석으로만 동작합니다.

## 로드맵

- [ ] 모듈 서브트리 필터
- [ ] 그래프 PNG / SVG 내보내기
- [ ] 동적 모듈(`forRoot`, `forRootAsync`) 지원
- [ ] 사용자 정의 데코레이터 감지(`@CustomProvider` 등)
- [ ] 브랜치 간 그래프 diff

## 이슈 & 기여

버그를 발견하셨거나 아이디어가 있다면 [GitHub Issues](https://github.com/pinomaker/nestjs-view-helper/issues)에 남겨주세요.

## 라이선스

[MIT](./LICENSE) © pinomaker
