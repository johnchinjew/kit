import type { JSX } from "solid-js";

type IconButtonProps = {
  children: JSX.Element;
  "aria-label": string;
  onClick: JSX.EventHandlerUnion<HTMLButtonElement, MouseEvent>;
};

export default function IconButton(props: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={props["aria-label"]}
      class="flex size-11 items-center justify-center rounded-full cursor-pointer bg-background text-foreground"
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}
