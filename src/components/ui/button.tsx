import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-papel font-rotulo font-medium tracking-rotulo whitespace-nowrap select-none disabled:pointer-events-none",
  {
    variants: {
      variant: {
        default:
          "border-3 border-carmin bg-carmin text-papel hover:border-tinta hover:bg-tinta active:translate-y-0.5",
        outline:
          "border-3 border-tinta bg-papel text-tinta hover:bg-tinta hover:text-papel active:translate-y-0.5",
        link: "text-tinta underline decoration-carmin decoration-3 underline-offset-10 hover:text-carmin",
        icon: "text-tinta hover:text-carmin",
      },
      size: {
        default: "h-22 px-10 text-nota",
        sm: "h-14 px-4 text-rotulo-lg",
        texto: "text-rotulo-lg",
        icon: "size-14 [&_svg]:size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants }
