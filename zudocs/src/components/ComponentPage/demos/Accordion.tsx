import { Accordion } from "@zuccadev-labs/zuix-zui";

export default function AccordionDemo() {
  return (
    <Accordion
      defaultValue={["billing"]}
      items={[
        { value: "billing", title: "How does billing work?", content: <p>You are charged monthly.</p> },
        { value: "cancel", title: "Can I cancel anytime?", content: <p>Yes, from your account settings.</p> },
      ]}
    />
  );
}
