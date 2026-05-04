'use client';

import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { UseFormReturn } from './useForm.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const FormContext = createContext<UseFormReturn<any> | null>(null);

interface FormProviderProps<T extends object> {
    form: UseFormReturn<T>;
    children: ReactNode;
}

export function FormProvider<T extends object>({ form, children }: FormProviderProps<T>) {
    return <FormContext.Provider value={form}>{children}</FormContext.Provider>;
}

export function useFormContext<T extends object>(): UseFormReturn<T> {
    const ctx = useContext(FormContext);

    if (ctx === null) {
        throw new Error('useFormContext must be used inside <FormProvider>');
    }

    return ctx as UseFormReturn<T>;
}

export function useOptionalFormContext<T extends object>(): UseFormReturn<T> | null {
    return useContext(FormContext) as UseFormReturn<T> | null;
}
