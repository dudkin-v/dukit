# @dukit/form-core

Framework-agnostic form store with field-level subscriptions.

## Installation

```bash
npm install @dukit/form-core
```

## Quick start

```ts
import { createFormStore } from '@dukit/form-core';

const store = createFormStore({
  initialValues: { email: '', password: '' },
  validate: (values) => {
    const errors: Record<string, string> = {};

    if (!values.email) {
      errors.email = 'Required';
    }

    if (values.password.length < 8) {
      errors.password = 'Min 8 characters';
    }

    return errors;
  },
  onSubmit: async (values) => {
    await api.login(values);
  },
});

const result = await store.submit();
// { success: true } | { success: false; reason: 'validation' | 'submit_error' }
```

## API

### `createFormStore(options)`

| Option | Type | Description |
|---|---|---|
| `initialValues` | `T` | Initial form values |
| `onSubmit` | `(values: T) => MaybePromise<void>` | Called when form is valid and submitted |
| `validate` | `(values: T) => MaybePromise<FormErrors<T>>` | Optional validation function |
| `validateOn` | `ValidateOn \| ValidateOn[]` | When to trigger validation: `'submit'` (default), `'change'`, `'blur'` |

Returns a `FormStore<T>`.

---

### Values

```ts
store.getValues() // all values
store.getValue('address.city') // value at dot-path
store.setValue('address.city', 'Kharkiv')
store.setValues({ address: { city: 'Kharkiv' } })  // deep merge
```

Paths use dot notation: `'address.city'`, `'items.0.label'`.

---

### Errors

```ts
store.getErrors() // { name?: string, ... }
store.getError('name') // string | undefined

// manual error management (e.g. server errors)
store.setError('email', 'Already taken')
store.clearError('email')
store.clearErrors()
```

---

### Touched

```ts
store.touch('email') // mark field as touched (call on blur)
store.untouch('email')
store.isTouched('email') // boolean
store.getTouched() // full touched state
```

When `validateOn` includes `'blur'`, calling `touch()` triggers validation automatically.

---

### Meta

```ts
const { isDirty, isSubmitting, isValidating, submitCount } = store.getMeta();

store.getSnapshot() // returns full FormState<T> (values + errors + touched + meta)
store.isChanged()   // true if current values differ from initialValues (deep comparison)
```

| Field | Description |
|---|---|
| `isDirty` | `true` after any `setValue` / `setValues` |
| `isSubmitting` | `true` while `onSubmit` is running |
| `isValidating` | `true` while async `validate` is running |
| `submitCount` | increments on each submit attempt |

---

### Dirty tracking

```ts
store.isDirtyField('name') // compares current value with initialValues
store.getInitialValues() // returns a clone of initialValues
```

---

### Validate & Submit

```ts
const isValid = await store.validate() // runs validate(), updates errors

const result = await store.submit()
// validates first; calls onSubmit only if valid
// if already submitting, returns { success: false, reason: 'submit_error', error: Error }
```

`SubmitResult`:

```ts
type SubmitResult =
  | { success: true }
  | { success: false; reason: 'validation' | 'submit_error'; error?: unknown }
```

---

### Reset

```ts
store.reset() // reset to initialValues, clear errors & touched
store.reset({ initialValues: newValues, onSubmit }) // reset with new options
```

---

### Subscriptions

```ts
// global — fires on any state change
const unsubscribe = store.subscribe(() => {
  render(store.getSnapshot());
});

// field-level — fires only when that path (or its ancestors) change
const unsubscribe = store.subscribeToField('email', () => {
  renderEmailField(store.getValue('email'), store.getError('email'));
});

unsubscribe(); // unsubscribe
```

Field subscriptions react to value changes, error changes, and touched changes for that path. Parent-path subscribers are notified when a child path changes (`'address'` fires when `'address.city'` changes).

---

## Validation modes

```ts
// validate only on submit (default)
createFormStore({ ..., validateOn: 'submit' })

// validate on every keystroke
createFormStore({ ..., validateOn: 'change' })

// validate when field loses focus
createFormStore({ ..., validateOn: 'blur' })

// combine
createFormStore({ ..., validateOn: ['blur', 'submit'] })
```

---

## Usage with React

This package is framework-agnostic. For React integration see `@dukit/form-react`.

---

## Types

```ts
import type {
  FormStore,
  FormState,
  FormErrors,
  FormMeta,
  TouchedState,
  SubmitResult,
  ValidateOn,
  Path,
  PathValue,
  DeepPartial,
  MaybePromise,
  CreateFormStoreOptions,
  Listener,
} from '@dukit/form-core';
```

---

## Utilities

Internal helpers exported for advanced use cases:

```ts
import { deepGet, deepSet, deepMerge, deepEqual } from '@dukit/form-core';
```

| Function | Signature | Description |
|---|---|---|
| `deepGet` | `(obj, path) => unknown` | Read value at dot-path |
| `deepSet` | `(obj, path, value) => obj` | Immutably write value at dot-path |
| `deepMerge` | `(target, source) => obj` | Deep merge source into target |
| `deepEqual` | `(a, b) => boolean` | Deep equality check |
