'use client';

import { useCallback, useEffect, useRef, useMemo } from 'react';
import type { FormEvent } from 'react';
import { createFormStore, deepEqual } from '@dukit/form-core';
import type { CreateFormStoreOptions, FormStore } from '@dukit/form-core';

export interface UseFormOptions<T extends object> extends CreateFormStoreOptions<T> {
    enableReinitialize?: boolean;
}

export interface UseFormReturn<T extends object> extends FormStore<T> {
    onSubmit: (event?: FormEvent) => void;
}

export function useForm<T extends object>(options: UseFormOptions<T>): UseFormReturn<T> {
    const {
        initialValues,
        enableReinitialize = false,
        validateOn,
        validate,
        onSubmit,
    } = options;

    const isMountedRef = useRef(false);
    const storeRef = useRef<UseFormReturn<T> | null>(null);

    const onSubmitRef = useRef(onSubmit);
    onSubmitRef.current = onSubmit;

    const _onSubmit: CreateFormStoreOptions<T>['onSubmit'] = useCallback((values) => {
        return onSubmitRef.current(values);
    }, []);

    const validateRef = useRef(validate);
    validateRef.current = validate;
    const hasValidate = !!validate;

    const _validate: CreateFormStoreOptions<T>['validate'] = useMemo(() => {
        if (!hasValidate) {
            return undefined;
        }

        return (values) => validateRef.current!(values);
    }, [hasValidate]);

    const prevStoreOptionsRef = useRef<CreateFormStoreOptions<T>>({
        initialValues,
        onSubmit: _onSubmit,
        ...(validateOn && { validateOn }),
        ...(_validate && { validate: _validate }),
    });

    if (!storeRef.current) {
        const store = createFormStore<T>({
            initialValues,
            onSubmit: _onSubmit,
            ...(validateOn && { validateOn }),
            ...(_validate && { validate: _validate }),
        });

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

        const storeOptions: CreateFormStoreOptions<T> = {
            initialValues,
            onSubmit: _onSubmit,
            ...(validateOn && { validateOn }),
            ...(_validate && { validate: _validate }),
        };

        if (deepEqual(prevStoreOptionsRef.current, storeOptions)) {
            return;
        }

        prevStoreOptionsRef.current = storeOptions;
        storeRef.current.reset(storeOptions);
    }, [enableReinitialize, initialValues, validateOn, _validate, _onSubmit]);

    return storeRef.current!;
}
