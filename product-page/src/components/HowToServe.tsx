export function HowToServe({ steps }: { steps: string[] }) {
  return (
    <ol className="list-decimal space-y-2 pl-5 marker:font-semibold">
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  );
}
