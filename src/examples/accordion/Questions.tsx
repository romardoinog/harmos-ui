import { Accordion, AccordionItem } from "@romardoinog/harmos-ui";

export default function Questions() {
  return (
    <Accordion defaultValue={["loan"]}>
      <AccordionItem value="loan" summary="How long can I keep a book?">
        You can keep a book for three weeks.
      </AccordionItem>
      <AccordionItem value="renew" summary="Can I keep it longer?">
        Yes, if no other member waits for the book.
      </AccordionItem>
      <AccordionItem value="late" summary="What happens if I am late?">
        We send you a reminder. After one week, you pay a small fee.
      </AccordionItem>
    </Accordion>
  );
}
