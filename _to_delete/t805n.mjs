import { cleanReleaseInfo } from "../lib/releaseInfoForm.js";
const base = { song_title: "X", performer: "A", composer: "Nguyen Van A", lyricist: "Nguyen Van A", producer: "P", mixer: "M", release_date: "2027-06-01", late_ack: true, project_kind: "release_only", files: { audio: "https://a", artwork: "https://b" } };
for (const u of ["NEW", "New", " new ", "nEw", "newer", "open.spotify.com/artist/1"]) {
  const r = cleanReleaseInfo({ ...base, profiles: [{ p: "spotify", url: u }, { p: "apple", url: "NEW" }] });
  console.log(JSON.stringify(u), "=>", JSON.stringify((r.data?.profiles || []).map((x) => x.url)), r.ok ? "ok" : (r.errors || []).map((e) => e.error).filter((e) => /profile/i.test(e)).join("|") || r.error?.slice(0, 80));
}
