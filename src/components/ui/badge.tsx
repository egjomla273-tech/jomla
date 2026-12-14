import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold leading-none backdrop-blur-sm",
  {
    variants: {
      variant: {
        default: "bg-plum text-cream",
        soft: "bg-white/90 text-plum ring-1 ring-white/60",
        pink: "bg-pink text-plum",
        butter: "bg-butter text-plum",
        sage: "bg-sage text-plum",
        outline: "border border-plum/15 bg-cream/80 text-plum",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { badgeVariants };
