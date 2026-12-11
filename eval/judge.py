"""Optional LLM-as-judge cross-check supplementing manual grading against eval/expected.md."""

from __future__ import annotations

import sys
import time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import json
import sys
import time
from pathlib import Path

from llm_client import call_llm_with_meta


def judge_file(results_path: str, expected_path: str = "eval/expected.md") -> list[dict]:
    results = json.loads(Path(results_path).read_text(encoding="utf-8"))
    rubric = [line.strip() for line in Path(expected_path).read_text(encoding="utf-8").splitlines() if line.strip()]
    verdicts = []
    for idx, row in enumerate(results):
        expectation = rubric[idx] if idx < len(rubric) else ""
        prompt = (
            f"Question: {row['question']}\n"
            f"Expected criterion: {expectation}\n"
            f"Model Answer: {row['answer']}\n\n"
            "Reply with ONLY 'GOOD: <brief reason>' or 'BAD: <brief reason>'."
        )
        res = call_llm_with_meta("You are a strict QA grader for Daily Brew.", prompt, tier="lite")
        verdict = res["text"]
        verdicts.append({"index": idx + 1, "question": row["question"], "verdict": verdict})
        if idx < len(results) - 1:
            time.sleep(2.5)
    return verdicts


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "results_optimized.json"
    out = judge_file(target)
    good = sum(1 for v in out if v["verdict"].upper().startswith("GOOD"))
    print(f"{target}: {good}/{len(out)} judged GOOD")
    for v in out:
        print(f"{v['index']}. {v['verdict']}")
