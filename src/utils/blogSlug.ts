export function toBlogSlug(title: string, id: number): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return `${slug}-${id}`
}

export function idFromBlogSlug(slug: string): number {
  const parts = slug.split('-')
  return parseInt(parts[parts.length - 1], 10) || 0
}
