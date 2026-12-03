import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "physica-interactive physica-border-sweep relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-xl text-sm font-medium transition-[transform,box-shadow,background-color,border-color,color] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[1.5px] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/75 focus-visible:ring-offset-2 focus-visible:ring-offset-[#06060C] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:stroke-[1.75] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-violet-600 text-white border border-violet-400/30 shadow-[0_10px_28px_-12px_rgba(139,92,246,0.6)] hover:bg-violet-500 hover:border-violet-300/50 hover:shadow-[0_16px_34px_-12px_rgba(139,92,246,0.75)]",
        destructive:
          "bg-rose-600 text-white border border-rose-400/30 hover:bg-rose-500 hover:shadow-[0_12px_28px_-12px_rgba(244,63,94,0.55)]",
        outline:
          "border border-white/15 bg-white/[0.04] text-[#F5F5F7] hover:border-violet-400/45 hover:bg-white/[0.08] hover:text-white hover:shadow-[0_10px_26px_-14px_rgba(139,92,246,0.35)]",
        secondary:
          "border border-white/10 bg-[#121220] text-[#F5F5F7] hover:border-violet-400/35 hover:bg-[#19192D]",
        ghost: "text-zinc-300 hover:bg-white/[0.07] hover:text-white",
        link: "text-violet-300 underline-offset-4 hover:underline hover:text-violet-200 hover:translate-y-0",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-lg px-3",
        lg: "h-11 rounded-xl px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = "Button"

export { Button, buttonVariants }
