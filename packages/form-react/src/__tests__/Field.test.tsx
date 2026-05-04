// @vitest-environment happy-dom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useForm } from '../useForm.js';
import { FormProvider } from '../FormProvider.js';
import { Field } from '../Field.js';

type Values = { email: string };
const initial: Values = { email: '' };

describe('Field', () => {
    it('renders with value from explicit form prop', () => {
        const form = renderHook(() =>
            useForm({ initialValues: { email: 'a@b.com' }, onSubmit: vi.fn() }),
        ).result.current;

        render(
            <Field name="email" form={form}>
                {({ value }) => <input data-testid="input" value={value} readOnly />}
            </Field>,
        );

        expect(screen.getByTestId('input')).toHaveProperty('value', 'a@b.com');
    });

    it('renders with value from context', () => {
        const form = renderHook(() =>
            useForm({ initialValues: { email: 'ctx@b.com' }, onSubmit: vi.fn() }),
        ).result.current;

        render(
            <FormProvider form={form}>
                <Field<Values, 'email'> name="email">
                    {({ value }) => <input data-testid="input" value={value} readOnly />}
                </Field>
            </FormProvider>,
        );

        expect(screen.getByTestId('input')).toHaveProperty('value', 'ctx@b.com');
    });

    it('onChange updates the value', async () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        render(
            <Field name="email" form={form}>
                {({ value, onChange }) => (
                    <input
                        data-testid="input"
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                    />
                )}
            </Field>,
        );

        await userEvent.type(screen.getByTestId('input'), 'hello');
        expect(form.getValue('email')).toBe('hello');
    });

    it('throws when used without form prop and outside FormProvider', () => {
        expect(() =>
            render(
                <Field<Values, 'email'> name="email">
                    {() => null}
                </Field>,
            ),
        ).toThrow('<Field> requires a `form` prop or must be inside <FormProvider>');
    });

    it('shows error from field render props', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;
        form.setError('email', 'required');

        render(
            <Field name="email" form={form}>
                {({ error }) => <span data-testid="err">{error}</span>}
            </Field>,
        );

        expect(screen.getByTestId('err').textContent).toBe('required');
    });
});
