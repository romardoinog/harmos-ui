import { useState } from "react";
import { Alert, type Question, Questionnaire } from "@romardoinog/harmos-ui";

const QUESTIONS: ReadonlyArray<Question> = [
  {
    name: "place",
    title: "¿Dónde quieres trabajar?",
    required: true,
    options: [
      { value: "home", label: "En casa" },
      { value: "office", label: "En la oficina" },
    ],
  },
  {
    name: "start",
    title: "¿Cuándo empiezas el día?",
    options: [
      { value: "early", label: "Antes de las 8:00" },
      { value: "late", label: "Después de las 8:00" },
    ],
  },
];

const LABELS = {
  progress: (step: number, count: number) => `Pregunta ${step} de ${count}`,
  back: "Atrás",
  skip: "Omitir",
  next: "Siguiente",
  submit: "Enviar",
  required: "Elige una respuesta.",
};

export default function Translated() {
  const [isDone, setIsDone] = useState(false);
  if (isDone) return <Alert severity="success">Gracias.</Alert>;
  return (
    <Questionnaire
      questions={QUESTIONS}
      labels={LABELS}
      onSubmit={() => setIsDone(true)}
      className="max-w-md"
    />
  );
}
