import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { AddressForm } from '@/components/AddressForm'
import { ChoiceCard, Field } from '@/components/form'
import { QueryView } from '@/components/states'
import { Totals } from '@/components/Totals'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/auth'
import { useAction } from '@/hooks/useAction'
import { useCart } from '@/hooks/useCart'
import { listAddresses } from '@/services/account'
import { onlinePaymentsEnabled, placeOrder } from '@/services/orders'
import type { Cart, Fulfillment, Store } from '@/types'
import { cartProblem, cartTotals } from '@/utils/cart'
import { formatPrice, localName } from '@/utils/format'
import { phoneNumber, requiredText } from '@/utils/validation'

function CheckoutForm({ cart, store }: { cart: Cart; store: Store }) {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [choice, setChoice] = useState<Fulfillment>('delivery')
  const fulfillment: Fulfillment =
    choice === 'delivery' ? (store.delivery_enabled ? 'delivery' : 'pickup') : store.pickup_enabled ? 'pickup' : 'delivery'
  const [payOnline, setPayOnline] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState(profile?.full_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [notes, setNotes] = useState('')
  const addresses = useQuery({ queryKey: ['addresses'], queryFn: listAddresses })
  const online = useQuery({ queryKey: ['online-payments'], queryFn: onlinePaymentsEnabled })

  const totals = cartTotals(cart, fulfillment)
  const addressId = addresses.data?.some((a) => a.id === selected) ? selected : (addresses.data?.[0]?.id ?? null)
  const showAddressForm = adding || addresses.data?.length === 0
  const cash = fulfillment === 'delivery' ? 'cash_on_delivery' : 'cash_on_pickup'
  const nameValid = requiredText(120).safeParse(name).success
  const phoneValid = phoneNumber.safeParse(phone).success
  const ready = fulfillment === 'delivery' ? Boolean(addressId) && !showAddressForm : nameValid && phoneValid

  const order = useAction(placeOrder, {
    refresh: [['cart'], ['orders'], ['products'], ['product']],
    success: t('checkout.placed'),
    onSuccess: (id) => void navigate(`/orders/${id}`, { replace: true }),
  })
  // Once the order exists, wait for the redirect instead of reacting to the emptied cart.
  const busy = order.isPending || order.isSuccess

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-8">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-3 text-lg font-semibold">{t('checkout.method')}</legend>
          <ChoiceCard
            name="fulfillment" title={t('store.delivery')} disabled={!store.delivery_enabled}
            hint={store.delivery_fee ? formatPrice(store.delivery_fee) : t('store.freeDelivery')}
            checked={fulfillment === 'delivery'} onChange={() => setChoice('delivery')}
          />
          <ChoiceCard
            name="fulfillment" title={t('store.pickup')} hint={`${store.address}, ${store.city}`} disabled={!store.pickup_enabled}
            checked={fulfillment === 'pickup'} onChange={() => setChoice('pickup')}
          />
        </fieldset>

        {fulfillment === 'delivery' ? (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t('checkout.address')}</h2>
            <QueryView query={addresses}>
              {(rows) => showAddressForm ? (
                <AddressForm
                  onSaved={(address) => { setSelected(address.id); setAdding(false) }}
                  onCancel={rows.length ? () => setAdding(false) : undefined}
                />
              ) : (
                <>
                  {rows.map((a) => (
                    <ChoiceCard
                      key={a.id} name="address" title={a.label || a.recipient} hint={`${a.recipient}, ${a.street}, ${a.city} · ${a.phone}`}
                      checked={a.id === addressId} onChange={() => setSelected(a.id)}
                    />
                  ))}
                  <Button variant="outline" onClick={() => setAdding(true)}>{t('checkout.newAddress')}</Button>
                </>
              )}
            </QueryView>
          </section>
        ) : (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t('checkout.contact')}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('auth.fullName')} error={nameValid ? undefined : 'required'}>
                <Input value={name} maxLength={120} autoComplete="name" onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label={t('common.phone')} error={phoneValid ? undefined : 'phone'}>
                <Input type="tel" dir="ltr" value={phone} autoComplete="tel" onChange={(e) => setPhone(e.target.value)} />
              </Field>
            </div>
          </section>
        )}

        <fieldset className="grid gap-3">
          <legend className="mb-3 text-lg font-semibold">{t('checkout.payment')}</legend>
          <ChoiceCard name="payment" title={t(`status.method.${cash}`)} checked={!payOnline} onChange={() => setPayOnline(false)} />
          {online.data && (
            <ChoiceCard name="payment" title={t('status.method.online')} checked={payOnline} onChange={() => setPayOnline(true)} />
          )}
        </fieldset>

        <Field label={t('checkout.notes')}>
          <Textarea value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>

      <aside className="space-y-4 rounded-xl border p-5 lg:sticky lg:top-20">
        <h2 className="text-lg font-semibold">{t('checkout.summary')}</h2>
        <p className="text-sm text-muted-foreground">{store.name}</p>
        <ul className="space-y-1 text-sm">
          {cart.items.map((item) => (
            <li key={item.id}>{item.quantity} × {item.product && localName(item.product)}</li>
          ))}
        </ul>
        <Totals {...totals} />
        <Button
          className="w-full" disabled={!ready || busy}
          onClick={() => order.mutate({
            fulfillment, paymentMethod: payOnline ? 'online' : cash, expectedTotal: totals.total,
            addressId: fulfillment === 'delivery' ? addressId : null, contactName: name, contactPhone: phone, notes: notes.trim(),
          })}
        >
          {t('checkout.place')}
        </Button>
      </aside>
    </div>
  )
}

export function CheckoutPage() {
  const { t } = useTranslation()
  const query = useCart()
  const [startedWithCart, setStartedWithCart] = useState<Cart | null>(null)
  if (!startedWithCart && query.data?.items.length) setStartedWithCart(query.data)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('checkout.title')}</h1>
      <QueryView query={query}>
        {(live) => {
          // The cart is emptied when the order is created: keep the form mounted until it redirects.
          const cart = live?.items.length ? live : startedWithCart
          if (!cart?.store || cartProblem(cart)) return <Navigate to="/cart" replace />
          return <CheckoutForm cart={cart} store={cart.store} />
        }}
      </QueryView>
    </div>
  )
}
