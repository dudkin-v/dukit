import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFormStore } from '../store.js';
import type { FormErrors } from '../types.js';

type User = {
    name: string;
    age: number;
    address: { city: string; zip: string };
};

const initialValues: User = {
    name: 'Alice',
    age: 30,
    address: { city: 'Kharkiv', zip: '01001' },
};

function makeStore(overrides?: Partial<Parameters<typeof createFormStore<User>>[0]>) {
    return createFormStore<User>({
        initialValues,
        onSubmit: vi.fn(),
        ...overrides,
    });
}

describe('getters', () => {
    it('getValues returns initial values', () => {
        const store = makeStore();
        expect(store.getValues()).toEqual(initialValues);
    });

    it('getValue returns value at path', () => {
        const store = makeStore();
        expect(store.getValue('name')).toBe('Alice');
        expect(store.getValue('address.city')).toBe('Kharkiv');
    });

    it('getErrors returns empty object initially', () => {
        expect(makeStore().getErrors()).toEqual({});
    });

    it('getError returns undefined initially', () => {
        expect(makeStore().getError('name')).toBeUndefined();
    });

    it('getMeta returns initial meta', () => {
        const meta = makeStore().getMeta();
        expect(meta.isDirty).toBe(false);
        expect(meta.isSubmitting).toBe(false);
        expect(meta.isValidating).toBe(false);
        expect(meta.submitCount).toBe(0);
    });

    it('getSnapshot returns full state', () => {
        const store = makeStore();
        const snap = store.getSnapshot();
        expect(snap.values).toEqual(initialValues);
        expect(snap.errors).toEqual({});
        expect(snap.touched).toEqual({});
    });

    it('getInitialValues returns a clone of initial values', () => {
        const store = makeStore();
        const iv = store.getInitialValues();
        expect(iv).toEqual(initialValues);
        expect(iv).not.toBe(store.getValues());
    });

    it('isDirtyField returns false initially', () => {
        expect(makeStore().isDirtyField('name')).toBe(false);
    });

    it('isDirtyField returns true after setValue', () => {
        const store = makeStore();
        store.setValue('name', 'Bob');
        expect(store.isDirtyField('name')).toBe(true);
        expect(store.isDirtyField('age')).toBe(false);
    });
});

describe('setValue / setValues', () => {
    it('updates a top-level value', () => {
        const store = makeStore();
        store.setValue('name', 'Bob');
        expect(store.getValue('name')).toBe('Bob');
    });

    it('updates a nested value', () => {
        const store = makeStore();
        store.setValue('address.city', 'Lviv');
        expect(store.getValue('address.city')).toBe('Lviv');
    });

    it('marks isDirty after setValue', () => {
        const store = makeStore();
        store.setValue('name', 'Bob');
        expect(store.getMeta().isDirty).toBe(true);
    });

    it('setValues deep-merges partial object', () => {
        const store = makeStore();
        store.setValues({ address: { city: 'Odesa' } });
        expect(store.getValue('address.city')).toBe('Odesa');
        expect(store.getValue('address.zip')).toBe('01001');
    });

    it('setValues marks isDirty', () => {
        const store = makeStore();
        store.setValues({ name: 'X' });
        expect(store.getMeta().isDirty).toBe(true);
    });

    it('notifies field listener on setValue', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribeToField('name', cb);
        store.setValue('name', 'Bob');
        expect(cb).toHaveBeenCalledOnce();
    });

    it('notifies parent field listener on nested setValue', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribeToField('address', cb);
        store.setValue('address.city', 'Lviv');
        expect(cb).toHaveBeenCalledOnce();
    });

    it('notifies global listener on setValue', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribe(cb);
        store.setValue('name', 'Bob');
        expect(cb).toHaveBeenCalledOnce();
    });

    it('notifies global listener on setValues', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribe(cb);
        store.setValues({ name: 'X' });
        expect(cb).toHaveBeenCalledOnce();
    });

    it('deduplicates listener subscribed to both field and global', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribe(cb);
        store.subscribeToField('name', cb);
        store.setValue('name', 'Bob');
        expect(cb).toHaveBeenCalledOnce();
    });
});

describe('reset', () => {
    it('resets to initial values', () => {
        const store = makeStore();
        store.setValue('name', 'Bob');
        store.reset();
        expect(store.getValue('name')).toBe('Alice');
    });

    it('resets to provided values', () => {
        const store = makeStore();
        store.reset({ ...initialValues, name: 'Charlie' });
        expect(store.getValue('name')).toBe('Charlie');
    });

    it('clears errors and touched on reset', () => {
        const store = makeStore();
        store.setError('name', 'required');
        store.touch('name');
        store.reset();
        expect(store.getError('name')).toBeUndefined();
        expect(store.isTouched('name')).toBe(false);
    });

    it('resets isDirty to false', () => {
        const store = makeStore();
        store.setValue('name', 'Bob');
        store.reset();
        expect(store.getMeta().isDirty).toBe(false);
    });

    it('notifies all listeners on reset', () => {
        const store = makeStore();
        const globalCb = vi.fn();
        const fieldCb = vi.fn();
        store.subscribe(globalCb);
        store.subscribeToField('name', fieldCb);
        store.reset();
        expect(globalCb).toHaveBeenCalledOnce();
        expect(fieldCb).toHaveBeenCalledOnce();
    });

    it('deduplicates on reset when listener subscribed to field and global', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribe(cb);
        store.subscribeToField('name', cb);
        store.reset();
        expect(cb).toHaveBeenCalledOnce();
    });
});

describe('touched', () => {
    it('isTouched returns false initially', () => {
        expect(makeStore().isTouched('name')).toBe(false);
    });

    it('touch marks field as touched', () => {
        const store = makeStore();
        store.touch('name');
        expect(store.isTouched('name')).toBe(true);
    });

    it('untouch marks field as untouched', () => {
        const store = makeStore();
        store.touch('name');
        store.untouch('name');
        expect(store.isTouched('name')).toBe(false);
    });

    it('getTouched returns full touched state', () => {
        const store = makeStore();
        store.touch('name');
        expect(store.getTouched()).toEqual({ name: true });
    });

    it('touch notifies field listener', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribeToField('name', cb);
        store.touch('name');
        expect(cb).toHaveBeenCalledOnce();
    });

    it('untouch notifies field listener', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribeToField('name', cb);
        store.untouch('name');
        expect(cb).toHaveBeenCalledOnce();
    });
});

describe('setError / clearError / clearErrors', () => {
    it('setError sets an error and getError returns it', () => {
        const store = makeStore();
        store.setError('name', 'required');
        expect(store.getError('name')).toBe('required');
    });

    it('clearError removes an error', () => {
        const store = makeStore();
        store.setError('name', 'required');
        store.clearError('name');
        expect(store.getError('name')).toBeUndefined();
    });

    it('clearErrors removes all errors', () => {
        const store = makeStore();
        store.setError('name', 'required');
        store.setError('age', 'invalid');
        store.clearErrors();
        expect(store.getErrors()).toEqual({});
    });

    it('setError notifies field listener', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribeToField('name', cb);
        store.setError('name', 'err');
        expect(cb).toHaveBeenCalledOnce();
    });

    it('clearError notifies field listener', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribeToField('name', cb);
        store.clearError('name');
        expect(cb).toHaveBeenCalledOnce();
    });

    it('clearErrors notifies field listeners for cleared paths', () => {
        const store = makeStore();
        store.setError('name', 'err');
        const cb = vi.fn();
        store.subscribeToField('name', cb);
        store.clearErrors();
        expect(cb).toHaveBeenCalledOnce();
    });

    it('clearErrors with no errors still notifies global listener', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribe(cb);
        store.clearErrors();
        expect(cb).toHaveBeenCalledOnce();
    });

    it('getError returns undefined for non-string deep value', () => {
        const store = makeStore();
        store.setError('address' as never, { city: 'err' } as never);
        expect(store.getError('address' as never)).toBeUndefined();
    });
});

describe('validate', () => {
    it('returns true when no validate function is provided', async () => {
        const store = makeStore();
        expect(await store.validate()).toBe(true);
    });

    it('returns true and sets no errors for valid form', async () => {
        const store = makeStore({ validate: async () => ({}) });
        expect(await store.validate()).toBe(true);
        expect(store.getErrors()).toEqual({});
    });

    it('returns false and sets errors for invalid form', async () => {
        const store = makeStore({
            validate: async () => ({ name: 'required' }),
        });
        expect(await store.validate()).toBe(false);
        expect(store.getError('name')).toBe('required');
    });

    it('notifies field listener when error appears', async () => {
        const store = makeStore({ validate: async () => ({ name: 'required' }) });
        const cb = vi.fn();
        store.subscribeToField('name', cb);
        await store.validate();
        expect(cb).toHaveBeenCalled();
    });

    it('notifies field listener when error is cleared after second validate', async () => {
        let hasError = true;
        const store = makeStore({ validate: async () => (hasError ? { name: 'required' } : {}) });
        await store.validate(); // sets error
        const cb = vi.fn();
        store.subscribeToField('name', cb);
        hasError = false;
        await store.validate(); // clears error
        expect(cb).toHaveBeenCalled();
    });

    it('notifies global listener about isValidating transitions', async () => {
        const store = makeStore({ validate: async () => ({}) });
        const cb = vi.fn();
        store.subscribe(cb);
        await store.validate();
        expect(cb).toHaveBeenCalledTimes(2); // isValidating: true, then false
    });

    it('returns false and resets isValidating when validate throws', async () => {
        const store = makeStore({
            validate: async () => {
                throw new Error('oops');
            },
        });
        const result = await store.validate();
        expect(result).toBe(false);
        expect(store.getMeta().isValidating).toBe(false);
    });

    it('ignores stale results from concurrent validate calls', async () => {
        let resolveFirst!: (v: FormErrors<User>) => void;
        let resolveSecond!: (v: FormErrors<User>) => void;

        const validateFn = vi
            .fn()
            .mockReturnValueOnce(
                new Promise<FormErrors<User>>((r) => {
                    resolveFirst = r;
                }),
            )
            .mockReturnValueOnce(
                new Promise<FormErrors<User>>((r) => {
                    resolveSecond = r;
                }),
            );

        const store = createFormStore<User>({ initialValues, validate: validateFn, onSubmit: vi.fn() });

        const p1 = store.validate();
        const p2 = store.validate();

        resolveSecond({ name: 'from second' });
        await p2;
        expect(store.getError('name')).toBe('from second');

        resolveFirst({ name: 'from first' });
        await p1;
        // stale — must not overwrite second result
        expect(store.getError('name')).toBe('from second');
    });

    it('stale rejected validate does not reset isValidating if superseded', async () => {
        let rejectFirst!: (e: unknown) => void;
        let resolveSecond!: (v: FormErrors<User>) => void;

        const validateFn = vi
            .fn()
            .mockReturnValueOnce(
                new Promise<FormErrors<User>>((_, r) => {
                    rejectFirst = r;
                }),
            )
            .mockReturnValueOnce(
                new Promise<FormErrors<User>>((r) => {
                    resolveSecond = r;
                }),
            );

        const store = createFormStore<User>({ initialValues, validate: validateFn, onSubmit: vi.fn() });

        const p1 = store.validate();
        store.validate();

        rejectFirst(new Error('fail'));
        await p1;

        // second is still in flight — isValidating should remain true
        expect(store.getMeta().isValidating).toBe(true);

        resolveSecond({});
        await resolveSecond;
    });
});

describe('validateOn', () => {
    it('triggers validate on setValue when validateOn includes change', async () => {
        const validateFn = vi.fn().mockResolvedValue({});
        const store = createFormStore<User>({
            initialValues,
            validate: validateFn,
            onSubmit: vi.fn(),
            validateOn: 'change',
        });
        store.setValue('name', 'Bob');
        await vi.waitUntil(() => validateFn.mock.calls.length > 0);
        expect(validateFn).toHaveBeenCalled();
    });

    it('triggers validate on setValues when validateOn includes change', async () => {
        const validateFn = vi.fn().mockResolvedValue({});
        const store = createFormStore<User>({
            initialValues,
            validate: validateFn,
            onSubmit: vi.fn(),
            validateOn: ['change'],
        });
        store.setValues({ name: 'Bob' });
        await vi.waitUntil(() => validateFn.mock.calls.length > 0);
        expect(validateFn).toHaveBeenCalled();
    });

    it('triggers validate on touch when validateOn includes blur', async () => {
        const validateFn = vi.fn().mockResolvedValue({});
        const store = createFormStore<User>({
            initialValues,
            validate: validateFn,
            onSubmit: vi.fn(),
            validateOn: 'blur',
        });
        store.touch('name');
        await vi.waitUntil(() => validateFn.mock.calls.length > 0);
        expect(validateFn).toHaveBeenCalled();
    });

    it('does not trigger validate on setValue when validateOn is submit', () => {
        const validateFn = vi.fn().mockResolvedValue({});
        const store = createFormStore<User>({
            initialValues,
            validate: validateFn,
            onSubmit: vi.fn(),
            validateOn: 'submit',
        });
        store.setValue('name', 'Bob');
        expect(validateFn).not.toHaveBeenCalled();
    });
});

describe('submit', () => {
    it('calls onSubmit with current values on success', async () => {
        const onSubmit = vi.fn();
        const store = makeStore({ onSubmit });
        await store.submit();
        expect(onSubmit).toHaveBeenCalledWith(initialValues);
    });

    it('returns success: true on success', async () => {
        const store = makeStore({ onSubmit: vi.fn() });
        expect(await store.submit()).toEqual({ success: true });
    });

    it('increments submitCount on success', async () => {
        const store = makeStore({ onSubmit: vi.fn() });
        await store.submit();
        expect(store.getMeta().submitCount).toBe(1);
    });

    it('clears errors after successful submit', async () => {
        const store = makeStore({ onSubmit: vi.fn() });
        store.setError('name', 'err');
        await store.submit();
        expect(store.getError('name')).toBeUndefined();
    });

    it('notifies field listener when errors are cleared after submit', async () => {
        const store = makeStore({ onSubmit: vi.fn() });
        store.setError('name', 'err');
        const cb = vi.fn();
        store.subscribeToField('name', cb);
        await store.submit();
        expect(cb).toHaveBeenCalled();
    });

    it('notifies global listener when no errors to clear after submit', async () => {
        const store = makeStore({ onSubmit: vi.fn() });
        const cb = vi.fn();
        store.subscribe(cb);
        await store.submit();
        expect(cb).toHaveBeenCalled();
    });

    it('returns validation failure when form is invalid', async () => {
        const store = makeStore({ validate: async () => ({ name: 'required' }) });
        const result = await store.submit();
        expect(result).toEqual({ success: false, reason: 'validation' });
    });

    it('does not call onSubmit when validation fails', async () => {
        const onSubmit = vi.fn();
        const store = makeStore({
            validate: async () => ({ name: 'required' }),
            onSubmit,
        });
        await store.submit();
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('increments submitCount on validation failure', async () => {
        const store = makeStore({ validate: async () => ({ name: 'required' }) });
        await store.submit();
        expect(store.getMeta().submitCount).toBe(1);
    });

    it('returns submit_error when onSubmit throws', async () => {
        const store = makeStore({
            onSubmit: async () => {
                throw new Error('network error');
            },
        });
        const result = await store.submit();
        expect(result).toEqual({
            success: false,
            reason: 'submit_error',
            error: expect.any(Error),
        });
    });

    it('resets isSubmitting to false after onSubmit throws', async () => {
        const store = makeStore({
            onSubmit: async () => {
                throw new Error('fail');
            },
        });
        await store.submit();
        expect(store.getMeta().isSubmitting).toBe(false);
    });

    it('guards against concurrent submit calls', async () => {
        let resolve!: () => void;
        const onSubmit = vi.fn().mockReturnValue(new Promise<void>((r) => { resolve = r; }));
        const store = makeStore({ onSubmit });

        const p1 = store.submit();
        const p2 = store.submit();

        const result2 = await p2;
        expect(result2).toEqual({
            success: false,
            reason: 'submit_error',
            error: expect.any(Error),
        });
        expect(onSubmit).toHaveBeenCalledOnce();

        resolve();
        await p1;
    });

    it('sets isSubmitting during submit', async () => {
        let capturedIsSubmitting = false;
        const store = makeStore({
            onSubmit: async () => {
                capturedIsSubmitting = store.getMeta().isSubmitting;
            },
        });
        await store.submit();
        expect(capturedIsSubmitting).toBe(true);
    });
});

describe('subscribe / subscribeToField', () => {
    it('subscribe returns an unsubscribe function', () => {
        const store = makeStore();
        const cb = vi.fn();
        const unsub = store.subscribe(cb);
        unsub();
        store.setValue('name', 'Bob');
        expect(cb).not.toHaveBeenCalled();
    });

    it('subscribeToField notifies on field change', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribeToField('name', cb);
        store.setValue('name', 'Bob');
        expect(cb).toHaveBeenCalledOnce();
    });

    it('subscribeToField does not notify for unrelated field', () => {
        const store = makeStore();
        const cb = vi.fn();
        store.subscribeToField('age', cb);
        store.setValue('name', 'Bob');
        expect(cb).not.toHaveBeenCalled();
    });

    it('subscribeToField unsubscribe removes listener', () => {
        const store = makeStore();
        const cb = vi.fn();
        const unsub = store.subscribeToField('name', cb);
        unsub();
        store.setValue('name', 'Bob');
        expect(cb).not.toHaveBeenCalled();
    });

    it('unsubscribing one of two field listeners does not affect the other', () => {
        const store = makeStore();
        const cb1 = vi.fn();
        const cb2 = vi.fn();
        const unsub1 = store.subscribeToField('name', cb1);
        store.subscribeToField('name', cb2);
        unsub1();
        store.setValue('name', 'Bob');
        expect(cb1).not.toHaveBeenCalled();
        expect(cb2).toHaveBeenCalledOnce();
    });

    it('cleans up fieldListeners map when last subscriber unsubscribes', () => {
        const store = makeStore();
        const cb = vi.fn();
        const unsub = store.subscribeToField('name', cb);
        unsub();
        // unsubscribing again should not throw
        expect(() => unsub()).not.toThrow();
    });
});

describe('arrays in form values', () => {
    type ListForm = { tags: string[]; items: { label: string }[] };
    const listInitial: ListForm = { tags: ['a', 'b'], items: [{ label: 'first' }] };

    it('can set an array element via numeric path', () => {
        const store = createFormStore<ListForm>({
            initialValues: listInitial,
            onSubmit: vi.fn(),
        });
        store.setValue('tags.1' as never, 'x' as never);
        expect(store.getValue('tags' as never)).toEqual(['a', 'x']);
    });

    it('does not mutate the original array', () => {
        const store = createFormStore<ListForm>({
            initialValues: listInitial,
            onSubmit: vi.fn(),
        });
        store.setValue('tags.0' as never, 'z' as never);
        expect(listInitial.tags[0]).toBe('a');
    });
});

describe('meta through validate/submit flow', () => {
    it('isValidating is false after validate completes', async () => {
        const store = makeStore({ validate: async () => ({}) });
        await store.validate();
        expect(store.getMeta().isValidating).toBe(false);
    });

    it('isSubmitting is false after submit completes', async () => {
        const store = makeStore({ onSubmit: vi.fn() });
        await store.submit();
        expect(store.getMeta().isSubmitting).toBe(false);
    });
});

describe('validateOn as array', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('accepts an array of validateOn modes', async () => {
        const validateFn = vi.fn().mockResolvedValue({});
        const store = createFormStore<User>({
            initialValues,
            validate: validateFn,
            onSubmit: vi.fn(),
            validateOn: ['change', 'blur'],
        });
        store.setValue('name', 'Bob');
        await vi.runAllTimersAsync();
        expect(validateFn).toHaveBeenCalled();
    });
});
