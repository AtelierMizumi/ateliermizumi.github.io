// Only tracks whose rights are clear (Q21, awaiting the author). Empty until then.
export interface Track { title: string; artist: string; src: string; license: string }
export const tracks: Track[] = [];
