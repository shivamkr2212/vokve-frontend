import { CheckCircle2, CircleDashed, Clock, PackageCheck, RotateCcw, Truck, XCircle, type LucideIcon } from 'lucide-react';
import type { OrderStatus } from '@/lib/member/types';

/** An order's state as a word and an icon — never colour alone. */
const STATUS: Record<OrderStatus, { label: string; icon: LucideIcon; tone: string }> = {
  pending_payment: { label: 'Awaiting payment', icon: Clock, tone: 'text-pending' },
  placed: { label: 'Placed', icon: CircleDashed, tone: 'text-ink-2' },
  confirmed: { label: 'Confirmed', icon: CheckCircle2, tone: 'text-ink-2' },
  shipped: { label: 'On its way', icon: Truck, tone: 'text-pending' },
  delivered: { label: 'Delivered', icon: PackageCheck, tone: 'text-positive' },
  cancelled: { label: 'Cancelled', icon: XCircle, tone: 'text-ink-3' },
  refunded: { label: 'Refunded', icon: RotateCcw, tone: 'text-ink-3' },
};

export function OrderStatusChip({ status }: { status: OrderStatus }) {
  const s = STATUS[status] ?? STATUS.placed;
  const Icon = s.icon;
  return (
    <span className={`chip shrink-0 ${s.tone}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {s.label}
    </span>
  );
}
