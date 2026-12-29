// Run locally against a private camera run, never in the app or hosted CI.
// Read stdin so filenames, camera coordinates and frame IDs stay private.
import { readFileSync } from "node:fs";
import { surveyRake } from "./survey";

try {
  const { run, marks } = JSON.parse(readFileSync(0, "utf8"));
  const { degreesFromSideVertical, worstRmsPx, minimumSpreadDegrees } =
    surveyRake(run, marks);
  console.log(
    "Illustrative side projection",
    JSON.stringify({
      degreesFromSideVertical: Math.round(degreesFromSideVertical),
      worstRmsPx: Number(worstRmsPx.toFixed(2)),
      minimumSpreadDegrees: Number(minimumSpreadDegrees.toFixed(1)),
    }),
  );
} catch {
  console.error(
    "No angle reported. Check the camera run, point identity, viewpoint spread and residuals.",
  );
  process.exitCode = 1;
}
