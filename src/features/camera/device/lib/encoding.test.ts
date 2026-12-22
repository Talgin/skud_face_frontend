import { describe, expect, it } from "vitest";
import type { EncoderSettings } from "../model/types";
import {
  encodingChange,
  hostFromStreamUrl,
  parseResolution,
  resolutionOptions,
} from "./encoding";

const office1: EncoderSettings = {
  codec: "h264",
  profile: "baseline",
  width: 1920,
  height: 1080,
  fps: 30,
  bitrate_kbps: 4096,
  bitrate_control: "cbr",
  gop: 60,
};

describe("encodingChange", () => {
  it("is null when nothing changed", () => {
    expect(encodingChange("main", office1, { ...office1 })).toBeNull();
  });

  it("sends only the changed fields", () => {
    expect(
      encodingChange("main", office1, { ...office1, codec: "h265", fps: 25 }),
    ).toEqual({ stream: "main", codec: "h265", fps: 25 });
  });

  it("sends width and height together when only one differs", () => {
    expect(
      encodingChange("sub", office1, { ...office1, width: 1920, height: 1200 }),
    ).toEqual({ stream: "sub", width: 1920, height: 1200 });
  });

  it("does not clear a setting the camera did not report", () => {
    expect(
      encodingChange("main", office1, { ...office1, profile: null }),
    ).toBeNull();
  });
});

describe("resolutions", () => {
  it("parses WxH", () => {
    expect(parseResolution("1280x720")).toEqual([1280, 720]);
    expect(parseResolution("")).toBeNull();
  });

  it("adds the camera's resolution when it is not a preset", () => {
    const opts = resolutionOptions({ ...office1, width: 1600, height: 900 });
    expect(opts[0]).toBe("1600x900");
    expect(resolutionOptions(office1)).not.toContain("");
  });
});

describe("hostFromStreamUrl", () => {
  it("takes the host from an RTSP URL with a login", () => {
    expect(
      hostFromStreamUrl("rtsp://admin:p%40ss@192.168.1.109:554/cam/realmonitor"),
    ).toBe("192.168.1.109");
  });

  it("is empty for a broken URL", () => {
    expect(hostFromStreamUrl("not a url")).toBe("");
    expect(hostFromStreamUrl(undefined)).toBe("");
  });
});
