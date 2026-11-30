# FocusScope: Tab out of a portaled overlay is lost inside a shadow root

React Aria 3.53.1, React 19.2, with `enableShadowDOM()` on.

A non-modal overlay built from `useOverlay` and `FocusScope` (`restoreFocus`, `autoFocus`) is rendered through a portal
into a container next to the app (what `UNSAFE_PortalProvider` does). On the page, Tab off the overlay's last element
moves focus to the element after the trigger, and Shift+Tab off its first element to the element before it, as the
`FocusScope` comment describes. Inside a shadow root, focus is lost instead.

## Try it by hand

```sh
npm install
npm start
```

Open http://localhost:3000, or open the repo in
[StackBlitz](https://stackblitz.com/github/areddon/react-aria-shadow-root-tab-repro). The page renders inside a shadow
root and lists the steps:

1. Click **Open**. Focus moves to “First in panel”.
2. Press Tab once. Focus moves to “Last in panel”.
3. Press Tab again.

Expected: focus moves to “After trigger” and the overlay closes. In a shadow root, focus is lost and the overlay stays
open. The link at the top of the page switches to rendering on the page, where it works. The page shows where focus is
after each step.

## Run the check

```sh
npm install
npm run build
npm run check
```

`check.mjs` opens `public/index.html` with Playwright (Chromium and WebKit), opens the overlay with the keyboard, then
presses Tab on its last element and Shift+Tab on its first.

## Result

```
chromium page    Tab: focus=after open=false        Shift+Tab: focus=before open=false
chromium shadow  Tab: focus=BODY open=true          Shift+Tab: focus=after open=false
webkit   page    Tab: focus=after open=false        Shift+Tab: focus=before open=false
webkit   shadow  Tab: focus=BODY open=true          Shift+Tab: focus=BODY open=true
```

## Cause

In `useRestoreFocus`'s Tab handler (`packages/react-aria/src/focus/FocusScope.tsx`):

```ts
let focusedElement = ownerDocument.activeElement as FocusableElement;
```

Inside a shadow root, `document.activeElement` is the shadow host, so `isElementInChildScope(focusedElement, scopeRef)`
is false and the handler returns without handling the Tab. The browser then tabs from the overlay's position in the
DOM. The rest of the file reads the focused element with the shadow-aware `getActiveElement(ownerDocument)`.

Using `getActiveElement(ownerDocument)` on that line fixes it: with that change, both browsers give `after` and
`before` in a shadow root, as on the page.
