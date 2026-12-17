/** The app's own native facts (android/.../NativeInfoPlugin.java). One handle for everyone: a plugin may only be registered once. */
import { registerPlugin } from '@capacitor/core';

export type NativeInfo = { nativeApi: number; otaBase: string; otaTest: boolean; /** True for the first page of a new app process. */ coldStart: boolean };
/** One H.264 or AAC encoder the phone has (B-042b telemetry). The video ones say how big a picture they take. */
export type EncoderInfo = { name: string; type: string; hardware: boolean; maxWidth?: number; maxHeight?: number; portrait1080x1920?: boolean };
export type TranscodeInfo = { transcodeVersion: number; encoders: EncoderInfo[] };

export const Native = registerPlugin<{ getInfo(): Promise<NativeInfo>; getTranscodeInfo(): Promise<TranscodeInfo> }>('NativeInfo');
