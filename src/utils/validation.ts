import { z } from 'zod'

// Messages are keys of `validation` in the translations.
export const requiredText = (max: number, min = 2) => z.string().trim().min(min, 'required').max(max, 'required')
export const optionalText = (max: number) => z.string().trim().max(max, 'required')
export const phoneNumber = z.string().trim().regex(/^\+?[\d\s.-]{6,24}$/, 'phone')
export const emailAddress = z.email('email')
export const newPassword = z.string().min(8, 'password').max(72, 'password')

/** An amount typed in a form, kept as text while editing and with at most two decimals. Limits match the database constraints. */
export const moneyText = (min: number, max: number) =>
  z.string().trim().regex(/^\d{1,7}([.,]\d{1,2})?$/, 'number').refine((v) => toNumber(v) >= min && toNumber(v) <= max, 'number')
export const integerText = z.string().trim().regex(/^\d{1,6}$/, 'number')

export const toNumber = (text: string) => Number(text.replace(',', '.'))
