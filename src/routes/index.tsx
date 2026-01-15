import type { DocumentHead } from "@qwik.dev/router";
import { $, component$, useSignal } from "@qwik.dev/core";
import { Field } from "~/components";

export default component$(() => {
  const isError = useSignal(false);
  const handleSubmit$ = $((e: SubmitEvent) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement) || !form.checkValidity()) {
      isError.value = true;
    } else {
      isError.value = false;
    }
  });

  return (
    <form preventdefault:submit noValidate onSubmit$={handleSubmit$}>
      <Field.Root required name="username" data-testid="root">
        <Field.Label data-testid="label">Username</Field.Label>
        <Field.Input
          data-testid="input"
          onInput$={() => {
            console.log("INPUT SHOULD FIRE HERE!!!");
            isError.value = false;
          }}
        />
        {isError.value && (
          <Field.Error data-testid="error">Username is required</Field.Error>
        )}
      </Field.Root>
      <button type="submit">Submit</button>
    </form>
  );
});

export const head: DocumentHead = {
  title: "Welcome to Qwik",
  meta: [
    {
      name: "description",
      content: "Qwik site description",
    },
  ],
};
