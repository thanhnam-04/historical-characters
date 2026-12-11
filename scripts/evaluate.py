"""Validate the evaluation set or score independently reviewed answers; no paid API calls."""

import argparse
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument(
    "--answers",
    type=Path,
    help="JSON array: id, answer, reviewer, correct, sourcesValid, severeError",
)
args = parser.parse_args()
dataset = json.loads(
    (Path(__file__).resolve().parents[1] / "evals/history-pilot.json").read_text(encoding="utf-8")
)
cases = dataset["cases"]
assert len(cases) >= 50 and len({case["id"] for case in cases}) == len(cases)
if not args.answers:
    print(
        json.dumps(
            {
                "cases": len(cases),
                "reviewedReferences": sum(
                    case["reviewStatus"] == "approved" for case in cases
                ),
                "status": "dataset_valid_not_quality_certified",
            }
        )
    )
else:
    answers = json.loads(args.answers.read_text(encoding="utf-8"))
    by_id = {item["id"]: item for item in answers}
    if len(by_id) != len(answers):
        raise ValueError("Duplicate answer IDs")
    reviewed, correct, severe, bad_sources = 0, 0, 0, 0
    for case in cases:
        answer = by_id.get(case["id"], {})
        if (
            answer.get("reviewer")
            and answer.get("answer")
            and all(
                type(answer.get(key)) is bool
                for key in ("correct", "sourcesValid", "severeError")
            )
        ):
            reviewed += 1
            correct += int(answer["correct"])
            severe += int(answer["severeError"])
            bad_sources += int(not answer["sourcesValid"])
    rate = correct / len(cases)
    passed = (
        reviewed == len(cases)
        and rate >= 0.9
        and severe == 0
        and bad_sources == 0
        and all(case["reviewStatus"] == "approved" for case in cases)
    )
    print(
        json.dumps(
            {
                "reviewed": reviewed,
                "total": len(cases),
                "acceptanceRate": rate,
                "severeErrors": severe,
                "invalidSources": bad_sources,
                "passed": passed,
            }
        )
    )
    raise SystemExit(0 if passed else 1)
