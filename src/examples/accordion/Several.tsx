import { Accordion, AccordionItem } from "@romardoinog/harmos-ui";

export default function Several() {
  return (
    <Accordion multiple defaultValue={["flour", "steps"]}>
      <AccordionItem value="flour" summary="Ingredients">
        Flour, water, salt and yeast.
      </AccordionItem>
      <AccordionItem value="steps" summary="Steps">
        Mix everything, wait for two hours, then bake for 40 minutes.
      </AccordionItem>
      <AccordionItem value="reviews" summary="Reviews (none yet)" disabled>
        There are no reviews.
      </AccordionItem>
    </Accordion>
  );
}
