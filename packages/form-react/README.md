# @dukit/form-react

React adapter for @dukit/form-core

## Installation

```bash
npm install @dukit/form-react @dukit/form-core
```

Requires React >= 18.

## Quick start

```tsx
import { useForm, useField } from '@dukit/form-react';

interface LoginForm {
  email: string;
  password: string;
}

function LoginForm() {
  const form = useForm<LoginForm>({
    initialValues: {
      email: '',
      password: '',
    },
    validate: ({ email, password }) => {
      const errors: Partial<Record<keyof LoginForm, string>> = {};

      if (!email) {
        errors.email = 'Required';
      }

      if (password.length < 8) {
        errors.password = 'Min 8 characters';
      }

      return errors;
    },
    onSubmit: async (values) => {
      await api.login(values);
    },
  });

  const email = useField(form, 'email');
  const password = useField(form, 'password');

  return (
    <form onSubmit={form.onSubmit}>
      <input
        value={email.value}
        onChange={(e) => email.onChange(e.target.value)}
        onBlur={email.onBlur}
      />
      {email.touched && email.error && <p>{email.error}</p>}

      <input
        type="password"
        value={password.value}
        onChange={(e) => password.onChange(e.target.value)}
        onBlur={password.onBlur}
      />
      {password.touched && password.error && <p>{password.error}</p>}

      <button type="submit">Login</button>
    </form>
  );
}
```

## API

### `useForm(options)`

Creates a form store and returns it alongside `handleSubmit`. The store is created once and persists across re-renders.

```ts
const form = useForm({
  initialValues: { name: '', age: 0 },
  onSubmit: async (values) => { /* ... */ },
  validate: (values) => { /* return errors */ },
  validateOn: 'blur', // 'submit' | 'change' | 'blur' | ValidateOn[]
});
```

| Option | Type | Default | Description |
|---|---|---|---|
| `initialValues` | `T` | — | Initial form values |
| `onSubmit` | `(values: T) => MaybePromise<void>` | — | Called when the form is valid and submitted |
| `validate` | `(values: T) => MaybePromise<FormErrors<T>>` | — | Optional validation function |
| `validateOn` | `ValidateOn \| ValidateOn[]` | `'submit'` | When to trigger validation |
| `enableReinitialize` | `boolean` | `false` | When `true`, the form resets to new `initialValues` if they change between renders |

Returns `FormStore<T> & { onSubmit: (e?: FormEvent) => void }`.

`onSubmit` calls `e.preventDefault()` and runs `form.submit()`. Pass it directly to `<form onSubmit>`.

---

### `useField(form, path)`

Subscribes to a single field. Only re-renders when that field's value, error, or touched state changes.

```ts
const { value, error, touched, onChange, onBlur } = useField(form, 'email');
```

| Return | Type | Description |
|---|---|---|
| `value` | `PathValue<T, P>` | Current value at `path` |
| `error` | `string \| undefined` | Current error at `path` |
| `touched` | `boolean` | Whether the field has been blurred |
| `onChange` | `(value) => void` | Updates the value; triggers validate if `validateOn` includes `'change'` |
| `onBlur` | `() => void` | Marks field as touched; triggers validate if `validateOn` includes `'blur'` |

---

### `useFormMeta(form)`

Subscribes to form meta. Re-renders when any meta field changes.

```ts
const { isDirty, isSubmitting, isValidating, submitCount } = useFormMeta(form);

return (
  <button type="submit" disabled={isSubmitting}>
    {isSubmitting ? 'Saving...' : 'Save'}
  </button>
);
```

---

### `useFormSelector(form, selector)`

Subscribes to a derived value from the form snapshot. Re-renders on every global state change.

```ts
const name = useFormSelector(form, (state) => state.values.name);
const hasErrors = useFormSelector(form, (state) => Object.keys(state.errors).length > 0);
```

---

### `FormProvider` / `useFormContext`

Puts the form into context so child components can access it without prop drilling.

```tsx
function Page() {
  const form = useForm({ initialValues: { name: '' }, onSubmit: save });

  return (
    <FormProvider form={form}>
      <NameField />
      <SubmitButton />
    </FormProvider>
  );
}

function NameField() {
  const form = useFormContext<{ name: string }>();
  const field = useField(form, 'name');
  return <input value={field.value} onChange={(e) => field.onChange(e.target.value)} />;
}
```

`useFormContext` throws if called outside `<FormProvider>`. Use `useOptionalFormContext` when the provider is optional:

```ts
const form = useOptionalFormContext<T>(); // returns null if no provider
```

---

### `<Field>`

Render-prop component. Takes a `form` prop or reads from `<FormProvider>`.

```tsx
<Field name="email" form={form}>
  {({ value, error, touched, onChange, onBlur }) => (
    <div>
      <input value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
      {touched && error && <p>{error}</p>}
    </div>
  )}
</Field>
```

---

### `<FieldArray>`

Render-prop component for array fields. Provides `append`, `remove`, `replace` helpers.

```tsx
<FieldArray name="tags" form={form}>
  {({ items, append, remove, replace }) => (
    <ul>
      {items.map((tag, i) => (
        <li key={i}>
          <span>{tag}</span>
          <button onClick={() => remove(i)}>✕</button>
        </li>
      ))}
      <button onClick={() => append('')}>Add tag</button>
    </ul>
  )}
</FieldArray>
```

| Helper | Signature | Description |
|---|---|---|
| `items` | `E[]` | Current array value |
| `append` | `(item: E) => void` | Adds item at the end |
| `remove` | `(index: number) => void` | Removes item by index |
| `replace` | `(index: number, item: E) => void` | Replaces item by index |

---

## Validation modes

```tsx
// validate only on submit (default)
useForm({ ..., validateOn: 'submit' })

// validate on every keystroke
useForm({ ..., validateOn: 'change' })

// validate when field loses focus (onBlur)
useForm({ ..., validateOn: 'blur' })

// combine modes
useForm({ ..., validateOn: ['blur', 'submit'] })
```

---

## Patterns

### Show errors only after touch

```tsx
const { value, error, touched, onChange, onBlur } = useField(form, 'email');

return (
  <>
    <input value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
    {touched && error && <p className="error">{error}</p>}
  </>
);
```

### Server-side errors

```tsx
const onSubmit = async (values) => {
  try {
    await api.save(values);
  } catch (err) {
    form.setError('email', 'Already taken');
  }
};
```

### Disable submit while submitting

```tsx
const { isSubmitting } = useFormMeta(form);
<button disabled={isSubmitting}>Save</button>
```

### Reset the form

```tsx
<button type="button" onClick={() => form.reset()}>Cancel</button>
// or reset to new values:
<button onClick={() => form.reset(serverValues)}>Reload</button>
```

### Nested objects

```tsx
type Address = { city: string; zip: string };
type UserForm = { name: string; address: Address };

const city = useField(form, 'address.city');
```

Paths use dot notation: `'address.city'`, `'items.0.label'`.

---

## Types

```ts
import type {
  UseFormOptions,
  UseFormReturn,
  UseFieldReturn,
} from '@dukit/form-react';
```
