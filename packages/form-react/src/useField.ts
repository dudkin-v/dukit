'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { Path, PathValue } from '@dukit/form-core';
import type { UseFormReturn } from './useForm.js';

export interface UseFieldReturn<V> {
    value: V;
    error: string | undefined;
    touched: boolean;
    onChange: (value: V) => void;
    onBlur: () => void;
}

export function useField<T extends object, P extends Path<T>>(
    form: UseFormReturn<T>,
    path: P,
): UseFieldReturn<PathValue<T, P>> {
    const subscribe = useCallback(
        (listener: () => void) => {
            return form.subscribeToField(path, listener);
        },
        [form, path],
    );

    const value = useSyncExternalStore(subscribe, () => form.getValue(path), () => form.getValue(path));
    const error = useSyncExternalStore(subscribe, () => form.getError(path), () => form.getError(path));
    const touched = useSyncExternalStore(subscribe, () => form.isTouched(path), () => form.isTouched(path));

    const onChange = useCallback(
        (val: PathValue<T, P>) => {
            return form.setValue(path, val);
        },
        [form, path],
    );

    const onBlur = useCallback(() => {
        return form.touch(path);
    }, [form, path]);

    return {
        value,
        error,
        touched,
        onChange,
        onBlur,
    };
}
