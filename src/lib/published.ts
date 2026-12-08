/** A post is published unless it is explicitly `draft: true`. Dates never hide a post (Jekyll `future: true` parity). */
export const isPublished = (post: { data: { draft?: boolean } }): boolean => !post.data.draft;
