# @dukit/form-zod

Zod adapter for `@dukit/form-core` and `@dukit/form-react`.

## Installation

```bash
npm install @dukit/form-zod @dukit/form-core zod
```

## Quick start

```ts
import { zodValidator } from '@dukit/form-zod';
import { z } from 'zod';

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Min 8 characters'),
});

const form = useForm({
  initialValues: { email: '', password: '' },
  validate: zodValidator(schema),
  onSubmit: async (values) => {
    await api.login(values);
  },
});
```

## API

### `zodValidator(schema)`

Takes a Zod schema and returns a `validate` function compatible with `@dukit/form-core`.

```ts
zodValidator<T>(schema: ZodType<T>): (values: T) => Promise<FormErrors<T>>
```

Uses `safeParseAsync` internally, so async refinements (`refine(async () => ...)`) work out of the box alongside sync schemas.

---

## Error mapping

Zod issues are mapped to `FormErrors<T>` by their `path` array. Each issue becomes a string at the corresponding nested key.

| Zod issue path | Resulting error location |
|---|---|
| `['email']` | `errors.email` |
| `['address', 'city']` | `errors.address.city` |
| `['tags', 1, 'label']` | `errors.tags[1].label` |

When multiple issues share the same path, the first one wins (Zod returns issues in declaration order).

Form-level refinements with an empty `path` are ignored — `FormErrors<T>` has no slot for them. Use `form.setError` to surface server-side or cross-field errors manually.

---

## Patterns

### Nested objects

```ts
const schema = z.object({
  address: z.object({
    city: z.string().min(1, 'Required'),
    zip: z.string().regex(/^\d{5}$/, 'Invalid zip'),
  }),
});

// errors.address.city, errors.address.zip
```

### Arrays of objects

```ts
const schema = z.object({
  tags: z.array(
    z.object({ label: z.string().min(1, 'Required') })
  ),
});

// errors.tags[0].label, errors.tags[2].label, ...
```

### Async refinements

```ts
const schema = z.object({
  username: z.string().refine(
    async (v) => !(await db.userExists(v)),
    { message: 'Already taken' }
  ),
});

// zodValidator handles async automatically
```

### Cross-field validation

Zod's form-level `refine` produces issues with an empty path, which are dropped. For cross-field errors use a field-level `superRefine` instead:

```ts
const schema = z
  .object({ password: z.string(), confirm: z.string() })
  .superRefine(({ password, confirm }, ctx) => {
    if (password !== confirm) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirm'],
        message: 'Passwords do not match',
      });
    }
  });
```

### Server errors after submit

```ts
const form = useForm({
  validate: zodValidator(schema),
  onSubmit: async (values) => {
    try {
      await api.save(values);
    } catch (err) {
      form.setError('email', 'Already taken');
    }
  },
});
```
