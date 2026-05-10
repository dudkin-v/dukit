'use client';

import { useSyncExternalStore } from 'react';
import type { FormState } from '@dukit/form-core';
import type { UseFormReturn } from './useForm.js';

export function useFormSelector<T extends object, R>(
    form: UseFormReturn<T>,
    selector: (state: FormState<T>) => R,
): R {
    return useSyncExternalStore(
        (listener) => form.subscribe(listener),
        () => selector(form.getSnapshot()),
        () => selector(form.getSnapshot()),
    );
}
