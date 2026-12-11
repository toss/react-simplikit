# useCopyToClipboard

`useCopyToClipboard` は、テキストをクリップボードにコピーし、コピーに成功したかどうかを返す React フックです。
Clipboard API を使用し、HTTP で配信されるページやクリップボードの権限がないアプリ内ブラウザーのように、この API が存在しない、または書き込みを拒否する環境では `document.execCommand('copy')` にフォールバックします。

## インターフェース

```ts
function useCopyToClipboard(
  options?: UseCopyToClipboardOptions
): UseCopyToClipboardReturn;
```

### パラメータ

<Interface
  name="options"
  type="UseCopyToClipboardOptions"
  description="フックのオプションです。"
  :nested="[
    {
      name: 'options.resetDelayMs',
      type: 'number',
      required: false,
      defaultValue: '2000',
      description:
        'コピーに成功したあと、<code>isCopied</code> が <code>true</code> のままになる時間（ミリ秒）です。',
    },
  ]"
/>

### 戻り値

<Interface
  name=""
  type="UseCopyToClipboardReturn"
  description="コピーの状態とコピー関数を持つオブジェクトです。"
  :nested="[
    {
      name: 'isCopied',
      type: 'boolean',
      required: false,
      description:
        'コピーに成功してから <code>resetDelayMs</code> の間は <code>true</code>、それ以外は <code>false</code> です。',
    },
    {
      name: 'copy',
      type: '(text: string) => Promise<boolean>',
      required: false,
      description:
        'テキストをコピーする関数です。成功すると <code>true</code>、失敗すると <code>false</code> で解決され、拒否されることはありません。',
    },
  ]"
/>

## 使用例

### コピー後にボタンのラベルを変える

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

### 結果をトーストで表示する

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

## 注意事項

- **ユーザー操作**：ブラウザーは、クリックなどのユーザー操作を処理している間だけコピーを許可します。`copy` はイベントハンドラー内で直接呼び出してください。リクエストの完了後など、`await` のあとに実行されるコピーは拒否されることがあり、特に Safari でよく起こります。
- **フォールバック**：フォールバックでは、非表示の `textarea` を選択してコピーしたあと、その `textarea` を削除し、元々フォーカスされていた要素にフォーカスを戻します。
