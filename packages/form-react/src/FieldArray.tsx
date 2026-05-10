'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import type { Path, PathValue } from '@dukit/form-core';
import { useOptionalFormContext } from './FormProvider.js';
import type { UseFormReturn } from './useForm.js';

type ArrayElement<A> = A extends (infer E)[] ? E : never;

const EMPTY_ARRAY: unknown[] = [];

interface FieldArrayRenderProps<E> {
    items: E[];
    append: (item: E) => void;
    remove: (index: number) => void;
    replace: (index: number, item: E) => void;
}

interface FieldArrayProps<T extends object, P extends Path<T>> {
    name: P;
    form?: UseFormReturn<T>;
    children: (props: FieldArrayRenderProps<ArrayElement<PathValue<T, P>>>) => ReactNode;
}

export function FieldArray<T extends object, P extends Path<T>>({
    name,
    form: formProp,
    children,
}: FieldArrayProps<T, P>) {
    type E = ArrayElement<PathValue<T, P>>;

    const ctxForm = useOptionalFormContext<T>();
    const form = formProp ?? ctxForm;

    if (!form) {
        throw new Error('<FieldArray> requires a `form` prop or must be inside <FormProvider>');
    }

    const items = useSyncExternalStore(
        useCallback((listener) => form.subscribeToField(name, listener), [form, name]),
        () => (form.getValue(name) as E[] | undefined) ?? (EMPTY_ARRAY as E[]),
        () => (form.getValue(name) as E[] | undefined) ?? (EMPTY_ARRAY as E[]),
    ) as E[];

    const append = useCallback(
        (item: E) => {
            form.setValue(name, [...items, item] as PathValue<T, P>);
        },
        [form, name, items],
    );

    const remove = useCallback(
        (index: number) => {
            form.setValue(
                name,
                items.filter((_, i) => i !== index) as PathValue<T, P>,
            );
        },
        [form, name, items],
    );

    const replace = useCallback(
        (index: number, item: E) => {
            const next = [...items];
            next[index] = item;
            form.setValue(name, next as PathValue<T, P>);
        },
        [form, name, items],
    );

    return children({ items, append, remove, replace });
}
