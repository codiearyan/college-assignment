export function Ingredients({ ingredients, allergenNote }: { ingredients: string[]; allergenNote: string | null }) {
  return (
    <>
      <ul className="list-disc space-y-1 pl-5">
        {ingredients.map((ingredient) => (
          <li key={ingredient}>{ingredient}</li>
        ))}
      </ul>
      {allergenNote && (
        <p className="mt-4 rounded-lg border border-line p-3 text-sm">
          <strong>Allergen information: </strong>
          {allergenNote}
        </p>
      )}
    </>
  );
}
