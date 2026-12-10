# useCopyToClipboard

`useCopyToClipboard`는 텍스트를 클립보드에 복사하고 복사에 성공했는지 알려주는 리액트 훅이에요.
Clipboard API를 사용하고, HTTP로 제공되는 페이지나 클립보드 권한이 없는 인앱 브라우저처럼 이 API가 없거나 쓰기를 거부하는 환경에서는 `document.execCommand('copy')`로 다시 시도해요.

## 인터페이스

```ts
function useCopyToClipboard(
  options?: UseCopyToClipboardOptions
): UseCopyToClipboardReturn;
```

### 파라미터

<Interface
  name="options"
  type="UseCopyToClipboardOptions"
  description="훅의 옵션이에요."
  :nested="[
    {
      name: 'options.resetDelayMs',
      type: 'number',
      required: false,
      defaultValue: '2000',
      description:
        '복사에 성공한 뒤 <code>isCopied</code>가 <code>true</code>로 유지되는 시간(ms)이에요.',
    },
  ]"
/>

### 반환 값

<Interface
  name=""
  type="UseCopyToClipboardReturn"
  description="복사 상태와 복사 함수를 담은 객체예요."
  :nested="[
    {
      name: 'isCopied',
      type: 'boolean',
      required: false,
      description:
        '복사에 성공한 뒤 <code>resetDelayMs</code> 동안 <code>true</code>이고, 그 외에는 <code>false</code>예요.',
    },
    {
      name: 'copy',
      type: '(text: string) => Promise<boolean>',
      required: false,
      description:
        '텍스트를 복사하는 함수예요. 성공하면 <code>true</code>, 실패하면 <code>false</code>로 이행하고, 거부(reject)되지 않아요.',
    },
  ]"
/>

## 예시

### 복사한 뒤 버튼 문구 바꾸기

```tsx
import { useCopyToClipboard } from 'react-simplikit';

function AccountNumber({ accountNumber }: { accountNumber: string }) {
  const { isCopied, copy } = useCopyToClipboard();

  return (
    <button onClick={() => copy(accountNumber)}>
      {isCopied ? 'Copied' : 'Copy'}
    </button>
  );
}
```

### 결과를 토스트로 보여주기

```tsx
import { useCopyToClipboard } from 'react-simplikit';

function InviteLink({ url }: { url: string }) {
  const { copy } = useCopyToClipboard();

  const handleClick = async () => {
    const succeeded = await copy(url);

    toast(succeeded ? 'Link copied' : 'Could not copy the link');
  };

  return <button onClick={handleClick}>Copy invite link</button>;
}
```

## 참고사항

- **사용자 동작**: 브라우저는 클릭 같은 사용자 동작을 처리하는 동안에만 복사를 허용해요. `copy`는 이벤트 핸들러에서 바로 호출해주세요. 요청이 끝난 뒤처럼 `await` 이후에 실행되는 복사는 거부될 수 있고, Safari에서 가장 자주 일어나요.
- **폴백**: 폴백은 숨겨진 `textarea`를 선택해 복사한 뒤 `textarea`를 제거하고, 원래 포커스가 있던 요소로 포커스를 되돌려요.
