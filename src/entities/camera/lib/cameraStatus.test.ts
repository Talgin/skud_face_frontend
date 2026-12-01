import { describe, expect, it } from "vitest";
import { describeCameraStatus } from "./cameraStatus";

describe("camera status on the cameras page", () => {
  it("a working PPE camera shows its frame rate", () => {
    const d = describeCameraStatus({
      camera_id: 5,
      state: "ok",
      analytics: [
        { model: "ppe", state: "ok", fps: 1.99, last_frame_age_s: 1 },
      ],
    });
    expect(d.label).toBe("Работает");
    expect(d.tone).toBe("good");
    expect(d.details).toEqual(["Контроль СИЗ и одежды: Работает, 2 к/с"]);
  });

  it("a camera without video says since when and why", () => {
    const d = describeCameraStatus({
      camera_id: 9001,
      state: "no_video",
      analytics: [
        {
          model: "lpr",
          state: "no_video",
          last_frame_age_s: 7200,
          error: "Could not open resource for reading and writing.",
        },
      ],
    });
    expect(d.tone).toBe("bad");
    expect(d.details[0]).toBe(
      "Распознавание номеров: Нет видео, последний кадр 2 ч назад, Could not open resource for reading and writing.",
    );
  });

  it("each analytic of a camera gets its own line", () => {
    const d = describeCameraStatus({
      camera_id: 5,
      state: "service_down",
      analytics: [
        { model: "face", state: "ok" },
        { model: "ppe", state: "service_down" },
      ],
    });
    expect(d.label).toBe("Сервис не запущен");
    expect(d.details).toEqual([
      "Распознавание лиц: Работает",
      "Контроль СИЗ и одежды: Сервис не запущен",
    ]);
  });

  it("switched-off and not yet loaded cameras", () => {
    expect(
      describeCameraStatus({ camera_id: 1, state: "off", analytics: [] }).label,
    ).toBe("Выключена");
    expect(describeCameraStatus(undefined).label).toBe("…");
  });
});
