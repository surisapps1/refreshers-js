# refreshers-js

Plain `let` variables for React and React Native. Assign a variable and the screen updates. No `useState`, no setters.

Also includes `<AsyncView>`: load data and show loading, error and success for you.

## Before and after

**State**

<table>
<tr>
<td width="50%" valign="top"><img src="docs/state-before.svg" alt="useState version"></td>
<td width="50%" valign="top"><img src="docs/state-after.svg" alt="refreshers-js version"></td>
</tr>
</table>

**Loading data**

<table>
<tr>
<td width="50%" valign="top"><img src="docs/async-before.svg" alt="useEffect version"></td>
<td width="50%" valign="top"><img src="docs/async-after.svg" alt="AsyncView version"></td>
</tr>
</table>

## Setup

- Install: `npm install refreshers-js`
- Add the Babel plugin in `babel.config.js`: `plugins: ['refreshers-js/babel']`
- Restart with a clean cache: `npx expo start --clear`
- Import what you need: `import { refreshers, AsyncView } from 'refreshers-js'`

## refreshers

- Declare state with `let`, then list the variables once: `refreshers([email, busy])`
- Assign to change them: `busy = true`. The screen re-renders.
- Arrays and plain objects work too: `items.push(x)` or `user.name = 'Asha'` re-renders.
- `Map`, `Set` and `Date` are different: assign a new one.

## AsyncView

- `api` is your async function. It gets an `AbortSignal`.
- `loading`, `error` and `success` are components. `success` receives `{ data }`.
- `refreshers` reloads the view when a value changes: `[{ refresher: search, delayMs: 250 }]`
- `delayMs` is optional (default 0). Use it to wait while someone types.
- Optional: `retries` and `retryDelayMs` for failed requests.

## License

MIT
