import * as T from "three";
import { gearTools } from "./gearTools";

// TF-4 and TF-49. Shared axes, separate low-range and front coupling hardware.
export function makeTransfer() {
  const {
    tracks,
    group,
    shell,
    turn,
    shaft,
    wheel,
    cage,
    race,
    gear,
    rollers,
    fork,
    slider,
    sync,
    spring,
    teeth,
    fasteners,
    put,
    box,
  } = gearTools("transfer");
  const y = 0.897,
    b = -0.922;
  shell(0.033, 0, 1.485, 1.73);
  for (const side of [-1, 1]) {
    box("casting", 0.233 * side, 1.436, -0.398, 0.264, 0.182, 0.369, 0.039);
  }
  group("case", 1.468, -4.937, -1.994);
  for (const s of [-1, 1]) {
    // Sectioned extension nose, open on the viewer side to reveal the seal.
    race(0.952 * s, b, 0.51, 0.346, 0.17, "casting");
    turn(
      "casting",
      1.232 * s,
      b,
      [
        [0.447, -0.216 * s],
        [0.48, -0.216 * s],
        [0.33, 0.157 * s],
        [0.323, 0.279 * s],
        [0.277, 0.279 * s],
        [0.267, 0.133 * s],
      ],
      "x",
      0,
      42,
      0.93,
      4.42,
    );
    fasteners("x", 1.048 * s, b, 0, 0.463, 7, 0.041);
    group(s < 0 ? "frontHousing" : "rearHousing", -0.86, s * 2.977, -0.325);
  }
  shaft(-0.566, y, 0.148, 1.99);
  group("input", 1.13, 0.472);
  for (const s of [-1, 1]) {
    cage(-0.222 + s * 0.564, y, 0.236, 0.202, true);
    group("bearings", 1.13, 0.507 + s * 0.875);
  }
  for (const s of [-1, 1]) {
    turn(
      "oxide",
      -0.222 + s * 0.68,
      y,
      [
        [0.145, -0.011],
        [0.196, -0.011],
        [0.196, 0.011],
        [0.145, 0.011],
      ],
      "x",
      0,
      50,
      0.15,
      5.98,
    );
    group("snapRings", 1.13, 0.507 + s * 1.223);
  }
  wheel(-0.422, y, 0.392, 0.302, 0.156, 1, 34);
  box("amber", -0.266, y + 0.279, 0, 0.012, 0.112, 0.036, 0.002);
  group("inputGear", 1.13, 0.296);
  wheel(-0.03, y, 0.383, 0.268);
  group("pto", 1.13, 1.056);
  shaft(0.01, 0, 0.133, 1.653);
  wheel(-0.422, 0, 0.503, 0.291, 0.15, -1);
  group("idler", 0.554, -0.742);
  for (const s of [-1, 1]) {
    rollers(0.802 * s, 0, 0, 0.269, "x", s);
    group("tapers", 0.554, -0.139 + s * 1.534);
  }
  wheel(0.433, 0, 0.298, 0.285, 0.175, -1);
  cage(0.433, 0, 0.153, 0.212);
  group("idlerLow", 0.713, 1.058);
  // The HF1A low pinion belongs to its rigid idler cluster.
  wheel(0.428, 0, 0.307, 0.168, 0.142, -1, 42);
  group("idler", 0.554, -0.742);
  tracks.at(-1)!.mesh.userData.transfercase = "1";
  slider(0.025, 0, 0.369);
  group("lowSleeve", 0.641, 0.204);
  wheel(-0.422, b, 0.419, 0.304, 0.174);
  group("high", 0.339, -0.946);
  cage(-0.422, b, 0.157, 0.27);
  group("needles", -0.479, -0.589, 0.15);
  sync(-0.197, b);
  group("sync", 0.339, -0.534);
  teeth(-0.022, b, 0.281, 0.151, 0.168, 31, 0, "oxide");
  group("hub", 0.339, -0.226);
  slider(-0.022, b, 0.378);
  group("range", 0.339, 0.136);
  fork(-0.022, b, 0.399);
  shaft(0.012, b + 0.601, 0.048, 1.331);
  put(new T.SphereGeometry(0.065, 14, 9), "polished", -0.364, b + 0.715);
  group("rangeFork", 1.417, 2.491, -0.794);
  for (const s of [-1, 1]) {
    race(0.436 + s * 0.256, b, 0.47, 0.121, 0.095, "oxide");
    race(0.436 + s * 0.341, b, 0.217, 0.109, 0.171, "polished");
    box("oxide", 0.436, b + 0.405 * s, 0, 0.526, 0.129, 0.269, 0.054);
  }
  wheel(0.433, b, 0.618, 0.19, 0.276);
  fasteners("x", 0.758, b, 0, 0.381, 8, 0.049);
  group("carrier", 0.334, 2.173);

  for (const s of [-1, 1]) {
    gear("brass", 0.436 + s * 0.16, b, 0, 0.192, 0.091, 0.112, 16, "x");
    group(s < 0 ? "frontSide" : "rearSide", 0.329, s < 0 ? 0.508 : 1.406);
  }
  for (const s of [-1, 1])
    gear("steel", 0.436, b + s * 0.207, 0, 0.157, 0.053, 0.133, 11, "y");
  const axis = new T.CylinderGeometry(0.052, 0.052, 0.743, 25);
  put(axis, "polished", 0.436, b);
  group("spider", 0.329, 0.884);
  wheel(0.428, b, 0.615, 0.266, 0.168);
  group("low", -1.617, 0.489, 0.322);
  shaft(0.012, b, 0.149, 1.432);
  group("solid", -1.598, -1.035, 0.307);
  for (const s of [-1, 1]) {
    shaft(s * 1.251, b, 0.126, 1.361);
    race(s * 1.891, b, 0.359, 0.092, 0.14, "oxide");
    race(s * 1.803, b, 0.237, 0.119, 0.209, "steel");
    fasteners("x", s * 1.967, b, 0, 0.264, 4, 0.058);
    box("amber", s * 1.966, b + 0.27, 0, 0.012, 0.123, 0.032, 0.003);
    group(s < 0 ? "front" : "rear", 0.344, s < 0 ? -2.322 : 3.098);
    race(s * 1.434, b, 0.267, 0.126, 0.091, "seal");
    race(s * 1.485, b, 0.202, 0.137, 0.018, "copper");
    group("seals", 0.976, s < 0 ? -2.443 : 3.069);
  }
  teeth(-0.867, b, 0.243, 0.126, 0.195, 28);
  group("driveHub", 0.367, -1.712);
  slider(-0.713, b, 0.319);
  group("centre", 0.335, -1.367);
  slider(-0.713, b, 0.282);
  race(-0.756, b, 0.292, 0.213, 0.03, "brass");
  group("dog", -1.606, -2.026, 0.232);
  fork(-0.713, b, 0.354);
  shaft(-0.559, b + 0.551, 0.049, 0.943);
  group("selector", -0.921, -1.595, 0.26);
  race(1.146, b, 0.429, 0.32, 0.16, "casting");
  gear("oxide", 1.146, b, 0, 0.309, 0.123, 0.167, 10, "x");
  teeth(1.146, b, 0.332, 0.277, 0.157, 11, 0, "steel", 0, true);
  group("pump", -1.37, 1.177);
  race(1.258, b, 0.432, 0.14, 0.058, "casting");
  race(1.291, b, 0.235, 0.14, 0.019, "polished");
  fasteners("x", 1.304, b, 0, 0.375, 6, 0.04);
  group("pumpCover", -1.37, 1.712);
  put(new T.SphereGeometry(0.081, 16, 12), "polished", 1.145, b + 0.416);
  spring(1.145, b + 0.678, 0, 0.081, 0.351, "y");
  put(new T.CylinderGeometry(0.112, 0.112, 0.09, 6), "brass", 1.145, b + 0.903);
  group("relief", -1.264, 1.938);
  race(0.7, b - 0.435, 0.169, 0.132, 0.487, "steel");
  for (let i = 0; i < 14; i++)
    race(0.472 + i * 0.035, b - 0.435, 0.177, 0.161, 0.013, "brass");
  group("strainer", -1.064, 3.352);
  teeth(1.355, b, 0.225, 0.134, 0.173, 16, 0.82, "brass");
  group("speed", -1.371, 2.021);
  return tracks;
}
