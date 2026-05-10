'use client';

import { useSyncExternalStore } from 'react';
import type { FormMeta } from '@dukit/form-core';
import type { UseFormReturn } from './useForm.js';

export function useFormMeta<T extends object>(form: UseFormReturn<T>): FormMeta {
    return useSyncExternalStore(
        (listener) => form.subscribe(listener),
        () => form.getMeta(),
        () => form.getMeta(),
    );
}
