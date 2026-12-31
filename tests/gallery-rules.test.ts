import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractYouTubeEmbedUrl,
  isSafeGalleryR2Key,
  isSafeMediaUrl,
} from "../src/lib/gallery-rules";

describe("Hotel Jatra gallery rules", () => {
  it("converts valid YouTube URLs into safe youtube-nocookie embeds", () => {
    assert.equal(
      extractYouTubeEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
    assert.equal(
      extractYouTubeEmbedUrl("https://youtu.be/dQw4w9WgXcQ"),
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
    assert.equal(
      extractYouTubeEmbedUrl("https://youtube.com/shorts/dQw4w9WgXcQ"),
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
    assert.equal(extractYouTubeEmbedUrl("javascript:alert(1)"), null);
    assert.equal(extractYouTubeEmbedUrl("https://evil.example/watch?v=dQw4w9WgXcQ"), null);
  });

  it("allows only safe relative asset paths or https URLs", () => {
    assert.equal(isSafeMediaUrl("/images/hero-feast.jpg"), true);
    assert.equal(isSafeMediaUrl("/api/gallery/media/gallery/abc.webp"), true);
    assert.equal(isSafeMediaUrl("https://cdn.example.com/photo.jpg"), true);
    assert.equal(isSafeMediaUrl("http://insecure.example.com/photo.jpg"), false);
    assert.equal(isSafeMediaUrl("javascript:alert(1)"), false);
    assert.equal(isSafeMediaUrl("/images/../secret.txt"), false);
  });

  it("guards R2 keys against path traversal", () => {
    assert.equal(isSafeGalleryR2Key("gallery/1735660000-abcd1234.jpg"), true);
    assert.equal(isSafeGalleryR2Key("gallery/../etc/passwd"), false);
    assert.equal(isSafeGalleryR2Key("other/file.jpg"), false);
  });
});
