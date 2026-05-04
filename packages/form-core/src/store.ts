import type {
    CreateFormStoreOptions,
    DeepPartial,
    FormErrors,
    FormMeta,
    FormState,
    FormStore,
    Listener,
    Path,
    PathValue,
    SubmitResult,
    TouchedState,
} from './types.js';
import {
    collectPaths,
    deepEqual,
    deepGet,
    deepMerge,
    deepSet,
    getAncestorPaths,
    hasAnyError,
} from './utils.js';

export function createFormStore<T extends object>(
    options: CreateFormStoreOptions<T>,
): FormStore<T> {
    const config = {
        initialValues: structuredClone(options.initialValues),
        validate: options.validate,
        onSubmit: options.onSubmit,
        validateOn: options.validateOn || 'submit',
    };

    let state: FormState<T> = {
        values: structuredClone(config.initialValues),
        errors: {},
        touched: {},
        meta: {
            isDirty: false,
            isSubmitting: false,
            isValidating: false,
            submitCount: 0,
        },
    };

    const validateOnSet = new Set(Array.isArray(config.validateOn)
      ? config.validateOn
      : [config.validateOn]
    );

    const globalListeners = new Set<Listener>();
    const fieldListeners = new Map<string, Set<Listener>>();
    let validationId = 0;

    function notifyGlobal(): void {
        for (const globalListener of globalListeners) {
            globalListener();
        }
    }

    function notify(changedPaths: string[]): void {
        const notified = new Set<Listener>();

        for (const path of changedPaths) {
            const ancestors = getAncestorPaths(path);

            for (const ancestor of ancestors) {
                const listeners = fieldListeners.get(ancestor);

                if (listeners) {
                    for (const listener of listeners) {
                        if (!notified.has(listener)) {
                            notified.add(listener);
                            listener();
                        }
                    }
                }
            }
        }

        for (const globalListener of globalListeners) {
            if (!notified.has(globalListener)) {
                notified.add(globalListener);
                globalListener();
            }
        }
    }

    function notifyAll(): void {
        const notified = new Set<Listener>();

        for (const [, listeners] of fieldListeners) {
            for (const listener of listeners) {
                if (!notified.has(listener)) {
                    notified.add(listener);
                    listener();
                }
            }
        }

        for (const globalListener of globalListeners) {
            if (!notified.has(globalListener)) {
                notified.add(globalListener);
                globalListener();
            }
        }
    }

    function mergeErrorPaths(a: FormErrors<T>, b: FormErrors<T>): string[] {
        const pa = collectPaths(a as Record<string, unknown>);
        const pb = collectPaths(b as Record<string, unknown>);
        return [...new Set([...pa, ...pb])];
    }

    const store: FormStore<T> = {
        getValues() {
            return state.values;
        },

        getValue<P extends Path<T>>(path: P): PathValue<T, P> {
            return deepGet(state.values, path) as PathValue<T, P>;
        },

        getErrors() {
            return state.errors;
        },

        getError<P extends Path<T>>(path: P): string | undefined {
            const val = deepGet(state.errors, path);
            return typeof val === 'string' ? val : undefined;
        },

        getMeta(): FormMeta {
            return state.meta;
        },

        getSnapshot(): FormState<T> {
            return state;
        },

        getTouched(): TouchedState<T> {
            return state.touched;
        },

        isTouched<P extends Path<T>>(path: P): boolean {
            return deepGet(state.touched, path) === true;
        },

        getInitialValues(): T {
            return structuredClone(config.initialValues);
        },

        isDirtyField<P extends Path<T>>(path: P): boolean {
            return !deepEqual(deepGet(state.values, path), deepGet(config.initialValues, path));
        },

        setValue<P extends Path<T>>(path: P, value: PathValue<T, P>): void {
            state = {
                ...state,
                values: deepSet(state.values, path, value),
                meta: { ...state.meta, isDirty: true },
            };

            notify([path]);

            if (validateOnSet.has('change')) {
                store.validate();
            }
        },

        setValues(partial: DeepPartial<T>): void {
            const changedPaths = collectPaths(partial as Record<string, unknown>);

            state = {
                ...state,
                values: deepMerge(state.values, partial as Partial<T>),
                meta: { ...state.meta, isDirty: true },
            };

            notify(changedPaths);

            if (validateOnSet.has('change')) {
                store.validate();
            }
        },

        isChanged() {
            return !deepEqual(state.values, config.initialValues);
        },

        reset(options): void {
            if (options) {
                config.initialValues = structuredClone(options.initialValues);
                config.validateOn = options.validateOn || 'submit';
                config.onSubmit = options.onSubmit;
                config.validate = options.validate;
            }

            state = {
                values: structuredClone(config.initialValues),
                errors: {},
                touched: {},
                meta: {
                    isDirty: false,
                    isSubmitting: false,
                    isValidating: false,
                    submitCount: 0,
                },
            };

            notifyAll();
        },

        touch<P extends Path<T>>(path: P): void {
            state = { ...state, touched: deepSet(state.touched, path, true) as TouchedState<T> };
            notify([path]);

            if (validateOnSet.has('blur')) {
                store.validate();
            }
        },

        untouch<P extends Path<T>>(path: P): void {
            state = { ...state, touched: deepSet(state.touched, path, false) as TouchedState<T> };
            notify([path]);
        },

        setError<P extends Path<T>>(path: P, error: string): void {
            state = { ...state, errors: deepSet(state.errors, path, error) as FormErrors<T> };
            notify([path]);
        },

        clearError<P extends Path<T>>(path: P): void {
            state = {
                ...state,
                errors: deepSet(state.errors, path, undefined) as FormErrors<T>,
            };
            notify([path]);
        },

        clearErrors(): void {
            const errorPaths = collectPaths(state.errors as Record<string, unknown>);
            state = { ...state, errors: {} };
            notify(errorPaths);
        },

        async validate(): Promise<boolean> {
            if (!config.validate) {
                return true;
            }

            const id = ++validationId;
            state = { ...state, meta: { ...state.meta, isValidating: true } };
            notifyGlobal();

            let errors: FormErrors<T> = {};

            try {
                errors = await config.validate(state.values);
            } catch {
                if (id === validationId) {
                    state = { ...state, meta: { ...state.meta, isValidating: false } };
                    notifyGlobal();
                }

                return false;
            }

            if (id !== validationId) {
                return !hasAnyError(errors);
            }

            const errorPaths = mergeErrorPaths(state.errors, errors);

            state = {
                ...state,
                errors,
                meta: { ...state.meta, isValidating: false },
            };

            notify(errorPaths);
            return !hasAnyError(errors);
        },

        async submit(): Promise<SubmitResult> {
            if (state.meta.isSubmitting) {
                return {
                    success: false,
                    reason: 'submit_error',
                    error: new Error('Already submitting'),
                };
            }

            state = {
                ...state,
                meta: { ...state.meta, isSubmitting: true },
            };

            notifyGlobal();

            const isValid = await store.validate();

            if (!isValid) {
                state = {
                    ...state,
                    meta: {
                        ...state.meta,
                        isSubmitting: false,
                        submitCount: state.meta.submitCount + 1,
                    },
                };

                notifyGlobal();
                return { success: false, reason: 'validation' };
            }

            try {
                await config.onSubmit(state.values);
                const oldErrors = state.errors;

                state = {
                    ...state,
                    errors: {},
                    meta: {
                        ...state.meta,
                        isSubmitting: false,
                        submitCount: state.meta.submitCount + 1,
                    },
                };

                const clearedPaths = collectPaths(oldErrors as Record<string, unknown>);
                notify(clearedPaths);
                return { success: true };
            } catch (error) {
                state = {
                    ...state,
                    meta: {
                        ...state.meta,
                        isSubmitting: false,
                        submitCount: state.meta.submitCount + 1,
                    },
                };

                notifyGlobal();
                return { success: false, reason: 'submit_error', error };
            }
        },

        subscribe(listener: Listener): () => void {
            globalListeners.add(listener);
            return () => globalListeners.delete(listener);
        },

        subscribeToField<P extends Path<T>>(path: P, listener: Listener): () => void {
            let listeners = fieldListeners.get(path);

            if (!listeners) {
                listeners = new Set();
                fieldListeners.set(path, listeners);
            }

            listeners.add(listener);

            return () => {
                const listeners = fieldListeners.get(path);

                if (listeners) {
                    listeners.delete(listener);

                    if (listeners.size === 0) {
                        fieldListeners.delete(path);
                    }
                }
            };
        },
    };

    return store;
}
