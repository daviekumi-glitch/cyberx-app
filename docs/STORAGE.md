# Storage

## Buckets

| Bucket | Public | Size limit | Content types | Read policy |
| --- | --- | --- | --- | --- |
| `avatars` | yes | 5 MB | png, jpeg, webp | anyone |
| `community-media` | no | 25 MB | images, mp4, pdf | post must be visible to the caller |
| `course-thumbnails` | yes | 5 MB | png, jpeg, webp | anyone |
| `course-attachments` | no | 50 MB | pdf, zip, markdown, text | enrolled, instructor or `courses.manage` |
| `message-attachments` | no | 25 MB | images, pdf, text | conversation participant |
| `resources` | no | 50 MB | pdf, zip, markdown, text | published resource |

## Path convention

`<bucket>/<owner-or-entity-uuid>/<file-name>`

Policies read the first path segment with `storage.foldername(name)`. A member can only
write into their own user id folder; course attachments use the course id.

## Uploading

```ts
const path = `${user.id}/${crypto.randomUUID()}.png`;
const { error } = await supabase.storage.from("avatars").upload(path, file, {
  contentType: file.type,
  upsert: false,
});
```

Always validate size and MIME type client-side for a good error message, and rely on the
bucket limits for enforcement.

## Private downloads

```ts
const { data } = await supabase.storage.from("course-attachments").createSignedUrl(path, 60);
```

Signed URLs are short lived; never store them.

## Not implemented

No media processing pipeline (thumbnails, transcoding, virus scanning) exists yet. Uploads
are stored as provided, and `post_media.media_type` is trusted only from the inserting
client within its own post.
