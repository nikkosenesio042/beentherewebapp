import type { MouseEventHandler } from "react";
import { IconArrowLeft, IconDirectionSign } from "@tabler/icons-react";

type Props =
  | { kind: "back"; onClick: MouseEventHandler<HTMLButtonElement> }
  | { kind: "directions"; href: string };

const frame =
  "inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_2px_12px_rgba(0,0,0,0.14)]";

// Icons render orange 500 as drawn in the mockups (the Components Guide text says #AEAEAE).
export function RoundFrame(props: Props) {
  if (props.kind === "back") {
    return (
      <button type="button" aria-label="Back" onClick={props.onClick} className={frame}>
        <IconArrowLeft size={16} className="text-orange-500" aria-hidden="true" />
      </button>
    );
  }
  return (
    <a
      href={props.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Get directions"
      className={frame}
    >
      <IconDirectionSign size={16} className="text-orange-500" aria-hidden="true" />
    </a>
  );
}
