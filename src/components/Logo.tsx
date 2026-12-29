import { Link } from 'react-router'

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} dir="ltr" className="flex items-center gap-2 text-xl font-bold text-primary">
      <img src="/favicon.svg" alt="" className="size-8" />
      <span>Souk<span className="text-fresh">Link</span></span>
    </Link>
  )
}
