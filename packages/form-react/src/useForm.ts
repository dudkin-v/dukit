'use client';

import { useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import { createFormStore } from '@dukit/form-core';
import type { CreateFormStoreOptions, FormStore } from '@dukit/form-core';

export interface UseFormOptions<T extends object> extends CreateFormStoreOptions<T> {
    enableReinitialize?: boolean;
}

export interface UseFormReturn<T extends object> extends FormStore<T> {
    onSubmit: (e?: FormEvent) => void;
}

export function useForm<T extends object>(options: UseFormOptions<T>): UseFormReturn<T> {
    const { enableReinitialize = false, ...storeOptions } = options;

    const isMountedRef = useRef(false);
    const storeRef = useRef<UseFormReturn<T> | null>(null);

    if (!storeRef.current) {
        const store = createFormStore<T>(storeOptions);

        storeRef.current = Object.assign(store, {
            onSubmit(e?: FormEvent) {
                e?.preventDefault();
                store.submit();
            },
        }) as UseFormReturn<T>;
    }

    useEffect(() => {
        if (!isMountedRef.current) {
            isMountedRef.current = true;
            return;
        }

        if (!enableReinitialize) {
            return;
        }

        if (!storeRef.current) {
            return;
        }

        storeRef.current.reset(storeOptions);
    }, [enableReinitialize, storeOptions]);

    return storeRef.current!;
}
