# 모바일 웹

모바일 웹 환경에서 흔히 겪는 UI 문제를 해결하는 훅과 유틸리티를 소개해요.

## 모바일 웹 훅이 필요한 이유 {#왜-이-훅들인가요}

모바일 웹에는 데스크톱에 없는 문제가 있어요. `react-simplikit`은 문제마다 사용할 수 있는 API를 제공해요.

| 문제                                              | 사용할 API                                                                                         |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 하단 고정 요소를 온스크린 키보드 위에 유지하기    | [useAvoidKeyboard](/ko/hooks/useAvoidKeyboard)                                                     |
| 키보드 높이나 표시 여부 확인하기                  | [useKeyboardHeight](/ko/hooks/useKeyboardHeight), [isKeyboardVisible](/ko/utils/isKeyboardVisible) |
| 시트나 모달이 열린 동안 body 스크롤 잠그기        | [useBodyScrollLock](/ko/hooks/useBodyScrollLock)                                                   |
| 노치와 홈 인디케이터 영역을 제외하고 배치하기     | [useSafeAreaInset](/ko/hooks/useSafeAreaInset), [getSafeAreaInset](/ko/utils/getSafeAreaInset)     |
| 사용자가 실제로 보는 영역 추적하기                | [useVisualViewport](/ko/hooks/useVisualViewport)                                                   |
| 스크롤 방향에 따라 헤더를 숨기거나 표시하기       | [useScrollDirection](/ko/hooks/useScrollDirection)                                                 |
| 네트워크 연결 상태에 맞춰 콘텐츠 조절하기         | [useNetworkStatus](/ko/hooks/useNetworkStatus)                                                     |
| 페이지가 백그라운드로 전환되면 작업 일시 중지하기 | [usePageVisibility](/ko/hooks/usePageVisibility)                                                   |
| 플랫폼에 따라 분기하기                            | [isIOS](/ko/utils/isIOS), [isAndroid](/ko/utils/isAndroid)                                         |

모든 API는 `react-simplikit`에서 named import로 가져와요. 전체 목록은 [API 레퍼런스](/ko/reference)에서 확인할 수 있어요.

## 빠른 시작 {#quick-start}

```bash
npm install react-simplikit
```

### 하단 고정 CTA 예제 {#button-cta-예제}

하단 고정 버튼을 키보드 위에 유지하는 예제예요.

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function FixedBottomCTA() {
  const { style } = useAvoidKeyboard();

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        ...style,
      }}
    >
      <button>Submit</button>
    </div>
  );
}
```

### 채팅 입력창 예제

채팅 입력창을 키보드 위에 유지하는 예제예요.

```tsx
import { useState } from 'react';
import { useAvoidKeyboard } from 'react-simplikit';

function ChatInput() {
  const { style } = useAvoidKeyboard();
  const [message, setMessage] = useState('');

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        display: 'flex',
        gap: '8px',
        padding: '12px',
        ...style,
      }}
    >
      <input
        type="text"
        value={message}
        onChange={e => setMessage(e.target.value)}
        placeholder="Type a message..."
        style={{ flex: 1 }}
      />
      <button>Send</button>
    </div>
  );
}
```

### 키보드 위에 여백 추가하기

`safeAreaBottom`을 사용하면 키보드가 열렸을 때 지정한 값만큼 요소를 더 위로 이동할 수 있어요. 키보드가 닫혀 있을 때는 적용되지 않으므로 요소가 홈 인디케이터와 겹치지 않게 하려면 [useSafeAreaInset](/ko/hooks/useSafeAreaInset)을 사용해 주세요.

```tsx
import { useAvoidKeyboard } from 'react-simplikit';

function FixedBottomCTA() {
  const { style } = useAvoidKeyboard({ safeAreaBottom: 34 });

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        ...style,
      }}
    >
      <button>Submit</button>
    </div>
  );
}
```
