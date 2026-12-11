import type { ServingStep } from "../types/storefront";

interface IngredientsAndPrepProps {
  ingredients: string[];
  nutritionNote: string;
  servingSteps: ServingStep[];
}

export function IngredientsAndPrep({
  ingredients,
  nutritionNote,
  servingSteps,
}: IngredientsAndPrepProps) {
  return (
    <section aria-labelledby="prep-heading" className="py-5 border-t border-[#E5D9CA] space-y-5">
      <div>
        <h2 id="prep-heading" className="font-display text-xl font-bold tracking-[-0.02em] text-[#1C1410] mb-3">
          What’s Inside
        </h2>
        <div className="rounded-xl bg-[#F3ECE2] border border-[#E5D9CA] p-4 space-y-2.5">
          <ul className="space-y-1.5 text-sm text-[#1C1410]">
            {ingredients.map((ing) => (
              <li key={ing} className="flex items-start gap-2">
                <span className="text-[#C86D3B] font-bold" aria-hidden="true">•</span>
                <span className="min-w-0 break-words">{ing}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-[#5C4D43] pt-2 border-t border-[#E5D9CA] leading-relaxed">
            {nutritionNote}
          </p>
        </div>
      </div>

      <div>
        <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[#1C1410] mb-3">
          How to Serve
        </h3>
        <ol className="space-y-2.5">
          {servingSteps.map((s, idx) => (
            <li
              key={s.step}
              className="rounded-xl bg-white border border-[#E5D9CA] p-3.5 flex items-start gap-3"
            >
              <span className="w-6 h-6 shrink-0 rounded-full bg-[#1C1410] text-[#FAF6F0] text-xs font-bold flex items-center justify-center tabular-nums">
                {idx + 1}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1C1410]">{s.step}</p>
                <p className="text-xs leading-relaxed text-[#5C4D43] mt-0.5">{s.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
