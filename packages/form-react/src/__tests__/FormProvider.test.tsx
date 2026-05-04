// @vitest-environment happy-dom
import { render, screen } from '@testing-library/react';
import { renderHook, act } from '@testing-library/react';
import { useSyncExternalStore } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useForm } from '../useForm.js';
import { FormProvider, useFormContext, useOptionalFormContext } from '../FormProvider.js';

type Values = { name: string };
const initial: Values = { name: 'Alice' };

describe('FormProvider / useFormContext', () => {
    it('provides the form via context', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        const Inner = () => {
            const ctx = useFormContext<Values>();
            return <span>{ctx.getValue('name')}</span>;
        };

        render(
            <FormProvider form={form}>
                <Inner />
            </FormProvider>,
        );

        expect(screen.getByText('Alice')).toBeTruthy();
    });

    it('throws when useFormContext is used outside FormProvider', () => {
        const Bad = () => {
            useFormContext();
            return null;
        };

        expect(() => render(<Bad />)).toThrow('useFormContext must be used inside <FormProvider>');
    });

    it('useOptionalFormContext returns null outside provider', () => {
        const { result } = renderHook(() => useOptionalFormContext());
        expect(result.current).toBeNull();
    });

    it('useOptionalFormContext returns the form inside provider', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        const wrapper = ({ children }: { children: React.ReactNode }) => (
            <FormProvider form={form}>{children}</FormProvider>
        );

        const { result } = renderHook(() => useOptionalFormContext<Values>(), { wrapper });
        expect(result.current).toBe(form);
    });

    it('context updates when form state changes', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        const Inner = () => {
            const ctx = useFormContext<Values>();
            const name = useSyncExternalStore(
                (l) => ctx.subscribe(l),
                () => ctx.getValue('name'),
            );
            return <span data-testid="name">{name}</span>;
        };

        render(
            <FormProvider form={form}>
                <Inner />
            </FormProvider>,
        );

        expect(screen.getByTestId('name').textContent).toBe('Alice');
        act(() => form.setValue('name', 'Bob'));
        expect(screen.getByTestId('name').textContent).toBe('Bob');
    });
});
