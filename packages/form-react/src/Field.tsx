'use client';

import type { ReactNode } from 'react';
import type { Path, PathValue } from '@dukit/form-core';
import { useOptionalFormContext } from './FormProvider.js';
import { useField, type UseFieldReturn } from './useField.js';
import type { UseFormReturn } from './useForm.js';

interface FieldProps<T extends object, P extends Path<T>> {
    name: P;
    form?: UseFormReturn<T>;
    children: (field: UseFieldReturn<PathValue<T, P>>) => ReactNode;
}

export function Field<T extends object, P extends Path<T>>({
    name,
    form: formProp,
    children,
}: FieldProps<T, P>) {
    const ctxForm = useOptionalFormContext<T>();
    const form = formProp ?? ctxForm;

    if (!form) {
        throw new Error('<Field> requires a `form` prop or must be inside <FormProvider>');
    }

    const field = useField(form, name);
    return children(field);
}
