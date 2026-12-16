// W3b owns this file (features/music-w3.md §2 stub).
import type { Decoded } from './types';
/** 48 kHz stereo; never decodes the whole file when AudioDecoder exists. */
export const decodeRange = async (_src: Blob | ArrayBuffer, _from: number, _seconds: number): Promise<Decoded> => { throw new Error('w3b'); };
