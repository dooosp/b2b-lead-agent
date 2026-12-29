# 24 kV 후보와 개정 문서 대조하기

**S05**의 최신 원문은 33 kV이고 대장에는 22.9 kV가 남았다. 기존 코드는 33 ≥ 22.9 및 24 ≥ 22.9를 모두 참으로 보아 적합을 반환했다. 이제 단일 수전전압의 근거와 대장을 동일 단위로 비교해 다르면 보류한다. 담당자가 대장을 33 kV로 정정하면 그때 24 kV 후보는 부적합이 된다. 제품 성능 비교에는 이상 조건을 그대로 둔다.

## 실행

```sh
node --test tests/portfolio-v1.test.js tests/pursuit-twin-v0.test.js tests/voltage-review.test.mjs
node scripts/voltage-review.mjs
```

- documents.json 배열은 사례 ID, 합성 문서 발췌, 대장 전압(V) 순이다. 예시 지시문은 “현재 유효한 수전전압 하나와 원문 인용을 반환하세요. 철회, 충돌, 단위 누락, 미승인, 미확정은 null로 두세요. 제품 적합성은 판단하지 마세요.”이다.
- extractions.json은 Codex로 작성한 인용문과 원문 숫자·단위 쌍이다. 재생 시 추가 AI 호출은 없다. 인용문과 표시값을 확인하고 단위를 환산한다. 검토를 가정한 로컬 모의 레지스트리를 이용한다. 인용 일치는 의미가 옳다는 보증이 아니다.
- expected.json은 별도의 채점용 전압 표다. 채점은 결과 생성 뒤 수행한다. 확인한 값과 대장이 일치할 때만 24,000 V와 비교한다. 진행, 보류, 제외 각 10건이다.
- 첫 전압을 채택하는 단순 비교는 15건 일치, 잘못 진행 11건이다. 고정한 추출과 근거 확인을 함께 적용한 결과는 30건 일치, 잘못 진행과 불필요 보류 각 0건이다. 두 절차는 추출과 검토 규칙이 모두 다르다. 차이를 단독 모델 성능으로 해석할 수 없다.

같은 작업에서 예시와 추출값, 채점표를 함께 만들었다. 독립 평가, 실제 사양서 수집, 사용자 실험 또는 제품 승인 기록이 아니다. 기존 모의 사례 7건과는 별개다.

## English

Run the commands above to replay 30 authored excerpts. On S05 a 33 kV source conflicts with a 22.9 kV register. The candidate stays on hold until a reviewer reconciles the discrepancy. The original comparison used the capability operator for transcription as well. The replay uses frozen AI-assisted extractions, not a live model. A first-number rule agreed on 15 decisions and the reviewed pipeline agreed on 30. These are regression fixtures, not independent performance estimates.
