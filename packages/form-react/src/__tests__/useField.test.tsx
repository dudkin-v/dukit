// @vitest-environment happy-dom
import { renderHook, act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useForm } from '../useForm.js';
import { useField } from '../useField.js';

type Values = { name: string; age: number };
const initial: Values = { name: 'Alice', age: 30 };

function setup() {
    const form = renderHook(() =>
        useForm({ initialValues: initial, onSubmit: vi.fn() }),
    ).result.current;

    const field = renderHook(() => useField(form, 'name'));
    return { form, field };
}

describe('useField', () => {
    it('returns the current value', () => {
        const { field } = setup();
        expect(field.result.current.value).toBe('Alice');
    });

    it('returns undefined error initially', () => {
        const { field } = setup();
        expect(field.result.current.error).toBeUndefined();
    });

    it('returns touched false initially', () => {
        const { field } = setup();
        expect(field.result.current.touched).toBe(false);
    });

    it('onChange updates the value', () => {
        const { field } = setup();
        act(() => field.result.current.onChange('Bob'));
        expect(field.result.current.value).toBe('Bob');
    });

    it('onBlur marks the field as touched', () => {
        const { field } = setup();
        act(() => field.result.current.onBlur());
        expect(field.result.current.touched).toBe(true);
    });

    it('reflects error after setError', () => {
        const { form, field } = setup();
        act(() => form.setError('name', 'required'));
        expect(field.result.current.error).toBe('required');
    });

    it('clears error after clearError', () => {
        const { form, field } = setup();
        act(() => form.setError('name', 'required'));
        act(() => form.clearError('name'));
        expect(field.result.current.error).toBeUndefined();
    });

    it('onBlur triggers validate when validateOn includes blur', async () => {
        const validate = vi.fn().mockResolvedValue({});
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn(), validate, validateOn: 'blur' }),
        ).result.current;
        const field = renderHook(() => useField(form, 'name'));

        await act(async () => field.result.current.onBlur());
        expect(validate).toHaveBeenCalled();
    });

    it('onChange triggers validate when validateOn includes change', async () => {
        const validate = vi.fn().mockResolvedValue({});
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn(), validate, validateOn: 'change' }),
        ).result.current;
        const field = renderHook(() => useField(form, 'name'));

        await act(async () => field.result.current.onChange('Bob'));
        expect(validate).toHaveBeenCalled();
    });
});
