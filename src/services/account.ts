import { supabase } from '@/lib/supabase'
import type { Address, AddressInput, AppNotification, Profile } from '@/types'
import { run } from './query'

export const getProfile = (id: string) =>
  run<Profile>(supabase.from('profiles').select('*').eq('id', id).single())

export const updateProfile = (
  id: string,
  input: Partial<Pick<Profile, 'full_name' | 'phone' | 'preferred_language'>>,
) => run<{ id: string }>(supabase.from('profiles').update(input).eq('id', id).select('id').single())

export const listAddresses = () =>
  run<Address[]>(supabase.from('addresses').select('id, label, recipient, phone, street, city').order('created_at'))

export const createAddress = (input: AddressInput) =>
  run<Address>(
    supabase.from('addresses').insert(input).select('id, label, recipient, phone, street, city').single(),
  )

export const deleteAddress = (id: string) => run<null>(supabase.from('addresses').delete().eq('id', id))

export const listNotifications = () =>
  run<AppNotification[]>(
    supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(20),
  )

export const markNotificationsRead = () =>
  run<null>(supabase.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null))
