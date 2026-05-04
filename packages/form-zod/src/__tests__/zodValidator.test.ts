import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { zodValidator } from '../index.js';

describe('zodValidator', () => {
    it('returns empty errors for valid data', async () => {
        const schema = z.object({ name: z.string().min(1), age: z.number() });
        const validate = zodValidator(schema);
        const errors = await validate({ name: 'Alice', age: 30 });
        expect(errors).toEqual({});
    });

    it('returns flat field errors', async () => {
        const schema = z.object({
            name: z.string().min(1, 'Required'),
            age: z.number().min(18, 'Too young'),
        });
        const validate = zodValidator(schema);
        const errors = await validate({ name: '', age: 10 });
        expect(errors).toEqual({ name: 'Required', age: 'Too young' });
    });

    it('returns nested object errors', async () => {
        const schema = z.object({
            address: z.object({
                city: z.string().min(1, 'City required'),
                zip: z.string().min(1, 'Zip required'),
            }),
        });
        const validate = zodValidator(schema);
        const errors = await validate({ address: { city: '', zip: '' } });
        expect(errors).toEqual({
            address: { city: 'City required', zip: 'Zip required' },
        });
    });

    it('returns errors for arrays of objects', async () => {
        const schema = z.object({
            tags: z.array(z.object({ label: z.string().min(1, 'Label required') })),
        });
        const validate = zodValidator(schema);
        const errors = await validate({ tags: [{ label: '' }, { label: 'ok' }, { label: '' }] });
        expect(errors).toEqual({
            tags: [{ label: 'Label required' }, undefined, { label: 'Label required' }],
        });
    });

    it('keeps first error for the same path', async () => {
        const schema = z.object({
            name: z
                .string()
                .min(1, 'Required')
                .max(3, 'Too long'),
        });
        const validate = zodValidator(schema);
        const errors = await validate({ name: '' });
        expect(errors).toEqual({ name: 'Required' });
    });

    it('works with async refinements', async () => {
        const schema = z.object({
            email: z.string().refine(async (v) => v.includes('@'), { message: 'Invalid email' }),
        });
        const validate = zodValidator(schema);
        const errors = await validate({ email: 'not-an-email' });
        expect(errors).toEqual({ email: 'Invalid email' });
    });

    it('ignores issues without a path (form-level)', async () => {
        const schema = z
            .object({ pass: z.string(), confirm: z.string() })
            .refine((v) => v.pass === v.confirm, { message: 'Passwords must match' });
        const validate = zodValidator(schema);
        const errors = await validate({ pass: 'a', confirm: 'b' });
        expect(errors).toEqual({});
    });
});
