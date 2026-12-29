# getKeyboardHeight

`getKeyboardHeight` is a utility function that returns the current on-screen keyboard height in pixels.

This function uses the Visual Viewport API to calculate the keyboard height.
It assumes a modern environment where Visual Viewport is supported
(Safari / WKWebView 14+, Chrome / Android WebView 80+).

The keyboard height is computed as:
`window.innerHeight - visualViewport.height - visualViewport.offsetTop`

While the page is pinch-zoomed, the height is 0 if `visualViewport.height * visualViewport.scale`
still covers the layout viewport (`document.documentElement.clientHeight`), because nothing is hiding it.

The subtraction of `offsetTop` is required to correctly handle iOS behavior
where the visual viewport may shift vertically when the keyboard appears.

## Interface

```ts
function getKeyboardHeight(): number;
```

### Parameters

This function does not accept any parameters.

### Return Value

<Interface
  name=""
  type="number"
  description="The keyboard height in pixels. Returns 0 if the keyboard is not visible."
/>

## Example

```tsx
const height = getKeyboardHeight();

if (height > 0) {
  footer.style.paddingBottom = `${height}px`;
}
```
