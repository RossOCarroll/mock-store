/** URL of a file in public/, given as "/images/...". The deployed site lives under a sub-path (see deploy.yml). */
export function publicUrl(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\//, '')
}
