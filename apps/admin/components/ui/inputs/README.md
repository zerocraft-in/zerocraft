# Form inputs

Custom Input, Textarea, InputGroup and InputOTP. No Tailwind, plain CSS files, framer-motion for the small animations.
Modeled on the shadcn/ui component APIs (names and composition), rebuilt without Tailwind or extra libraries.

Needs: `react` 19, `framer-motion`. Drop the folder in `components/ui/inputs/`.
Colors come from `tokens.css` (light, dark, and `data-theme`). Point the `--zc-field-*` variables at your tokens.
Class names start with `zc-ui-`, so they do not clash with the existing `.zc-input`.

## Shared props

| Prop | Where | What it does |
| --- | --- | --- |
| `invalid` | all | Red border, `aria-invalid`, and a short shake when it turns true |
| `align` | Input, Textarea, InputGroupInput/Textarea | Text alignment: `start`, `center`, `end` |
| `align` | InputGroupAddon | Position: `inline-start` (default), `inline-end`, `block-start`, `block-end` |
| `align` | InputOTP | Where the slots sit in the row: `start`, `center`, `end` |
| `value` / `onValueChange` | Input, Textarea | Controlled. `onChange` still works too |
| `defaultValue` | all | Uncontrolled |
| `ref` | all | Forwarded to the real input, textarea, group or hidden OTP input |

## Input and Textarea

```tsx
const [name, setName] = useState("");

<Input value={name} onValueChange={setName} invalid={name.length === 0} placeholder="Workspace name" />
<Textarea autoResize defaultValue="" align="start" />
```

## InputGroup

Put the control first in the DOM, then the addons. `align` places them.

```tsx
<InputGroup invalid={!valid}>
  <InputGroupInput placeholder="Search" />
  <InputGroupAddon><SearchIcon /></InputGroupAddon>
  <InputGroupAddon align="inline-end">
    <InputGroupButton>Go</InputGroupButton>
  </InputGroupAddon>
</InputGroup>

<InputGroup>
  <InputGroupTextarea autoResize placeholder="Write a note" />
  <InputGroupAddon align="block-end">
    <InputGroupText>0/280</InputGroupText>
    <InputGroupButton variant="default">Post</InputGroupButton>
  </InputGroupAddon>
</InputGroup>
```

Use `inline-*` with an input and `block-*` with a textarea. Clicking an icon or text in an addon focuses the control.

## InputOTP

```tsx
const [code, setCode] = useState("");

<InputOTP maxLength={6} value={code} onChange={setCode} onComplete={verify} invalid={failed} align="center">
  <InputOTPGroup>
    <InputOTPSlot index={0} /><InputOTPSlot index={1} /><InputOTPSlot index={2} />
  </InputOTPGroup>
  <InputOTPSeparator />
  <InputOTPGroup>
    <InputOTPSlot index={3} /><InputOTPSlot index={4} /><InputOTPSlot index={5} />
  </InputOTPGroup>
</InputOTP>
```

`pattern` is a regex source tested per character. Use `REGEXP_ONLY_DIGITS` (default), `REGEXP_ONLY_CHARS`
or `REGEXP_ONLY_DIGITS_AND_CHARS`. Pasting and SMS autofill work, because one hidden input receives the text.
The code is edited from the end: type to add, Backspace to remove.

## Motion

- `invalid` turning true shakes the field once.
- InputGroupButton presses in slightly on tap.
- OTP characters pop in, and the focus ring slides between slots.
- `prefers-reduced-motion` turns the movement off.
