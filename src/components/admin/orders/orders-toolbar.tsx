import Link from "next/link";
import { Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  adminOrderStatusFilters,
  type AdminOrderStatusFilter,
} from "@/server/admin-orders";

type OrdersToolbarProps = {
  search: string;
  status: AdminOrderStatusFilter;
  from: string;
  to: string;
};

export function OrdersToolbar({
  search,
  status,
  from,
  to,
}: OrdersToolbarProps) {
  return (
    <form
      action="/admin/orders"
      method="get"
      className="rounded-[1.5rem] border border-line bg-white/70 p-3.5 sm:p-4"
    >
      <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr_1fr_auto] md:items-end">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-plum">
            بحث
          </span>
          <span className="relative block">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              name="search"
              defaultValue={search}
              placeholder="رقم الطلب أو اسم العميل أو الهاتف"
              className="ps-9"
            />
          </span>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-plum">
            الحالة
          </span>
          <Select name="status" defaultValue={status}>
            {adminOrderStatusFilters.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-plum">
            من تاريخ
          </span>
          <Input type="date" name="from" defaultValue={from} />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-plum">
            إلى تاريخ
          </span>
          <Input type="date" name="to" defaultValue={to} />
        </label>

        <div className="flex gap-2">
          <Button type="submit">
            <Filter aria-hidden="true" />
            فلترة
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/orders">مسح</Link>
          </Button>
        </div>
      </div>
    </form>
  );
}
