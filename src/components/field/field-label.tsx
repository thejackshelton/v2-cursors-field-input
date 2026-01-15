import { type PropsOf, Slot, component$, useContext } from "@qwik.dev/core";
import { fieldContextId } from "./field-root";

export const FieldLabel = component$((props: PropsOf<"label">) => {
  const context = useContext(fieldContextId);
  const controlId = `${context.localId}-control`;

  return (
    <label {...props} for={controlId}>
      <Slot />
    </label>
  );
});
