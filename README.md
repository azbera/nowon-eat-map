# 한끼 지도 - 서울 노원구 맛집·카페 탐색기

jQuery, Chart.js, fetch(JSON)로 만든 맛집·카페 탐색 웹페이지입니다.
※ `data.json`의 가게는 실제 가게가 아닌 샘플 데이터입니다.

## 기능
- 검색 / 동네(노원구 5개 동)·종류·가격 필터 / 정렬 / 즐겨찾기(localStorage) / 상세 모달
- Chart.js 도넛 차트 (필터 결과에 따라 갱신)
- fetch로 data.json 조회, 상태 안내(로딩·실패·결과 없음·완료)
- 랜덤 추천 "오늘 뭐 먹지?" (jQuery 체이닝·큐·애니메이션)

## 실행
`fetch`를 쓰므로 파일을 직접 열지 말고 VS Code Live Server 같은 로컬 서버로 실행하세요.

## 배포
GitHub Pages (Settings > Pages > Branch: main / root)
