"use client";
import { useLayoutEffect, useRef } from "react";
import * as T from "three";
import { meters } from "./lightingModels";
import type { ClusterState } from "./clusterSignals";
import s from "./referenceLab.module.css";

// The same component geometry as the exploded assembly. The display
// uses its own scale, without importing an unverified market dial.
function clusterScene(canvas: HTMLCanvasElement, oilGauge: boolean) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setSize(912, 407, false);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1.86, 1.86, 0.85, -0.81, 0.1, 8);
  camera.position.z = 4;
  const light = new T.DirectionalLight(0xfff7e6, 1.8);
  light.position.set(-2, 3, 5);
  scene.add(light, new T.HemisphereLight(0xffffff, 0xd1dfdb, 1.9));
  const parts = meters(true);
  for (const { mesh } of parts) {
    if (
      [
        "case",
        "mask",
        "board",
        "speed",
        "tach",
        "pressure",
        "temp",
        "voltage",
        "fuel",
        "warning",
      ].includes(mesh.name) &&
      (mesh.name !== "pressure" || oilGauge)
    )
      scene.add(mesh);
  }
  function pointer(x: number, y: number, length: number) {
    const needle = new T.Mesh(
      new T.BoxGeometry(length, length * 0.064, 0.022).translate(
        length * 0.39,
        0,
        0,
      ),
      new T.MeshBasicMaterial({ color: 0xffb44e }),
    );
    needle.position.set(x, y, 0.235);
    scene.add(needle);
    return needle;
  }
  const tach = pointer(-0.625, 0.079, 0.453),
    oil = pointer(-1.453, -0.127, 0.211),
    temp = pointer(1.453, -0.127, 0.211);
  return {
    render({ rpm, coolant, oil: indication }: ClusterState) {
      // Normalized 0–3600 rpm sweep for the existing speed control.
      tach.rotation.z = 3.87 - 4.64 * Math.min(1, rpm / 3600);
      oil.visible = !!indication;
      temp.visible = !!coolant;
      oil.rotation.z = indication === "Low" ? -0.48 : 0.48;
      temp.rotation.z = Math.PI + (coolant === "Cool" ? 0.48 : -0.48);
      renderer.render(scene, camera);
    },
    dispose() {
      for (const { mesh } of parts) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      for (const m of [tach, temp, oil]) {
        m.geometry.dispose();
        m.material.dispose();
      }
      renderer.dispose();
    },
  };
}

export function ClusterFace({
  reading,
  inspect,
}: {
  reading: ClusterState;
  inspect: (target: string) => void;
}) {
  const host = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof clusterScene> | null>(null);
  useLayoutEffect(() => {
    const panel = clusterScene(host.current!, reading.oilGauge);
    view.current = panel;
    return () => {
      panel.dispose();
      view.current = null;
    };
  }, [reading.oilGauge]);
  useLayoutEffect(() => {
    view.current?.render(reading);
  }, [reading]);
  return (
    <div className={s.face}>
      <canvas aria-label="Combination meter training display" ref={host} />
      <button
        className={s.tach}
        onClick={() => inspect("meters.tach")}
        aria-label="Inspect tachometer"
      >
        {reading.rpm}
        <small>RPM</small>
      </button>
      <button
        className={s.speed}
        aria-label="Inspect speedometer"
        onClick={() => inspect("meters.speed")}
      >
        —<small>km/h</small>
      </button>
      {reading.oilGauge && (
        <button
          className={s.oil}
          aria-label="Inspect oil pressure gauge"
          onClick={() => inspect("meters.pressure")}
        >
          OIL
        </button>
      )}
      <button
        className={s.temp}
        aria-label="Inspect coolant gauge"
        onClick={() => inspect("meters.temp")}
      >
        TEMP
      </button>
    </div>
  );
}
