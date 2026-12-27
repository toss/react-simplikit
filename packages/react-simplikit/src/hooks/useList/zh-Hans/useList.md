# useList

一个将数组作为状态进行管理的 React Hook。它提供高效的状态管理和稳定的操作函数。
初始值和 `setAll` 均接受可变数组和只读数组。

## 接口

```ts
function useList<T>(initialValue: readonly T[] = []): UseListReturn<T>;
```

### 参数

<Interface name="initialValue" type="readonly T[]" description="数组的初始值。" />

### 返回值

<Interface
  name=""
  type="UseListReturn<T>"
  description="包含数组状态及其操作函数的元组。"
  :nested="[
    {
      name: 'list',
      type: 'ReadonlyArray<T>',
      required: false,
      description: '当前的数组状态。',
    },
    {
      name: 'actions.push',
      type: '(value: T) => void',
      required: false,
      description: '将一个值追加到列表末尾。',
    },
    {
      name: 'actions.insertAt',
      type: '(index: number, value: T) => void',
      required: false,
      description: '在指定索引处插入一个值。',
    },
    {
      name: 'actions.updateAt',
      type: '(index: number, value: T) => void',
      required: false,
      description:
        '更新指定索引处的值。负索引与 <code>insertAt</code> 和 <code>removeAt</code> 一样从末尾倒数。如果索引不是整数，或从末尾倒数后仍小于 0，则列表保持不变。超出末尾的索引会像普通数组一样在该位置赋值，中间留下空槽。',
    },
    {
      name: 'actions.removeAt',
      type: '(index: number) => void',
      required: false,
      description: '移除指定索引处的值。',
    },
    {
      name: 'actions.setAll',
      type: '(values: readonly T[]) => void',
      required: false,
      description: '用新数组替换整个列表。',
    },
    {
      name: 'actions.reset',
      type: '() => void',
      required: false,
      description: '将列表重置为其初始状态。',
    },
  ]"
/>

## 示例

```tsx
const [list, actions] = useList(['apple', 'banana']);

// Add an item
actions.push('cherry');

// Insert at index
actions.insertAt(1, 'grape');

// Update at index
actions.updateAt(0, 'orange');

// Remove at index
actions.removeAt(2);

// Replace all
actions.setAll(['kiwi', 'mango']);

// Reset to initial state
actions.reset();
```
