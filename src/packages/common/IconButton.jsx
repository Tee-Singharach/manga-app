import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@/packages/ui";

// Icon-only button: the label is read out and shown on hover.
// The tooltip renders outside the button's parent, so dark areas pass tooltipClassName="dark".
export default function IconButton({ label, variant = "ghost", tooltipClassName, children, ...props }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant={variant} size="icon" aria-label={label} {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent className={tooltipClassName}>{label}</TooltipContent>
    </Tooltip>
  );
}
