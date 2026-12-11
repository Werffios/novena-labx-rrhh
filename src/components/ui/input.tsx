import * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-24 w-full min-w-0 rounded-none border-b-4 border-tinta bg-papel font-texto text-lectura text-tinta caret-carmin outline-none placeholder:text-tinta placeholder:italic focus-visible:border-carmin focus-visible:outline-none",
        className
      )}
      {...props}
    />
  )
}

export { Input }
