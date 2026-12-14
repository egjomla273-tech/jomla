import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-all duration-300 ease-silk focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-plum disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-plum text-cream shadow-lift hover:-translate-y-0.5 hover:bg-[#4a3d48] active:translate-y-0",
        butter:
          "bg-butter text-plum hover:-translate-y-0.5 hover:bg-butter-deep active:translate-y-0",
        pink: "bg-pink text-plum hover:bg-pink-deep",
        outline:
          "border border-plum/20 bg-transparent text-plum hover:border-plum/40 hover:bg-white/60",
        white:
          "border border-line bg-white text-plum shadow-card hover:border-plum/20 hover:-translate-y-0.5",
        ghost: "text-plum hover:bg-plum/5",
        link: "h-auto rounded-none p-0 text-plum underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-4 text-xs [&_svg]:size-3.5",
        default: "h-11 px-6 text-sm [&_svg]:size-4",
        lg: "h-12 px-7 text-[0.95rem] [&_svg]:size-4",
        icon: "size-10 p-0 [&_svg]:size-[1.15rem]",
        iconSm: "size-9 p-0 [&_svg]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { buttonVariants };
