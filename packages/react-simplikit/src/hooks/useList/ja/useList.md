# useList

配列を状態として管理する React フックです。
効率的な状態管理と、参照が安定したアクション関数を提供します。
初期値と `setAll` には、変更可能な配列と読み取り専用の配列の両方を渡せます。

## インターフェース

```ts
function useList<T>(initialValue: readonly T[] = []): UseListReturn<T>;
```

### パラメータ

<Interface name="initialValue" type="readonly T[]" description="配列の初期値です。" />

### 戻り値

<Interface
  name=""
  type="UseListReturn<T>"
  description="配列の状態と、それを操作するアクションを含むタプルです。"
  :nested="[
    {
      name: 'list',
      type: 'ReadonlyArray<T>',
      required: false,
      description: '現在の配列の状態です。',
    },
    {
      name: 'actions.push',
      type: '(value: T) => void',
      required: false,
      description: 'リストの末尾に値を追加します。',
    },
    {
      name: 'actions.insertAt',
      type: '(index: number, value: T) => void',
      required: false,
      description: '指定したインデックスに値を挿入します。',
    },
    {
      name: 'actions.updateAt',
      type: '(index: number, value: T) => void',
      required: false,
      description:
        '指定したインデックスの値を更新します。負のインデックスは <code>insertAt</code> や <code>removeAt</code> と同じく末尾から数えます。インデックスが整数でない場合や、末尾から数えても 0 未満になる場合は、リストを変更しません。末尾を超えるインデックスを指定すると、通常の配列と同じくその位置に値が代入され、間には空のスロットが残ります。',
    },
    {
      name: 'actions.removeAt',
      type: '(index: number) => void',
      required: false,
      description: '指定したインデックスの値を削除します。',
    },
    {
      name: 'actions.setAll',
      type: '(values: readonly T[]) => void',
      required: false,
      description: 'リスト全体を新しい配列に置き換えます。',
    },
    {
      name: 'actions.reset',
      type: '() => void',
      required: false,
      description: 'リストを初期状態に戻します。',
    },
  ]"
/>

## 使用例

```tsx
const [list, actions] = useList(['apple', 'banana']);

// 項目を追加します
actions.push('cherry');

// 指定したインデックスに挿入します
actions.insertAt(1, 'grape');

// 指定したインデックスの値を更新します
actions.updateAt(0, 'orange');

// 指定したインデックスの値を削除します
actions.removeAt(2);

// 全体を置き換えます
actions.setAll(['kiwi', 'mango']);

// 初期状態に戻します
actions.reset();
```
