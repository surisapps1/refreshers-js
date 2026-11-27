# refreshers-js

Write plain `let` variables in a React / React Native component. When you assign to one, the component re-renders. No `useState`, no setters.

```tsx
import { refreshers } from 'refreshers-js';

export default function Counter() {
  let count = 0;
  refreshers([count]);

  return <Button title={`Tapped ${count}`} onPress={() => { count = count + 1; }} />;
}
```

Also included: `<AsyncView>`, which calls an async function and shows a loading, error or success view for you.

## Install

```bash
npm install refreshers-js
```

Needs React 18+. `react-native` is only needed if you use `<AsyncView>`.

## Setup (one line, do not skip)

`refreshers-js` has a small Babel plugin that rewrites your `let` variables. Add it to `babel.config.js`:

```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],        // or your own preset
    plugins: ['refreshers-js/babel'],      // <- add this
  };
};
```

Then restart your bundler with a cleared cache (Expo: `npx expo start --clear`). Without the plugin, `refreshers()` throws an error that tells you this.

## `refreshers([...])`

List the `let` variables that should re-render the component when they change. Call it once, near the top, with plain variable names.

```tsx
let email = '';
let busy = false;
refreshers([email, busy]);

// anywhere later:
busy = true;      // the component re-renders
```

## `executeOnce` and `executeOnChange`

```tsx
executeOnce(() => {
  // runs once after the first render; return a function to clean up
});

executeOnChange(() => {
  // runs after the first render and whenever `search` changes
}, [search]);
```

## `<AsyncView>`

Calls `api`, then renders exactly one of `loading`, `error` or `success`.

```tsx
import { AsyncView } from 'refreshers-js';

<AsyncView
  style={{ flex: 1 }}
  loading={Loading}                  // () => element
  error={ErrorView}                  // ({ error }) => element
  success={JobsList}                 // ({ data }) => element
  api={(signal) => fetchJobs(signal)}
  retries={2}
  refreshers={[{ refresher: search, delayMs: 250 }, { refresher: status }]}
/>
```

| Prop | Meaning |
|---|---|
| `api(signal)` | Your async function. `signal` is an `AbortSignal`, cancelled when the view unmounts or reloads. |
| `loading`, `error`, `success` | Components for the three states. `success` receives `{ data }`, `error` receives `{ error }` (a string). |
| `retries` | Extra attempts after the first failure. Default `0`. |
| `retryDelayMs` | Wait before the first retry; doubles each time. Default `1000`. |
| `refreshers` | Array of `{ refresher, delayMs? }`. The view reloads when any `refresher` value changes. |

`delayMs` (default `0`) debounces that one value: typing in a search box can wait 250 ms while a filter chip reloads at once. If several changed together, the longest `delayMs` wins. Keep the array length fixed between renders.

## Limits

- Variables listed in `refreshers([...])` must be plain `let` names, declared in the same component function.
- Objects and arrays are compared by reference. Assign a new array (`items = [...items, x]`) to trigger a re-render; changing it in place will not.
- Caching for `AsyncView` exists in the code but is switched off for now.

## License

MIT
