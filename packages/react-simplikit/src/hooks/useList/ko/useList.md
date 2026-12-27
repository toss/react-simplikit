# useList

배열을 상태로 관리하는 리액트 훅이에요. 효율적인 상태 관리와 안정적인 액션 함수를 제공해요.
초기값과 `setAll`에 일반 배열과 읽기 전용 배열을 모두 전달할 수 있어요.

## 인터페이스

```ts
function useList<T>(initialValue: readonly T[] = []): UseListReturn<T>;
```

### 파라미터

<Interface name="initialValue" type="readonly T[]" description="초기 배열 값이에요." />

### 반환 값

<Interface
  name=""
  type="UseListReturn<T>"
  description="배열 상태와 이를 조작하는 액션을 담은 튜플이에요."
  :nested="[
    {
      name: 'list',
      type: 'ReadonlyArray<T>',
      required: false,
      description: '현재 배열 상태예요.',
    },
    {
      name: 'actions.push',
      type: '(value: T) => void',
      required: false,
      description: '리스트의 끝에 값을 추가해요.',
    },
    {
      name: 'actions.insertAt',
      type: '(index: number, value: T) => void',
      required: false,
      description: '지정한 인덱스에 값을 삽입해요.',
    },
    {
      name: 'actions.updateAt',
      type: '(index: number, value: T) => void',
      required: false,
      description:
        '지정한 인덱스의 값을 업데이트해요. 음수 인덱스는 <code>insertAt</code>, <code>removeAt</code>과 같이 뒤에서부터 세어요. 인덱스가 정수가 아니거나, 뒤에서부터 센 뒤에도 0보다 작으면 리스트를 바꾸지 않아요. 끝을 넘는 인덱스는 일반 배열처럼 그 위치에 값을 넣고, 사이에는 빈 슬롯이 남아요.',
    },
    {
      name: 'actions.removeAt',
      type: '(index: number) => void',
      required: false,
      description: '지정한 인덱스의 값을 제거해요.',
    },
    {
      name: 'actions.setAll',
      type: '(values: readonly T[]) => void',
      required: false,
      description: '전체 리스트를 새 배열로 교체해요.',
    },
    {
      name: 'actions.reset',
      type: '() => void',
      required: false,
      description: '리스트를 초기 상태로 되돌려요.',
    },
  ]"
/>

## 예시

```tsx
const [list, actions] = useList(['apple', 'banana']);

// 항목 추가하기
actions.push('cherry');

// 지정한 인덱스에 삽입하기
actions.insertAt(1, 'grape');

// 지정한 인덱스의 값 바꾸기
actions.updateAt(0, 'orange');

// 지정한 인덱스의 값 제거하기
actions.removeAt(2);

// 전체 교체하기
actions.setAll(['kiwi', 'mango']);

// 초기 상태로 되돌리기
actions.reset();
```
