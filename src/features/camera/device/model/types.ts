// Mirrors skud_face_backend src/schemas/camera_device.py (GET/PUT /camera/{id}/device and friends).

export type CameraDevice = {
  camera_id: number;
  vendor: string;
  host: string;
  http_port: number;
  username: string;
  has_password: boolean;
  stream_revision: number;
};

export type CameraDeviceWrite = {
  vendor: "dahua";
  host: string;
  http_port: number;
  username: string;
  /** Left out when updating keeps the stored password. */
  password?: string;
};

export type DeviceInfo = {
  vendor: string;
  model: string | null;
  serial_number: string | null;
  firmware: string | null;
};

export const CODECS = ["h264", "h265", "mjpeg"] as const;
export const PROFILES = ["baseline", "main", "high"] as const;
export const BITRATE_CONTROLS = ["cbr", "vbr"] as const;
export const STREAMS = ["main", "sub"] as const;

export type Codec = (typeof CODECS)[number];
export type Profile = (typeof PROFILES)[number];
export type BitrateControl = (typeof BITRATE_CONTROLS)[number];
export type StreamName = (typeof STREAMS)[number];

export type EncoderSettings = {
  codec: Codec | null;
  profile: Profile | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  bitrate_kbps: number | null;
  bitrate_control: BitrateControl | null;
  gop: number | null;
};

export type Encoding = {
  main: EncoderSettings | null;
  sub: EncoderSettings | null;
};

export type EncodingChange = Partial<EncoderSettings> & { stream: StreamName };

export type EncodingChangeResult = {
  stream: StreamName;
  before: EncoderSettings;
  after: EncoderSettings;
  pipeline_restarted: boolean;
};
